import {
  CARD_CATALOG,
  selectDeckForPlayerCount,
  shuffleArray,
} from './deck.ts';
import type {
  Card,
  CardType,
  ClientGameView,
  GameAction,
  GameLogEntry,
  GameState,
  LobbyPlayer,
  PendingNopeActionType,
  Player,
} from './types.ts';

export const NOPE_WINDOW_MS = 4000;

let logCounter = 1;
function makeLog(
  text: string,
  tone: GameLogEntry['tone'] = 'neutral',
  now: number = Date.now(),
): GameLogEntry {
  return {
    id: `log_${now}_${logCounter++}`,
    text,
    tone,
    timestamp: now,
  };
}

function appendLog(
  logs: GameLogEntry[],
  text: string,
  tone: GameLogEntry['tone'] = 'neutral',
  now: number = Date.now(),
): GameLogEntry[] {
  return [...logs.slice(-39), makeLog(text, tone, now)];
}

export function isCatCardType(type: CardType): boolean {
  return (
    type === 'feral_cat' ||
    type === 'cat_tacocat' ||
    type === 'cat_catermelon' ||
    type === 'cat_potato' ||
    type === 'cat_beard' ||
    type === 'cat_rainbow'
  );
}

export interface ClassifiedPlay {
  valid: boolean;
  reason?: string;
  actionType?: PendingNopeActionType;
  requiresTarget?: boolean;
  requiresNamedCard?: boolean;
}

export function classifyPlay(cards: Card[]): ClassifiedPlay {
  if (cards.length === 0) {
    return { valid: false, reason: 'กรุณาเลือกการ์ดอย่างน้อย 1 ใบ' };
  }

  if (cards.some((c) => c.type === 'exploding_kitten')) {
    return { valid: false, reason: 'ไม่สามารถเล่นการ์ดเหมียวระเบิดจากมือได้' };
  }

  if (cards.length === 1) {
    const card = cards[0];
    if (card.type === 'defuse') {
      return { valid: false, reason: 'การ์ดปลดระเบิดใช้เฉพาะตอนจั่วเจอเหมียวระเบิด' };
    }
    if (card.type === 'nope') {
      return { valid: false, reason: 'การ์ดม่ายใช้แทรกตอนผู้เล่นอื่นกำลังใช้การ์ด' };
    }
    if (isCatCardType(card.type)) {
      return { valid: false, reason: 'การ์ดแมวใบเดียวไม่มีผล ต้องเล่นเป็นคู่ (2 ใบ) หรือตอง (3 ใบ)' };
    }

    const meta = CARD_CATALOG[card.type];
    return {
      valid: true,
      actionType: card.type as PendingNopeActionType,
      requiresTarget: Boolean(meta.requiresTarget),
    };
  }

  if (cards.length === 2) {
    const [a, b] = cards;
    const sameExact = a.type === b.type;
    const bothCat = isCatCardType(a.type) && isCatCardType(b.type);
    const feralMatch =
      bothCat && (a.type === 'feral_cat' || b.type === 'feral_cat');

    if (sameExact || feralMatch) {
      return {
        valid: true,
        actionType: 'combo_pair',
        requiresTarget: true,
      };
    }
    return {
      valid: false,
      reason: 'คอมโบคู่ (2 ใบ) ต้องเป็นการ์ดชื่อเดียวกัน หรือการ์ดแมวคู่กับแมวป่า',
    };
  }

  if (cards.length === 3) {
    const nonFeralTypes = new Set(
      cards.filter((c) => c.type !== 'feral_cat').map((c) => c.type),
    );
    const allSameExact = new Set(cards.map((c) => c.type)).size === 1;
    const allCats = cards.every((c) => isCatCardType(c.type));
    const feralTripleValid = allCats && nonFeralTypes.size <= 1;

    if (allSameExact || feralTripleValid) {
      return {
        valid: true,
        actionType: 'combo_triple',
        requiresTarget: true,
        requiresNamedCard: true,
      };
    }
    return {
      valid: false,
      reason: 'คอมโบตอง (3 ใบ) ต้องเป็นการ์ดชื่อเดียวกันทั้ง 3 ใบ (ใช้แมวป่าแทนการ์ดแมวได้)',
    };
  }

  if (cards.length === 5) {
    const uniqueTypes = new Set(cards.map((c) => c.type));
    if (uniqueTypes.size === 5) {
      return {
        valid: true,
        actionType: 'combo_five',
      };
    }
    return {
      valid: false,
      reason: 'คอมโบ 5 ใบไม่ซ้ำ ต้องเป็นการ์ด 5 ชนิดที่ชื่อไม่เหมือนกันเลย',
    };
  }

  return {
    valid: false,
    reason: 'เล่นได้เฉพาะ 1 ใบ (แอคชัน), 2 ใบ (คู่), 3 ใบ (ตอง) หรือ 5 ใบไม่ซ้ำ',
  };
}

export function createInitialGameState(
  lobbyPlayers: LobbyPlayer[],
  rng: () => number = Math.random,
  now: number = Date.now(),
): GameState {
  if (lobbyPlayers.length < 2 || lobbyPlayers.length > 10) {
    throw new Error('จำนวนผู้เล่นต้องอยู่ระหว่าง 2 ถึง 10 คน');
  }

  const { explodingKittens, defuses, mainCards } = selectDeckForPlayerCount(
    lobbyPlayers.length,
  );

  const shuffledDefuses = shuffleArray(defuses, rng);
  const players: Player[] = lobbyPlayers.map((lp, idx) => ({
    id: lp.id,
    name: lp.name,
    avatarId: lp.avatarId,
    isBot: lp.isBot,
    connected: lp.connected,
    alive: true,
    hand: [shuffledDefuses[idx]],
    defusesUsed: 0,
    cardsPlayed: 0,
  }));

  const remainingDefuses = shuffledDefuses.slice(lobbyPlayers.length);
  let deck = shuffleArray([...mainCards, ...remainingDefuses], rng);

  // Deal 7 more cards to each player (total 8 cards including 1 Defuse)
  for (let round = 0; round < 7; round++) {
    for (let p = 0; p < players.length; p++) {
      const card = deck.shift();
      if (card) {
        players[p].hand.push(card);
      }
    }
  }

  // Insert (playerCount - 1) Exploding Kittens and shuffle
  const activeBombs = explodingKittens.slice(0, lobbyPlayers.length - 1);
  deck = shuffleArray([...deck, ...activeBombs], rng);

  const firstIndex = Math.floor(rng() * players.length);

  return {
    phase: 'PLAYING',
    players,
    currentPlayerIndex: firstIndex,
    turnsRemaining: 1,
    isUnderAttack: false,
    drawPile: deck,
    discardPile: [],
    pendingNope: null,
    pendingStep: null,
    privateReveal: null,
    winnerId: null,
    turnCount: 1,
    logs: [
      makeLog(
        `เริ่มเกม! มีเหมียวระเบิดในกอง ${activeBombs.length} ใบ — ตาแรกเป็นของ ${players[firstIndex].name}`,
        'action',
        now,
      ),
    ],
  };
}

export function getNextAlivePlayerIndex(
  players: Player[],
  fromIndex: number,
): number {
  const n = players.length;
  for (let offset = 1; offset <= n; offset++) {
    const idx = (fromIndex + offset) % n;
    if (players[idx].alive) return idx;
  }
  return fromIndex;
}

export function getAlivePlayers(players: Player[]): Player[] {
  return players.filter((p) => p.alive);
}

function advanceTurnAfterDrawOrSkip(state: GameState): GameState {
  const remaining = state.turnsRemaining - 1;
  if (remaining > 0) {
    return {
      ...state,
      turnsRemaining: remaining,
    };
  }
  const nextIndex = getNextAlivePlayerIndex(state.players, state.currentPlayerIndex);
  return {
    ...state,
    currentPlayerIndex: nextIndex,
    turnsRemaining: 1,
    isUnderAttack: false,
    turnCount: state.turnCount + 1,
  };
}

function checkWinner(state: GameState, now: number): GameState {
  const alive = getAlivePlayers(state.players);
  if (alive.length <= 1 && state.phase !== 'GAME_OVER') {
    const winner = alive[0] ?? null;
    return {
      ...state,
      phase: 'GAME_OVER',
      winnerId: winner ? winner.id : null,
      pendingNope: null,
      pendingStep: null,
      logs: winner
        ? appendLog(
            state.logs,
            `ผู้รอดชีวิตคนสุดท้ายคือ ${winner.name} — ชนะเกมเหมียวระเบิด!`,
            'safe',
            now,
          )
        : state.logs,
    };
  }
  return state;
}

function drawSpecificCard(
  state: GameState,
  fromBottom: boolean,
  now: number,
): GameState {
  if (state.phase !== 'PLAYING') return state;
  const current = state.players[state.currentPlayerIndex];
  if (!current || !current.alive) return state;

  if (state.drawPile.length === 0) {
    return advanceTurnAfterDrawOrSkip(state);
  }

  const nextDrawPile = [...state.drawPile];
  const drawn = fromBottom ? nextDrawPile.pop()! : nextDrawPile.shift()!;

  if (drawn.type === 'exploding_kitten') {
    const hasDefuse = current.hand.some((c) => c.type === 'defuse');
    if (hasDefuse) {
      // Remove 1 Defuse from hand and discard it; prompt player to insert Exploding Kitten
      const defuseIdx = current.hand.findIndex((c) => c.type === 'defuse');
      const defuseCard = current.hand[defuseIdx];
      const nextHand = current.hand.filter((_, i) => i !== defuseIdx);
      const nextPlayers = state.players.map((p, i) =>
        i === state.currentPlayerIndex
          ? { ...p, hand: nextHand, defusesUsed: p.defusesUsed + 1, cardsPlayed: p.cardsPlayed + 1 }
          : p,
      );

      return {
        ...state,
        players: nextPlayers,
        drawPile: nextDrawPile,
        discardPile: [...state.discardPile, defuseCard],
        pendingStep: {
          type: 'DEFUSE_INSERT',
          playerId: current.id,
          explodingCard: drawn,
        },
        logs: appendLog(
          state.logs,
          `${current.name} จั่วเจอเหมียวระเบิด! แต่ใช้การ์ดปลดระเบิดหนีตายได้หวุดหวิด`,
          'safe',
          now,
        ),
      };
    }

    // Exploded! Discard entire hand + exploding kitten
    const nextDiscard = [...state.discardPile, ...current.hand, drawn];
    const nextPlayers = state.players.map((p, i) =>
      i === state.currentPlayerIndex ? { ...p, alive: false, hand: [] } : p,
    );
    const nextIndex = getNextAlivePlayerIndex(nextPlayers, state.currentPlayerIndex);

    const updated: GameState = {
      ...state,
      players: nextPlayers,
      drawPile: nextDrawPile,
      discardPile: nextDiscard,
      currentPlayerIndex: nextIndex,
      turnsRemaining: 1,
      isUnderAttack: false,
      turnCount: state.turnCount + 1,
      logs: appendLog(
        state.logs,
        `บึ้ม! ${current.name} จั่วเจอเหมียวระเบิดโดยไม่มีปลดระเบิด และออกจากเกม!`,
        'danger',
        now,
      ),
    };
    return checkWinner(updated, now);
  }

  // Safe card drawn!
  const nextPlayers = state.players.map((p, i) =>
    i === state.currentPlayerIndex ? { ...p, hand: [...p.hand, drawn] } : p,
  );
  const afterDraw: GameState = {
    ...state,
    players: nextPlayers,
    drawPile: nextDrawPile,
    logs: appendLog(
      state.logs,
      `${current.name} จั่วการ์ด${fromBottom ? 'จากใต้กอง' : ''} 1 ใบ รอดตัวไป!`,
      'neutral',
      now,
    ),
  };

  return advanceTurnAfterDrawOrSkip(afterDraw);
}

export function applyGameAction(
  state: GameState,
  action: GameAction,
  rng: () => number = Math.random,
  now: number = Date.now(),
): { state: GameState; error?: string } {
  if (state.phase === 'GAME_OVER') {
    return { state, error: 'เกมจบลงแล้ว' };
  }

  if (action.type === 'DISMISS_REVEAL') {
    if (state.privateReveal && state.privateReveal.playerId === action.playerId) {
      return { state: { ...state, privateReveal: null } };
    }
    return { state };
  }

  if (action.type === 'PLAY_NOPE') {
    if (!state.pendingNope) {
      return { state, error: 'ขณะนี้ไม่มีแอคชันที่สามารถเล่นการ์ดม่ายได้' };
    }
    const playerIdx = state.players.findIndex((p) => p.id === action.playerId);
    const player = state.players[playerIdx];
    if (!player || !player.alive) {
      return { state, error: 'ผู้เล่นไม่อยู่ในเกมแล้ว' };
    }
    if (state.pendingNope.lastNopePlayerId === player.id) {
      return { state, error: 'คุณเพิ่งเล่นการ์ดม่ายไปแล้ว รอผู้เล่นอื่นตอบโต้' };
    }
    if (state.pendingNope.nopeCount === 0 && state.pendingNope.actorId === player.id) {
      return { state, error: 'ไม่สามารถม่ายใส่การ์ดของตัวเองได้' };
    }
    const cardIdx = player.hand.findIndex((c) => c.id === action.cardId);
    if (cardIdx === -1 || player.hand[cardIdx].type !== 'nope') {
      return { state, error: 'ไม่พบการ์ดม่ายบนมือ' };
    }

    const nopeCard = player.hand[cardIdx];
    const nextPlayers = state.players.map((p, i) =>
      i === playerIdx
        ? {
            ...p,
            hand: p.hand.filter((_, idx) => idx !== cardIdx),
            cardsPlayed: p.cardsPlayed + 1,
          }
        : p,
    );

    const nextNopeCount = state.pendingNope.nopeCount + 1;
    const isCancelled = nextNopeCount % 2 === 1;
    const ts = action.now ?? now;

    return {
      state: {
        ...state,
        players: nextPlayers,
        discardPile: [...state.discardPile, nopeCard],
        pendingNope: {
          ...state.pendingNope,
          nopeCount: nextNopeCount,
          lastNopePlayerId: player.id,
          expiresAt: ts + NOPE_WINDOW_MS,
        },
        logs: appendLog(
          state.logs,
          isCancelled
            ? `${player.name} ตบการ์ด "ม่าย!" (${nextNopeCount} ชั้น)`
            : `${player.name} ตบการ์ด "ม่าย!" ซ้อนเพื่อลบล้างให้กลับเป็น "ได้!" (${nextNopeCount} ชั้น)`,
          'nope',
          ts,
        ),
      },
    };
  }

  if (action.type === 'RESOLVE_NOPE_WINDOW') {
    if (!state.pendingNope) return { state };
    const pending = state.pendingNope;
    const actorIdx = state.players.findIndex((p) => p.id === pending.actorId);
    const actor = state.players[actorIdx];

    if (pending.nopeCount % 2 === 1) {
      // Cancelled!
      return {
        state: {
          ...state,
          pendingNope: null,
          logs: appendLog(
            state.logs,
            `แอคชันของ ${actor?.name ?? 'ผู้เล่น'} ถูก "ม่าย!" ยกเลิกผลทั้งหมด`,
            'nope',
            now,
          ),
        },
      };
    }

    // Execute the approved action!
    const baseState: GameState = { ...state, pendingNope: null };
    const targetIdx = pending.targetId
      ? baseState.players.findIndex((p) => p.id === pending.targetId)
      : -1;
    const target = targetIdx >= 0 ? baseState.players[targetIdx] : null;

    switch (pending.actionType) {
      case 'skip': {
        const afterSkip = advanceTurnAfterDrawOrSkip(baseState);
        return {
          state: {
            ...afterSkip,
            logs: appendLog(
              afterSkip.logs,
              `${actor.name} ข้ามตาเล่นโดยไม่ต้องจั่วการ์ด`,
              'action',
              now,
            ),
          },
        };
      }
      case 'attack': {
        const nextIdx = getNextAlivePlayerIndex(baseState.players, actorIdx);
        const passedTurns = baseState.isUnderAttack ? baseState.turnsRemaining + 2 : 2;
        return {
          state: {
            ...baseState,
            currentPlayerIndex: nextIdx,
            turnsRemaining: passedTurns,
            isUnderAttack: true,
            turnCount: baseState.turnCount + 1,
            logs: appendLog(
              baseState.logs,
              `${actor.name} โจมตี! ${baseState.players[nextIdx].name} ต้องเล่น ${passedTurns} ตาติด`,
              'danger',
              now,
            ),
          },
        };
      }
      case 'targeted_attack': {
        if (!target || !target.alive) {
          return { state: baseState };
        }
        const passedTurns = baseState.isUnderAttack ? baseState.turnsRemaining + 2 : 2;
        return {
          state: {
            ...baseState,
            currentPlayerIndex: targetIdx,
            turnsRemaining: passedTurns,
            isUnderAttack: true,
            turnCount: baseState.turnCount + 1,
            logs: appendLog(
              baseState.logs,
              `${actor.name} ล็อกเป้าโจมตี ${target.name}! ต้องเล่น ${passedTurns} ตาติด`,
              'danger',
              now,
            ),
          },
        };
      }
      case 'shuffle': {
        return {
          state: {
            ...baseState,
            drawPile: shuffleArray(baseState.drawPile, rng),
            logs: appendLog(
              baseState.logs,
              `${actor.name} สับกองจั่วใหม่ทั้งหมด`,
              'action',
              now,
            ),
          },
        };
      }
      case 'see_future': {
        const top3 = baseState.drawPile.slice(0, 3);
        return {
          state: {
            ...baseState,
            privateReveal: {
              playerId: actor.id,
              type: 'SEE_FUTURE',
              cards: top3,
              title: 'ดูอนาคต 3 ใบบนสุด',
              subtitle: 'การ์ดใบซ้ายสุดคือใบบนสุดที่จะถูกจั่วถัดไป',
            },
            logs: appendLog(
              baseState.logs,
              `${actor.name} แอบดูอนาคต 3 ใบบนสุดของกอง`,
              'action',
              now,
            ),
          },
        };
      }
      case 'alter_future': {
        const top3 = baseState.drawPile.slice(0, 3);
        if (top3.length <= 1) {
          return {
            state: {
              ...baseState,
              privateReveal: {
                playerId: actor.id,
                type: 'SEE_FUTURE',
                cards: top3,
                title: 'เปลี่ยนอนาคต',
                subtitle: 'ในกองเหลือการ์ดไม่เกิน 1 ใบจึงไม่ต้องสลับลำดับ',
              },
            },
          };
        }
        return {
          state: {
            ...baseState,
            pendingStep: {
              type: 'ALTER_FUTURE',
              playerId: actor.id,
              cards: top3,
            },
            logs: appendLog(
              baseState.logs,
              `${actor.name} กำลังจัดเรียงอนาคต 3 ใบบนสุดใหม่...`,
              'action',
              now,
            ),
          },
        };
      }
      case 'draw_bottom': {
        return { state: drawSpecificCard(baseState, true, now) };
      }
      case 'favor': {
        if (!target || !target.alive || target.hand.length === 0) {
          return {
            state: {
              ...baseState,
              logs: appendLog(
                baseState.logs,
                `${actor.name} ขอความช่วยเหลือจาก ${target?.name ?? 'ผู้เล่น'} แต่ไม่มีการ์ดบนมือ`,
                'neutral',
                now,
              ),
            },
          };
        }
        return {
          state: {
            ...baseState,
            pendingStep: {
              type: 'FAVOR_GIVE',
              fromPlayerId: target.id,
              toPlayerId: actor.id,
            },
            logs: appendLog(
              baseState.logs,
              `${actor.name} ใช้การ์ด "ช่วยหน่อย" รอ ${target.name} เลือกการ์ดส่งให้ 1 ใบ`,
              'action',
              now,
            ),
          },
        };
      }
      case 'combo_pair': {
        if (!target || !target.alive || target.hand.length === 0) {
          return {
            state: {
              ...baseState,
              logs: appendLog(
                baseState.logs,
                `${actor.name} เล่นคอมโบคู่ใส่ ${target?.name ?? 'ผู้เล่น'} แต่ไม่มีการ์ดให้ขโมย`,
                'neutral',
                now,
              ),
            },
          };
        }
        const stealIdx = Math.floor(rng() * target.hand.length);
        const stolen = target.hand[stealIdx];
        const nextPlayers = baseState.players.map((p, i) => {
          if (i === targetIdx) {
            return { ...p, hand: p.hand.filter((_, idx) => idx !== stealIdx) };
          }
          if (i === actorIdx) {
            return { ...p, hand: [...p.hand, stolen] };
          }
          return p;
        });
        return {
          state: {
            ...baseState,
            players: nextPlayers,
            privateReveal: {
              playerId: actor.id,
              type: 'LAST_STEAL',
              cards: [stolen],
              title: `ขโมยการ์ดจาก ${target.name} สำเร็จ`,
              subtitle: 'การ์ดใบนี้ถูกเพิ่มเข้ามือของคุณแล้ว',
            },
            logs: appendLog(
              baseState.logs,
              `${actor.name} เล่นคอมโบคู่ สุ่มขโมยการ์ดจาก ${target.name} 1 ใบ!`,
              'action',
              now,
            ),
          },
        };
      }
      case 'combo_triple': {
        if (!target || !target.alive || !pending.namedCardType) {
          return { state: baseState };
        }
        const namedMeta = CARD_CATALOG[pending.namedCardType];
        const matchIdx = target.hand.findIndex(
          (c) => c.type === pending.namedCardType,
        );
        if (matchIdx === -1) {
          return {
            state: {
              ...baseState,
              logs: appendLog(
                baseState.logs,
                `${actor.name} เล่นคอมโบตองขอ "${namedMeta.nameTh}" จาก ${target.name} แต่ไม่มี!`,
                'neutral',
                now,
              ),
            },
          };
        }
        const stolen = target.hand[matchIdx];
        const nextPlayers = baseState.players.map((p, i) => {
          if (i === targetIdx) {
            return { ...p, hand: p.hand.filter((_, idx) => idx !== matchIdx) };
          }
          if (i === actorIdx) {
            return { ...p, hand: [...p.hand, stolen] };
          }
          return p;
        });
        return {
          state: {
            ...baseState,
            players: nextPlayers,
            privateReveal: {
              playerId: actor.id,
              type: 'LAST_STEAL',
              cards: [stolen],
              title: `ได้การ์ด "${namedMeta.nameTh}" จาก ${target.name}`,
              subtitle: 'คอมโบ 3 ใบเหมือนทำงานสำเร็จ!',
            },
            logs: appendLog(
              baseState.logs,
              `${actor.name} เล่นคอมโบตองขอ "${namedMeta.nameTh}" จาก ${target.name} สำเร็จ!`,
              'action',
              now,
            ),
          },
        };
      }
      case 'combo_five': {
        const pickable = baseState.discardPile.filter(
          (c) => c.type !== 'exploding_kitten',
        );
        if (pickable.length === 0) {
          return { state: baseState };
        }
        return {
          state: {
            ...baseState,
            pendingStep: {
              type: 'FIVE_PICK',
              playerId: actor.id,
            },
            logs: appendLog(
              baseState.logs,
              `${actor.name} เล่นคอมโบ 5 ใบไม่ซ้ำ! กำลังเลือกการ์ดจากกองทิ้ง...`,
              'action',
              now,
            ),
          },
        };
      }
    }
  }

  // While Nope window or pendingStep is open, block normal turn actions
  if (state.pendingNope) {
    return { state, error: 'กรุณารอผลหน้าต่างการ์ดม่ายสักครู่' };
  }

  if (action.type === 'SUBMIT_ALTER_FUTURE') {
    if (
      !state.pendingStep ||
      state.pendingStep.type !== 'ALTER_FUTURE' ||
      state.pendingStep.playerId !== action.playerId
    ) {
      return { state, error: 'ไม่มีคำสั่งเปลี่ยนอนาคตที่รออยู่' };
    }
    const origCards = state.pendingStep.cards;
    if (action.orderedCardIds.length !== origCards.length) {
      return { state, error: 'จำนวนการ์ดไม่ถูกต้อง' };
    }
    const reordered: Card[] = [];
    for (const id of action.orderedCardIds) {
      const found = origCards.find((c) => c.id === id);
      if (!found || reordered.some((c) => c.id === id)) {
        return { state, error: 'ลำดับการ์ดไม่ถูกต้อง' };
      }
      reordered.push(found);
    }
    const nextDeck = [...reordered, ...state.drawPile.slice(origCards.length)];
    const actor = state.players.find((p) => p.id === action.playerId);
    return {
      state: {
        ...state,
        drawPile: nextDeck,
        pendingStep: null,
        logs: appendLog(
          state.logs,
          `${actor?.name ?? 'ผู้เล่น'} จัดเรียงอนาคต 3 ใบบนสุดเรียบร้อยแล้ว`,
          'action',
          now,
        ),
      },
    };
  }

  if (action.type === 'SUBMIT_FAVOR_CARD') {
    if (
      !state.pendingStep ||
      state.pendingStep.type !== 'FAVOR_GIVE' ||
      state.pendingStep.fromPlayerId !== action.playerId
    ) {
      return { state, error: 'ไม่มีคำสั่งส่งการ์ดที่รออยู่' };
    }
    const { fromPlayerId, toPlayerId } = state.pendingStep;
    const fromIdx = state.players.findIndex((p) => p.id === fromPlayerId);
    const toIdx = state.players.findIndex((p) => p.id === toPlayerId);
    const fromPlayer = state.players[fromIdx];
    const toPlayer = state.players[toIdx];
    if (!fromPlayer || !toPlayer) {
      return { state: { ...state, pendingStep: null } };
    }
    const cardIdx = fromPlayer.hand.findIndex((c) => c.id === action.cardId);
    if (cardIdx === -1) {
      return { state, error: 'ไม่พบการ์ดที่เลือกในมือ' };
    }
    const given = fromPlayer.hand[cardIdx];
    const nextPlayers = state.players.map((p, i) => {
      if (i === fromIdx) {
        return { ...p, hand: p.hand.filter((_, idx) => idx !== cardIdx) };
      }
      if (i === toIdx) {
        return { ...p, hand: [...p.hand, given] };
      }
      return p;
    });
    return {
      state: {
        ...state,
        players: nextPlayers,
        pendingStep: null,
        privateReveal: {
          playerId: toPlayer.id,
          type: 'LAST_STEAL',
          cards: [given],
          title: `ได้รับการ์ดจาก ${fromPlayer.name}`,
          subtitle: 'จากการใช้การ์ดช่วยหน่อย',
        },
        logs: appendLog(
          state.logs,
          `${fromPlayer.name} ส่งการ์ด 1 ใบให้ ${toPlayer.name} แล้ว`,
          'neutral',
          now,
        ),
      },
    };
  }

  if (action.type === 'SUBMIT_DEFUSE_INSERT') {
    if (
      !state.pendingStep ||
      state.pendingStep.type !== 'DEFUSE_INSERT' ||
      state.pendingStep.playerId !== action.playerId
    ) {
      return { state, error: 'ไม่มีเหมียวระเบิดรอสอดกลับเข้ากอง' };
    }
    const clampedIdx = Math.max(
      0,
      Math.min(state.drawPile.length, Math.floor(action.insertIndex)),
    );
    const nextDeck = [...state.drawPile];
    nextDeck.splice(clampedIdx, 0, state.pendingStep.explodingCard);

    const player = state.players.find((p) => p.id === action.playerId);
    const updated: GameState = {
      ...state,
      drawPile: nextDeck,
      pendingStep: null,
      logs: appendLog(
        state.logs,
        `${player?.name ?? 'ผู้เล่น'} แอบสอดเหมียวระเบิดกลับเข้ากองจั่วเรียบร้อย`,
        'safe',
        now,
      ),
    };
    return { state: advanceTurnAfterDrawOrSkip(updated) };
  }

  if (action.type === 'SUBMIT_FIVE_PICK') {
    if (
      !state.pendingStep ||
      state.pendingStep.type !== 'FIVE_PICK' ||
      state.pendingStep.playerId !== action.playerId
    ) {
      return { state, error: 'ไม่มีคำสั่งเลือกการ์ดจากกองทิ้ง' };
    }
    const discardIdx = state.discardPile.findIndex(
      (c) => c.id === action.cardId && c.type !== 'exploding_kitten',
    );
    if (discardIdx === -1) {
      return { state, error: 'ไม่พบการ์ดที่เลือกในกองทิ้ง' };
    }
    const picked = state.discardPile[discardIdx];
    const nextDiscard = state.discardPile.filter((_, i) => i !== discardIdx);
    const playerIdx = state.players.findIndex((p) => p.id === action.playerId);
    const nextPlayers = state.players.map((p, i) =>
      i === playerIdx ? { ...p, hand: [...p.hand, picked] } : p,
    );
    const actor = state.players[playerIdx];
    return {
      state: {
        ...state,
        players: nextPlayers,
        discardPile: nextDiscard,
        pendingStep: null,
        logs: appendLog(
          state.logs,
          `${actor.name} หยิบ "${CARD_CATALOG[picked.type].nameTh}" จากกองทิ้งขึ้นมือ`,
          'action',
          now,
        ),
      },
    };
  }

  if (state.pendingStep) {
    return { state, error: 'กรุณารอผู้เล่นทำขั้นตอนที่ค้างอยู่ให้เสร็จก่อน' };
  }

  // Turn-based actions: must be current alive player
  const current = state.players[state.currentPlayerIndex];
  if (!current || current.id !== action.playerId || !current.alive) {
    return { state, error: 'ยังไม่ถึงตาของคุณ' };
  }

  if (action.type === 'DRAW_CARD') {
    return { state: drawSpecificCard(state, false, now) };
  }

  if (action.type === 'PLAY_CARDS') {
    const selectedCards: Card[] = [];
    for (const id of action.cardIds) {
      const found = current.hand.find((c) => c.id === id);
      if (!found || selectedCards.some((c) => c.id === id)) {
        return { state, error: 'ไม่พบการ์ดที่เลือกบนมือ' };
      }
      selectedCards.push(found);
    }

    const classified = classifyPlay(selectedCards);
    if (!classified.valid || !classified.actionType) {
      return { state, error: classified.reason ?? 'ไม่สามารถเล่นการ์ดชุดนี้ได้' };
    }

    if (classified.requiresTarget) {
      const target = state.players.find((p) => p.id === action.targetId);
      if (!target || !target.alive || target.id === current.id) {
        return { state, error: 'กรุณาเลือกผู้เล่นเป้าหมายที่ยังมีชีวิตอยู่' };
      }
    }

    if (classified.requiresNamedCard) {
      if (!action.namedCardType || action.namedCardType === 'exploding_kitten') {
        return { state, error: 'กรุณาระบุชื่อการ์ดที่ต้องการขอ' };
      }
    }

    const playedIds = new Set(selectedCards.map((c) => c.id));
    const nextPlayers = state.players.map((p, i) =>
      i === state.currentPlayerIndex
        ? {
            ...p,
            hand: p.hand.filter((c) => !playedIds.has(c.id)),
            cardsPlayed: p.cardsPlayed + selectedCards.length,
          }
        : p,
    );

    const ts = action.now ?? now;
    const actionLabel =
      classified.actionType === 'combo_pair'
        ? 'คอมโบคู่ (2 ใบเหมือน)'
        : classified.actionType === 'combo_triple'
          ? 'คอมโบตอง (3 ใบเหมือน)'
          : classified.actionType === 'combo_five'
            ? 'คอมโบ 5 ใบไม่ซ้ำ'
            : CARD_CATALOG[selectedCards[0].type].nameTh;

    const targetPlayer = action.targetId
      ? state.players.find((p) => p.id === action.targetId)
      : null;

    return {
      state: {
        ...state,
        players: nextPlayers,
        discardPile: [...state.discardPile, ...selectedCards],
        privateReveal: null,
        pendingNope: {
          id: `nope_${ts}_${Math.floor(rng() * 10000)}`,
          actionType: classified.actionType,
          actorId: current.id,
          targetId: action.targetId,
          namedCardType: action.namedCardType,
          playedCards: selectedCards,
          nopeCount: 0,
          expiresAt: ts + NOPE_WINDOW_MS,
        },
        logs: appendLog(
          state.logs,
          targetPlayer
            ? `${current.name} เล่น "${actionLabel}" ใส่ ${targetPlayer.name}`
            : `${current.name} เล่น "${actionLabel}"`,
          'action',
          ts,
        ),
      },
    };
  }

  return { state, error: 'คำสั่งไม่ถูกต้อง' };
}

/**
 * Strips private hands, deck order, and other players' private modals
 * before sending game state over WebSocket to a specific player.
 */
export function buildClientGameView(
  state: GameState,
  viewerPlayerId: string,
): ClientGameView {
  const viewer = state.players.find((p) => p.id === viewerPlayerId);
  const current = state.players[state.currentPlayerIndex];

  const pendingStep = state.pendingStep
    ? state.pendingStep.type === 'ALTER_FUTURE'
      ? {
          type: 'ALTER_FUTURE' as const,
          playerId: state.pendingStep.playerId,
          cards:
            state.pendingStep.playerId === viewerPlayerId
              ? state.pendingStep.cards
              : undefined,
        }
      : state.pendingStep.type === 'DEFUSE_INSERT'
        ? {
            type: 'DEFUSE_INSERT' as const,
            playerId: state.pendingStep.playerId,
            deckCount: state.drawPile.length,
          }
        : state.pendingStep
    : null;

  return {
    phase: state.phase,
    myPlayerId: viewerPlayerId,
    myHand: viewer ? viewer.hand : [],
    players: state.players.map((p) => ({
      id: p.id,
      name: p.name,
      avatarId: p.avatarId,
      isBot: p.isBot,
      connected: p.connected,
      alive: p.alive,
      handCount: p.hand.length,
      defusesUsed: p.defusesUsed,
      cardsPlayed: p.cardsPlayed,
    })),
    currentPlayerId: current?.id ?? '',
    turnsRemaining: state.turnsRemaining,
    isUnderAttack: state.isUnderAttack,
    drawPileCount: state.drawPile.length,
    explodingKittensInDeck: state.drawPile.filter(
      (c) => c.type === 'exploding_kitten',
    ).length,
    discardPile: state.discardPile,
    pendingNope: state.pendingNope,
    pendingStep,
    privateReveal:
      state.privateReveal && state.privateReveal.playerId === viewerPlayerId
        ? state.privateReveal
        : null,
    winnerId: state.winnerId,
    turnCount: state.turnCount,
    logs: state.logs,
  };
}
