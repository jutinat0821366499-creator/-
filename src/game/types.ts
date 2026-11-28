export type CardType =
  | 'exploding_kitten'
  | 'defuse'
  | 'attack'
  | 'targeted_attack'
  | 'skip'
  | 'see_future'
  | 'alter_future'
  | 'shuffle'
  | 'draw_bottom'
  | 'favor'
  | 'nope'
  | 'feral_cat'
  | 'cat_tacocat'
  | 'cat_catermelon'
  | 'cat_potato'
  | 'cat_beard'
  | 'cat_rainbow';

export interface Card {
  id: string;
  type: CardType;
  hasPaw: boolean;
}

export interface CardMeta {
  type: CardType;
  nameTh: string;
  nameEn: string;
  descriptionTh: string;
  category: 'bomb' | 'defuse' | 'action' | 'nope' | 'cat';
  accentHex: string;
  bgTintHex: string;
  borderHex: string;
  pawCount: number;
  nonPawCount: number;
  requiresTarget?: boolean;
}

export interface Player {
  id: string;
  name: string;
  avatarId: number;
  isBot: boolean;
  connected: boolean;
  alive: boolean;
  hand: Card[];
  defusesUsed: number;
  cardsPlayed: number;
}

export interface PublicPlayer {
  id: string;
  name: string;
  avatarId: number;
  isBot: boolean;
  connected: boolean;
  alive: boolean;
  handCount: number;
  defusesUsed: number;
  cardsPlayed: number;
}

export type PendingNopeActionType =
  | 'attack'
  | 'targeted_attack'
  | 'skip'
  | 'see_future'
  | 'alter_future'
  | 'shuffle'
  | 'draw_bottom'
  | 'favor'
  | 'combo_pair'
  | 'combo_triple'
  | 'combo_five';

export interface PendingNopeWindow {
  id: string;
  actionType: PendingNopeActionType;
  actorId: string;
  targetId?: string;
  namedCardType?: CardType;
  playedCards: Card[];
  nopeCount: number;
  lastNopePlayerId?: string;
  expiresAt: number;
}

export type PendingStep =
  | {
      type: 'ALTER_FUTURE';
      playerId: string;
      cards: Card[];
    }
  | {
      type: 'FAVOR_GIVE';
      fromPlayerId: string;
      toPlayerId: string;
    }
  | {
      type: 'DEFUSE_INSERT';
      playerId: string;
      explodingCard: Card;
    }
  | {
      type: 'FIVE_PICK';
      playerId: string;
    };

export interface PrivateReveal {
  playerId: string;
  type: 'SEE_FUTURE' | 'LAST_STEAL';
  cards: Card[];
  title: string;
  subtitle: string;
}

export interface GameLogEntry {
  id: string;
  text: string;
  tone: 'neutral' | 'action' | 'danger' | 'safe' | 'nope';
  timestamp: number;
}

export type MatchPhase = 'PLAYING' | 'GAME_OVER';

export interface GameState {
  phase: MatchPhase;
  players: Player[];
  currentPlayerIndex: number;
  turnsRemaining: number;
  isUnderAttack: boolean;
  drawPile: Card[]; // index 0 = top of deck, last index = bottom of deck
  discardPile: Card[]; // last index = top of discard
  pendingNope: PendingNopeWindow | null;
  pendingStep: PendingStep | null;
  privateReveal: PrivateReveal | null;
  winnerId: string | null;
  turnCount: number;
  logs: GameLogEntry[];
}

export interface ClientGameView {
  phase: MatchPhase;
  myPlayerId: string;
  myHand: Card[];
  players: PublicPlayer[];
  currentPlayerId: string;
  turnsRemaining: number;
  isUnderAttack: boolean;
  drawPileCount: number;
  explodingKittensInDeck: number;
  discardPile: Card[];
  pendingNope: {
    id: string;
    actionType: PendingNopeActionType;
    actorId: string;
    targetId?: string;
    namedCardType?: CardType;
    playedCards: Card[];
    nopeCount: number;
    lastNopePlayerId?: string;
    expiresAt: number;
  } | null;
  pendingStep:
    | { type: 'ALTER_FUTURE'; playerId: string; cards?: Card[] }
    | { type: 'FAVOR_GIVE'; fromPlayerId: string; toPlayerId: string }
    | { type: 'DEFUSE_INSERT'; playerId: string; deckCount: number }
    | { type: 'FIVE_PICK'; playerId: string }
    | null;
  privateReveal: PrivateReveal | null;
  winnerId: string | null;
  turnCount: number;
  logs: GameLogEntry[];
}

export interface LobbyPlayer {
  id: string;
  name: string;
  avatarId: number;
  isBot: boolean;
  connected: boolean;
  isHost: boolean;
  isGuest?: boolean;
}

export interface PublicRoomSummary {
  code: string;
  hostName: string;
  playerCount: number;
  maxPlayers: number;
  inProgress: boolean;
}

export interface RoomPreviewSummary {
  exists: boolean;
  code: string;
  hostName?: string;
  playerCount?: number;
  maxPlayers?: number;
  inProgress?: boolean;
  isPublic?: boolean;
}

export type GameAction =
  | {
      type: 'PLAY_CARDS';
      playerId: string;
      cardIds: string[];
      targetId?: string;
      namedCardType?: CardType;
      now?: number;
    }
  | {
      type: 'PLAY_NOPE';
      playerId: string;
      cardId: string;
      now?: number;
    }
  | {
      type: 'RESOLVE_NOPE_WINDOW';
    }
  | {
      type: 'DRAW_CARD';
      playerId: string;
    }
  | {
      type: 'SUBMIT_ALTER_FUTURE';
      playerId: string;
      orderedCardIds: string[];
    }
  | {
      type: 'SUBMIT_FAVOR_CARD';
      playerId: string;
      cardId: string;
    }
  | {
      type: 'SUBMIT_DEFUSE_INSERT';
      playerId: string;
      insertIndex: number; // 0 = top of deck, drawPile.length = bottom
    }
  | {
      type: 'SUBMIT_FIVE_PICK';
      playerId: string;
      cardId: string;
    }
  | {
      type: 'DISMISS_REVEAL';
      playerId: string;
    };
