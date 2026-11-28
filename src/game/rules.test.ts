import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildFullPartyPackDeck,
  selectDeckForPlayerCount,
} from './deck.ts';
import {
  applyGameAction,
  buildClientGameView,
  classifyPlay,
  createInitialGameState,
} from './rules.ts';
import type { Card, GameState, LobbyPlayer } from './types.ts';

function makeLobby(count: number): LobbyPlayer[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `p${i + 1}`,
    name: `ผู้เล่น ${i + 1}`,
    avatarId: i,
    isBot: false,
    connected: true,
    isHost: i === 0,
  }));
}

function deterministicRng(seed = 0.42): () => number {
  let s = Math.floor(seed * 100000);
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

test('Party Pack full deck has exactly 120 cards matching PDF spec', () => {
  const full = buildFullPartyPackDeck();
  assert.equal(full.length, 120);

  const bombs = full.filter((c) => c.type === 'exploding_kitten');
  assert.equal(bombs.length, 9);

  const defuses = full.filter((c) => c.type === 'defuse');
  assert.equal(defuses.filter((c) => c.hasPaw).length, 3);
  assert.equal(defuses.filter((c) => !c.hasPaw).length, 7);
});

test('Deck setup follows Party Pack 2-3 paw, 4-7 non-paw, 8-10 all-cards rules', () => {
  const s2 = selectDeckForPlayerCount(3);
  assert.ok(s2.mainCards.every((c) => c.hasPaw));
  assert.equal(s2.defuses.length, 3);

  const s5 = selectDeckForPlayerCount(5);
  assert.ok(s5.mainCards.every((c) => !c.hasPaw));
  assert.equal(s5.defuses.length, 7);

  const s9 = selectDeckForPlayerCount(9);
  assert.equal(s9.defuses.length, 10);
  assert.equal(
    s9.explodingKittens.length + s9.defuses.length + s9.mainCards.length,
    120,
  );
});

test('Initial deal gives 8 cards (1 Defuse + 7 others) and N-1 Exploding Kittens in deck', () => {
  const state = createInitialGameState(makeLobby(4), deterministicRng());
  assert.equal(state.players.length, 4);
  for (const p of state.players) {
    assert.equal(p.hand.length, 8);
    assert.ok(p.hand.some((c) => c.type === 'defuse'));
    assert.ok(!p.hand.some((c) => c.type === 'exploding_kitten'));
  }
  const bombsInDeck = state.drawPile.filter(
    (c) => c.type === 'exploding_kitten',
  );
  assert.equal(bombsInDeck.length, 3);
});

test('Attack 2X stacks turns 2 -> 4 -> 6 when chained', () => {
  const base = createInitialGameState(makeLobby(3), deterministicRng());
  const p1Attack: Card = { id: 'atk1', type: 'attack', hasPaw: true };
  const p2Attack: Card = { id: 'atk2', type: 'attack', hasPaw: true };

  const state: GameState = {
    ...base,
    currentPlayerIndex: 0,
    turnsRemaining: 1,
    isUnderAttack: false,
    players: base.players.map((p, i) => {
      if (i === 0) return { ...p, hand: [p1Attack] };
      if (i === 1) return { ...p, hand: [p2Attack] };
      return p;
    }),
  };

  // P1 plays Attack -> Nope window -> Resolve
  let res = applyGameAction(state, {
    type: 'PLAY_CARDS',
    playerId: 'p1',
    cardIds: ['atk1'],
  });
  assert.equal(res.error, undefined);
  res = applyGameAction(res.state, { type: 'RESOLVE_NOPE_WINDOW' });
  assert.equal(res.state.currentPlayerIndex, 1);
  assert.equal(res.state.turnsRemaining, 2);
  assert.equal(res.state.isUnderAttack, true);

  // P2 chains Attack -> Nope window -> Resolve -> P3 gets 4 turns!
  res = applyGameAction(res.state, {
    type: 'PLAY_CARDS',
    playerId: 'p2',
    cardIds: ['atk2'],
  });
  res = applyGameAction(res.state, { type: 'RESOLVE_NOPE_WINDOW' });
  assert.equal(res.state.currentPlayerIndex, 2);
  assert.equal(res.state.turnsRemaining, 4);
});

test('Nope cancels an action, and a second Nope restores it (Yup)', () => {
  const base = createInitialGameState(makeLobby(3), deterministicRng());
  const skipCard: Card = { id: 'skip1', type: 'skip', hasPaw: true };
  const nope1: Card = { id: 'nope1', type: 'nope', hasPaw: true };
  const nope2: Card = { id: 'nope2', type: 'nope', hasPaw: true };

  const state: GameState = {
    ...base,
    currentPlayerIndex: 0,
    turnsRemaining: 1,
    players: base.players.map((p, i) => {
      if (i === 0) return { ...p, hand: [skipCard, nope2] };
      if (i === 1) return { ...p, hand: [nope1] };
      return p;
    }),
  };

  // P1 plays Skip
  let res = applyGameAction(state, {
    type: 'PLAY_CARDS',
    playerId: 'p1',
    cardIds: ['skip1'],
  });
  // P2 Nopes it
  res = applyGameAction(res.state, {
    type: 'PLAY_NOPE',
    playerId: 'p2',
    cardId: 'nope1',
  });
  // If resolved now, Skip is cancelled and it's still P1's turn!
  const cancelledRes = applyGameAction(res.state, { type: 'RESOLVE_NOPE_WINDOW' });
  assert.equal(cancelledRes.state.currentPlayerIndex, 0);

  // Now test double Nope: P1 Nopes P2's Nope!
  res = applyGameAction(res.state, {
    type: 'PLAY_NOPE',
    playerId: 'p1',
    cardId: 'nope2',
  });
  res = applyGameAction(res.state, { type: 'RESOLVE_NOPE_WINDOW' });
  assert.equal(res.state.currentPlayerIndex, 1);
});

test('Drawing Exploding Kitten triggers Defuse insert or Elimination + Victory', () => {
  const base = createInitialGameState(makeLobby(2), deterministicRng());
  const bomb: Card = { id: 'ek1', type: 'exploding_kitten', hasPaw: false };
  const defuse: Card = { id: 'df1', type: 'defuse', hasPaw: true };
  const safe: Card = { id: 'sf1', type: 'skip', hasPaw: true };

  // P1 has Defuse and draws Bomb -> Defuse prompt -> insert at index 1 (bottom)
  const state1: GameState = {
    ...base,
    currentPlayerIndex: 0,
    drawPile: [bomb, safe],
    players: [
      { ...base.players[0], hand: [defuse] },
      { ...base.players[1], hand: [] },
    ],
  };

  let res = applyGameAction(state1, { type: 'DRAW_CARD', playerId: 'p1' });
  assert.equal(res.state.pendingStep?.type, 'DEFUSE_INSERT');
  assert.equal(res.state.players[0].hand.length, 0);

  res = applyGameAction(res.state, {
    type: 'SUBMIT_DEFUSE_INSERT',
    playerId: 'p1',
    insertIndex: 1,
  });
  assert.equal(res.state.pendingStep, null);
  assert.equal(res.state.drawPile[0].id, 'sf1');
  assert.equal(res.state.drawPile[1].id, 'ek1');
  assert.equal(res.state.currentPlayerIndex, 1);

  // P2 has NO Defuse: draws safe card on turn 1? Wait, P2 draws safe, then P1 draws Bomb with no Defuse -> P2 wins!
  res = applyGameAction(res.state, { type: 'DRAW_CARD', playerId: 'p2' });
  assert.equal(res.state.currentPlayerIndex, 0);
  res = applyGameAction(res.state, { type: 'DRAW_CARD', playerId: 'p1' });
  assert.equal(res.state.players[0].alive, false);
  assert.equal(res.state.phase, 'GAME_OVER');
  assert.equal(res.state.winnerId, 'p2');
});

test('Special combos validate Pair, Feral Cat, Triple, and 5 Different Cards correctly', () => {
  const taco1: Card = { id: 't1', type: 'cat_tacocat', hasPaw: true };
  const taco2: Card = { id: 't2', type: 'cat_tacocat', hasPaw: true };
  const feral: Card = { id: 'f1', type: 'feral_cat', hasPaw: true };
  const skip1: Card = { id: 's1', type: 'skip', hasPaw: true };
  const skip2: Card = { id: 's2', type: 'skip', hasPaw: true };
  const favor: Card = { id: 'fv1', type: 'favor', hasPaw: true };
  const shuffle: Card = { id: 'sh1', type: 'shuffle', hasPaw: true };

  // Pair of same non-cat action cards (Party Pack rule!)
  assert.equal(classifyPlay([skip1, skip2]).actionType, 'combo_pair');
  // Cat + Feral Cat
  assert.equal(classifyPlay([taco1, feral]).actionType, 'combo_pair');
  // Action + Feral Cat is INVALID
  assert.equal(classifyPlay([skip1, feral]).valid, false);
  // Triple of Cat + Cat + Feral
  assert.equal(classifyPlay([taco1, taco2, feral]).actionType, 'combo_triple');
  // 5 different cards
  assert.equal(
    classifyPlay([taco1, feral, skip1, favor, shuffle]).actionType,
    'combo_five',
  );
});

test('ClientGameView strips opponents hands and secret deck order', () => {
  const state = createInitialGameState(makeLobby(3), deterministicRng());
  const view = buildClientGameView(state, 'p1');
  assert.equal(view.myHand.length, 8);
  assert.equal(view.players[1].handCount, 8);
  assert.equal('hand' in view.players[1], false);
  assert.equal('drawPile' in view, false);
});
