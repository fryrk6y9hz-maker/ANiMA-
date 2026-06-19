export type Habitat = "forest" | "swamp" | "sea";
export type PlayerId = "p1" | "p2";
export type Phase = "draw" | "main" | "attack";
export type Zone = "hand" | "field" | "mainDeck" | "resourceDeck" | "discard";

export type CardDefinition = {
  id: string;
  name: string;
  habitat: Habitat;
  cost: number;
  attack: number;
  health: number;
  effect: string;
  keywords?: string[];
  resource?: boolean;
  token?: boolean;
};

export type DeckDefinition = {
  habitat: Habitat;
  label: string;
  resourceCardId: string;
  main: Array<{ cardId: string; count: number }>;
};

export type CardInstance = {
  instanceId: string;
  cardId: string;
  currentAttack: number;
  currentHealth: number;
  movedThisTurn?: boolean;
};

export type PlayerState = {
  id: PlayerId;
  name: string;
  deckChoice: Habitat;
  score: number;
  mainDeck: CardInstance[];
  hand: CardInstance[];
  field: Array<CardInstance | null>;
  discard: CardInstance[];
};

export type LogEntry = {
  id: string;
  text: string;
};

export type Selection =
  | { type: "none" }
  | { type: "hand"; playerId: PlayerId; instanceId: string }
  | { type: "field"; playerId: PlayerId; slot: number };

export type WinnerState =
  | { type: "none" }
  | { type: "scoreGap"; winner: PlayerId }
  | { type: "turnLimit"; winner: PlayerId | "draw" };

export type GameState = {
  started: boolean;
  activePlayer: PlayerId;
  turn: number;
  phase: Phase;
  handVisibleFor: PlayerId | null;
  players: Record<PlayerId, PlayerState>;
  logs: LogEntry[];
  selection: Selection;
  winner: WinnerState;
};
