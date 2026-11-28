import { ALL_DEMANDABLE_CARD_TYPES } from './deck.ts';
import { getAlivePlayers, isCatCardType } from './rules.ts';
import type { Card, CardType, GameAction, GameState } from './types.ts';

/**
 * Decides the next bot action when a bot is either:
 * - expected to fulfill a pendingStep (Defuse insert, Favor give, Alter Future, 5-card pick)
 * - considering playing a Nope during a Nope window
 * - taking its active turn
 */
export function decideBotAction(
  state: GameState,
  botId: string,
  rng: () => number = Math.random,
): GameAction | null {
  if (state.phase !== 'PLAYING') return null;
  const bot = state.players.find((p) => p.id === botId);
  if (!bot || !bot.alive || !bot.isBot) return null;

  // 1. Handle pendingStep assigned to this bot
  if (state.pendingStep) {
    const step = state.pendingStep;
    if (step.type === 'DEFUSE_INSERT' && step.playerId === botId) {
      // Place Exploding Kitten near top/middle to threaten next player, or random
      const maxIdx = state.drawPile.length;
      const insertIndex =
        maxIdx === 0 ? 0 : Math.min(maxIdx, Math.floor(rng() * Math.min(maxIdx + 1, 5)));
      return { type: 'SUBMIT_DEFUSE_INSERT', playerId: botId, insertIndex };
    }

    if (step.type === 'FAVOR_GIVE' && step.fromPlayerId === botId) {
      // Give away lowest-value card (non-defuse, non-nope cat card first)
      const priority: CardType[] = [
        'cat_tacocat',
        'cat_catermelon',
        'cat_potato',
        'cat_beard',
        'cat_rainbow',
        'feral_cat',
        'shuffle',
        'see_future',
        'favor',
        'draw_bottom',
        'alter_future',
        'skip',
        'attack',
        'targeted_attack',
        'nope',
        'defuse',
      ];
      let chosen = bot.hand[0];
      let bestScore = Infinity;
      for (const c of bot.hand) {
        const idx = priority.indexOf(c.type);
        const score = idx === -1 ? 99 : idx;
        if (score < bestScore) {
          bestScore = score;
          chosen = c;
        }
      }
      if (chosen) {
        return { type: 'SUBMIT_FAVOR_CARD', playerId: botId, cardId: chosen.id };
      }
    }

    if (step.type === 'ALTER_FUTURE' && step.playerId === botId) {
      // Put Exploding Kitten as deep (index 2) as possible!
      const sorted = [...step.cards].sort((a, b) => {
        if (a.type === 'exploding_kitten' && b.type !== 'exploding_kitten') return 1;
        if (b.type === 'exploding_kitten' && a.type !== 'exploding_kitten') return -1;
        return 0;
      });
      return {
        type: 'SUBMIT_ALTER_FUTURE',
        playerId: botId,
        orderedCardIds: sorted.map((c) => c.id),
      };
    }

    if (step.type === 'FIVE_PICK' && step.playerId === botId) {
      const options = state.discardPile.filter(
        (c) => c.type !== 'exploding_kitten',
      );
      const preferred =
        options.find((c) => c.type === 'defuse') ??
        options.find((c) => c.type === 'nope') ??
        options.find((c) => c.type === 'attack' || c.type === 'skip') ??
        options[0];
      if (preferred) {
        return { type: 'SUBMIT_FIVE_PICK', playerId: botId, cardId: preferred.id };
      }
    }
    return null;
  }

  // 2. React during a Nope window (only occasionally, and especially if targeted!)
  if (state.pendingNope) {
    const pending = state.pendingNope;
    const nopeCard = bot.hand.find((c) => c.type === 'nope');
    if (
      nopeCard &&
      pending.lastNopePlayerId !== botId &&
      !(pending.nopeCount === 0 && pending.actorId === botId)
    ) {
      const isDirectlyTargeted = pending.targetId === botId && pending.nopeCount % 2 === 0;
      const shouldNope = isDirectlyTargeted ? rng() < 0.72 : rng() < 0.12;
      if (shouldNope) {
        return { type: 'PLAY_NOPE', playerId: botId, cardId: nopeCard.id };
      }
    }
    return null;
  }

  // 3. Active turn decision
  const current = state.players[state.currentPlayerIndex];
  if (!current || current.id !== botId) return null;

  const opponents = getAlivePlayers(state.players).filter((p) => p.id !== botId);
  const richOpponents = opponents
    .filter((p) => p.hand.length > 0)
    .sort((a, b) => b.hand.length - a.hand.length);
  const topTarget = richOpponents[0] ?? opponents[0];

  // If bot just peeked and saw Exploding Kitten on top!
  const sawBombOnTop =
    state.privateReveal?.playerId === botId &&
    state.privateReveal.type === 'SEE_FUTURE' &&
    state.privateReveal.cards[0]?.type === 'exploding_kitten';

  const findCard = (type: CardType): Card | undefined =>
    bot.hand.find((c) => c.type === type);

  if (sawBombOnTop) {
    const escapeCard =
      findCard('skip') ??
      findCard('attack') ??
      findCard('targeted_attack') ??
      findCard('draw_bottom') ??
      findCard('alter_future') ??
      findCard('shuffle');
    if (escapeCard) {
      return {
        type: 'PLAY_CARDS',
        playerId: botId,
        cardIds: [escapeCard.id],
        targetId:
          escapeCard.type === 'targeted_attack' ? topTarget?.id : undefined,
      };
    }
  }

  // Under attack? Prefer Skip or Attack!
  if (state.isUnderAttack) {
    const defense =
      findCard('attack') ?? findCard('targeted_attack') ?? findCard('skip');
    if (defense && rng() < 0.85) {
      return {
        type: 'PLAY_CARDS',
        playerId: botId,
        cardIds: [defense.id],
        targetId:
          defense.type === 'targeted_attack' ? topTarget?.id : undefined,
      };
    }
  }

  // Play See the Future if deck has bombs and we haven't just peeked
  const bombsLeft = state.drawPile.filter(
    (c) => c.type === 'exploding_kitten',
  ).length;
  const riskRatio =
    state.drawPile.length > 0 ? bombsLeft / state.drawPile.length : 0;

  if (!state.privateReveal && rng() < 0.45) {
    const seeCard = findCard('see_future') ?? findCard('alter_future');
    if (seeCard) {
      return { type: 'PLAY_CARDS', playerId: botId, cardIds: [seeCard.id] };
    }
  }

  // Check for Cat Pair combo to steal from rich opponent
  if (topTarget && topTarget.hand.length > 0 && rng() < 0.55) {
    const catCards = bot.hand.filter((c) => isCatCardType(c.type));
    const counts = new Map<CardType, Card[]>();
    for (const c of catCards) {
      const list = counts.get(c.type) ?? [];
      list.push(c);
      counts.set(c.type, list);
    }
    const ferals = counts.get('feral_cat') ?? [];
    for (const [type, list] of counts.entries()) {
      if (type !== 'feral_cat' && list.length >= 2) {
        return {
          type: 'PLAY_CARDS',
          playerId: botId,
          cardIds: [list[0].id, list[1].id],
          targetId: topTarget.id,
        };
      }
      if (type !== 'feral_cat' && list.length === 1 && ferals.length >= 1) {
        return {
          type: 'PLAY_CARDS',
          playerId: botId,
          cardIds: [list[0].id, ferals[0].id],
          targetId: topTarget.id,
        };
      }
    }

    // Play Favor if we have one
    const favorCard = findCard('favor');
    if (favorCard && rng() < 0.45) {
      return {
        type: 'PLAY_CARDS',
        playerId: botId,
        cardIds: [favorCard.id],
        targetId: topTarget.id,
      };
    }
  }

  // If risk is high (> 25%), play defensive card
  if (riskRatio > 0.25 && rng() < 0.65) {
    const safeCard =
      findCard('draw_bottom') ??
      findCard('skip') ??
      findCard('attack') ??
      findCard('shuffle');
    if (safeCard) {
      return { type: 'PLAY_CARDS', playerId: botId, cardIds: [safeCard.id] };
    }
  }

  // Occasionally play triple if bot has 3 matching cats
  if (topTarget && topTarget.hand.length > 0 && rng() < 0.4) {
    const groups = new Map<CardType, Card[]>();
    for (const c of bot.hand) {
      if (c.type !== 'exploding_kitten' && c.type !== 'defuse') {
        const g = groups.get(c.type) ?? [];
        g.push(c);
        groups.set(c.type, g);
      }
    }
    for (const [, g] of groups) {
      if (g.length >= 3) {
        return {
          type: 'PLAY_CARDS',
          playerId: botId,
          cardIds: [g[0].id, g[1].id, g[2].id],
          targetId: topTarget.id,
          namedCardType:
            ALL_DEMANDABLE_CARD_TYPES.find((t) => t === 'defuse') ?? 'defuse',
        };
      }
    }
  }

  // Otherwise draw a card to end turn
  return { type: 'DRAW_CARD', playerId: botId };
}
