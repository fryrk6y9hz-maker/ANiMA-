import { cards, decks } from "../data/cards";
import type { CardInstance, GameState, Habitat, Phase, PlayerId, PlayerState, WinnerState } from "./types";

const opponentOf = (playerId: PlayerId): PlayerId => (playerId === "p1" ? "p2" : "p1");
const phaseOrder: Phase[] = ["draw", "main", "attack"];

let nextInstanceNumber = 1;

export function createCardInstance(cardId: string): CardInstance {
  const card = cards[cardId];
  return {
    instanceId: `${cardId}-${nextInstanceNumber++}`,
    cardId,
    currentAttack: card.attack,
    currentHealth: card.health
  };
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[swapIndex]] = [copy[swapIndex], copy[index]];
  }
  return copy;
}

function buildMainDeck(habitat: Habitat): CardInstance[] {
  const entries = decks[habitat].main.flatMap((entry) =>
    Array.from({ length: entry.count }, () => createCardInstance(entry.cardId))
  );
  return shuffle(entries);
}

function drawFromMain(player: PlayerState): { player: PlayerState; card?: CardInstance; deckEmpty: boolean } {
  if (player.mainDeck.length === 0) {
    return { player, deckEmpty: true };
  }
  const [card, ...mainDeck] = player.mainDeck;
  return {
    player: { ...player, mainDeck, hand: [...player.hand, card] },
    card,
    deckEmpty: mainDeck.length === 0
  };
}

function drawResource(player: PlayerState): { player: PlayerState; card: CardInstance } {
  const card = createCardInstance(decks[player.deckChoice].resourceCardId);
  return { player: { ...player, hand: [...player.hand, card] }, card };
}

function makePlayer(id: PlayerId, name: string, deckChoice: Habitat): PlayerState {
  let player: PlayerState = {
    id,
    name,
    deckChoice,
    score: 0,
    mainDeck: buildMainDeck(deckChoice),
    hand: [],
    field: [null, null, null, null],
    discard: []
  };

  for (let i = 0; i < 3; i += 1) {
    player = drawFromMain(player).player;
  }
  player = drawResource(player).player;
  return player;
}

function log(state: GameState, text: string): GameState {
  return {
    ...state,
    logs: [{ id: `${Date.now()}-${state.logs.length}`, text }, ...state.logs].slice(0, 80)
  };
}

function updatePlayer(state: GameState, playerId: PlayerId, updater: (player: PlayerState) => PlayerState): GameState {
  return {
    ...state,
    players: {
      ...state.players,
      [playerId]: updater(state.players[playerId])
    }
  };
}

function findInField(player: PlayerState, instanceId: string): number {
  return player.field.findIndex((card) => card?.instanceId === instanceId);
}

function applyWinner(state: GameState): GameState {
  const p1 = state.players.p1;
  const p2 = state.players.p2;
  let winner: WinnerState = { type: "none" };

  if (Math.abs(p1.score - p2.score) >= 7) {
    winner = { type: "scoreGap", winner: p1.score > p2.score ? "p1" : "p2" };
  } else if (state.turn >= 30 && state.activePlayer === "p2" && state.phase === "attack") {
    winner = {
      type: "turnLimit",
      winner: p1.score === p2.score ? "draw" : p1.score > p2.score ? "p1" : "p2"
    };
  }

  return { ...state, winner };
}

export function startGame(p1Deck: Habitat, p2Deck: Habitat): GameState {
  const state: GameState = {
    started: true,
    activePlayer: "p1",
    turn: 1,
    phase: "draw",
    handVisibleFor: "p1",
    players: {
      p1: makePlayer("p1", "プレイヤー1", p1Deck),
      p2: makePlayer("p2", "プレイヤー2", p2Deck)
    },
    logs: [],
    selection: { type: "none" },
    winner: { type: "none" }
  };

  return log(state, "ゲーム開始。先攻1ターン目はドローなし。");
}

export function drawMain(state: GameState, playerId: PlayerId): GameState {
  if (state.turn === 1 && playerId === "p1" && state.activePlayer === "p1") {
    return log(state, "先攻1ターン目はドローしない。");
  }
  const result = drawFromMain(state.players[playerId]);
  let next = updatePlayer(state, playerId, () => result.player);
  if (result.card) {
    next = log(next, `${state.players[playerId].name} がメインデッキから ${cards[result.card.cardId].name} を引いた。`);
  } else {
    next = log(next, `${state.players[playerId].name} のメインデッキがないため、資源ドローを行ってください。`);
  }
  if (result.deckEmpty) {
    next = log(next, `${state.players[playerId].name} のメインデッキがなくなった。終末カウント開始。`);
  }
  return next;
}

export function drawResourceCard(state: GameState, playerId: PlayerId): GameState {
  if (state.turn === 1 && playerId === "p1" && state.activePlayer === "p1") {
    return log(state, "先攻1ターン目はドローしない。");
  }
  const result = drawResource(state.players[playerId]);
  const next = updatePlayer(state, playerId, () => result.player);
  return log(next, `${state.players[playerId].name} が資源デッキから ${cards[result.card.cardId].name} を引いた。`);
}

export function addTokenToHand(state: GameState, playerId: PlayerId, cardId: string): GameState {
  const instance = createCardInstance(cardId);
  const next = updatePlayer(state, playerId, (player) => ({ ...player, hand: [...player.hand, instance] }));
  return log(next, `${state.players[playerId].name} の手札に ${cards[cardId].name} を加えた。`);
}

export function summonFromHand(state: GameState, playerId: PlayerId, instanceId: string, slot: number): GameState {
  const player = state.players[playerId];
  if (player.field[slot]) return log(state, "そのマスにはすでに生物がいる。");
  const card = player.hand.find((item) => item.instanceId === instanceId);
  if (!card) return state;

  const next = updatePlayer(state, playerId, (current) => ({
    ...current,
    hand: current.hand.filter((item) => item.instanceId !== instanceId),
    field: current.field.map((item, index) => (index === slot ? card : item))
  }));
  return log(next, `${player.name} が ${cards[card.cardId].name} を${slot + 1}番に召喚した。`);
}

export function sacrificeFieldCard(state: GameState, playerId: PlayerId, slot: number): GameState {
  const player = state.players[playerId];
  const card = player.field[slot];
  if (!card) return state;
  const next = updatePlayer(state, playerId, (current) => ({
    ...current,
    field: current.field.map((item, index) => (index === slot ? null : item)),
    discard: [...current.discard, card]
  }));
  return log(next, `${player.name} が ${cards[card.cardId].name} を生贄にした。`);
}

export function moveFieldCard(state: GameState, playerId: PlayerId, fromSlot: number, toSlot: number): GameState {
  const player = state.players[playerId];
  const card = player.field[fromSlot];
  if (!card || player.field[toSlot]) return log(state, "移動できない。移動元または移動先を確認してください。");
  const moved = { ...card, movedThisTurn: true };
  const next = updatePlayer(state, playerId, (current) => ({
    ...current,
    field: current.field.map((item, index) => {
      if (index === fromSlot) return null;
      if (index === toSlot) return moved;
      return item;
    })
  }));
  return log(next, `${player.name} の ${cards[card.cardId].name} を${toSlot + 1}番へ移動した。`);
}

export function swapFieldCards(state: GameState, playerId: PlayerId, firstSlot: number, secondSlot: number): GameState {
  const player = state.players[playerId];
  const first = player.field[firstSlot];
  const second = player.field[secondSlot];
  if (!first || !second || firstSlot === secondSlot) return log(state, "位置交換には自分の生物2体が必要です。");
  const next = updatePlayer(state, playerId, (current) => ({
    ...current,
    field: current.field.map((item, index) => {
      if (index === firstSlot) return { ...second, movedThisTurn: true };
      if (index === secondSlot) return { ...first, movedThisTurn: true };
      return item;
    })
  }));
  return log(next, `${player.name} の${firstSlot + 1}番と${secondSlot + 1}番を入れ替えた。`);
}

export function damageFieldCard(state: GameState, playerId: PlayerId, slot: number, amount: number): GameState {
  const player = state.players[playerId];
  const target = player.field[slot];
  if (!target) return state;
  const damaged = { ...target, currentHealth: target.currentHealth - amount };
  let next = updatePlayer(state, playerId, (current) => ({
    ...current,
    field: current.field.map((item, index) => (index === slot ? damaged : item))
  }));
  next = log(next, `${player.name} の ${cards[target.cardId].name} に${amount}ダメージ。`);

  if (damaged.currentHealth <= 0) {
    next = killFieldCard(next, playerId, slot, "死亡");
  }
  return next;
}

export function healFieldCard(state: GameState, playerId: PlayerId, slot: number): GameState {
  const target = state.players[playerId].field[slot];
  if (!target) return state;
  const base = cards[target.cardId];
  const next = updatePlayer(state, playerId, (player) => ({
    ...player,
    field: player.field.map((item, index) => (index === slot ? { ...target, currentHealth: base.health } : item))
  }));
  return log(next, `${state.players[playerId].name} の ${base.name} の体力を元に戻した。`);
}

export function killFieldCard(state: GameState, playerId: PlayerId, slot: number, reason = "死亡"): GameState {
  const player = state.players[playerId];
  const card = player.field[slot];
  if (!card) return state;
  const next = updatePlayer(state, playerId, (current) => ({
    ...current,
    field: current.field.map((item, index) => (index === slot ? null : item)),
    discard: [...current.discard, card]
  }));
  return log(next, `${player.name} の ${cards[card.cardId].name} が${reason}した。`);
}

export function returnFieldCardToHand(state: GameState, playerId: PlayerId, slot: number): GameState {
  const card = state.players[playerId].field[slot];
  if (!card) return state;
  const next = updatePlayer(state, playerId, (player) => ({
    ...player,
    field: player.field.map((item, index) => (index === slot ? null : item)),
    hand: [...player.hand, card]
  }));
  return log(next, `${state.players[playerId].name} の ${cards[card.cardId].name} を手札に戻した。`);
}

export function returnFieldCardToDeck(state: GameState, playerId: PlayerId, slot: number): GameState {
  const card = state.players[playerId].field[slot];
  if (!card) return state;
  const next = updatePlayer(state, playerId, (player) => ({
    ...player,
    field: player.field.map((item, index) => (index === slot ? null : item)),
    mainDeck: [card, ...player.mainDeck]
  }));
  return log(next, `${state.players[playerId].name} の ${cards[card.cardId].name} を山札の上に戻した。`);
}

export function adjustAttack(state: GameState, playerId: PlayerId, slot: number, amount: number): GameState {
  const card = state.players[playerId].field[slot];
  if (!card) return state;
  const updated = { ...card, currentAttack: Math.max(0, card.currentAttack + amount) };
  const next = updatePlayer(state, playerId, (player) => ({
    ...player,
    field: player.field.map((item, index) => (index === slot ? updated : item))
  }));
  const label = amount > 0 ? `+${amount}` : `${amount}`;
  return log(next, `${state.players[playerId].name} の ${cards[card.cardId].name} の攻撃力 ${label}。`);
}

export function addScore(state: GameState, playerId: PlayerId, amount: number): GameState {
  const next = updatePlayer(state, playerId, (player) => ({ ...player, score: Math.max(0, player.score + amount) }));
  return applyWinner(log(next, `${state.players[playerId].name} が${amount}点を得た。`));
}

export function attackForward(state: GameState, playerId: PlayerId, slot: number): GameState {
  const attacker = state.players[playerId].field[slot];
  if (!attacker) return state;
  const opponentId = opponentOf(playerId);
  const target = state.players[opponentId].field[slot];
  if (target) {
    return damageFieldCard(state, opponentId, slot, attacker.currentAttack);
  }
  return addScore(state, playerId, attacker.currentAttack);
}

export function directAttack(state: GameState, playerId: PlayerId, slot: number): GameState {
  const attacker = state.players[playerId].field[slot];
  if (!attacker) return state;
  return addScore(state, playerId, attacker.currentAttack);
}

export function deerAttack(state: GameState, playerId: PlayerId, slot: number): GameState {
  const attacker = state.players[playerId].field[slot];
  if (!attacker) return state;
  const opponentId = opponentOf(playerId);
  const targets = [slot - 1, slot + 1].filter((targetSlot) => targetSlot >= 0 && targetSlot <= 3);
  return targets.reduce((next, targetSlot) => {
    if (next.players[opponentId].field[targetSlot]) {
      return damageFieldCard(next, opponentId, targetSlot, attacker.currentAttack);
    }
    return next;
  }, log(state, `${state.players[playerId].name} のシカが斜め前を攻撃した。`));
}

export function setPhase(state: GameState, phase: Phase): GameState {
  return { ...state, phase };
}

export function advancePhase(state: GameState): GameState {
  const currentIndex = phaseOrder.indexOf(state.phase);
  if (currentIndex < phaseOrder.length - 1) {
    return { ...state, phase: phaseOrder[currentIndex + 1] };
  }
  return endTurn(state);
}

export function endTurn(state: GameState): GameState {
  const nextPlayer = opponentOf(state.activePlayer);
  const nextTurn = state.activePlayer === "p2" ? state.turn + 1 : state.turn;
  const turnLimitWinner: WinnerState | null =
    state.activePlayer === "p2" && state.turn >= 30
      ? {
          type: "turnLimit",
          winner:
            state.players.p1.score === state.players.p2.score
              ? "draw"
              : state.players.p1.score > state.players.p2.score
                ? "p1"
                : "p2"
        }
      : null;
  const clearedMovement = {
    ...state,
    activePlayer: nextPlayer,
    turn: nextTurn,
    phase: "draw" as Phase,
    handVisibleFor: null,
    selection: { type: "none" as const },
    players: {
      p1: clearMovedFlags(state.players.p1),
      p2: clearMovedFlags(state.players.p2)
    },
    winner: turnLimitWinner ?? state.winner
  };
  return turnLimitWinner
    ? log(clearedMovement, `${state.players[state.activePlayer].name} のターン終了。30ターン終了。`)
    : applyWinner(log(clearedMovement, `${state.players[state.activePlayer].name} のターン終了。手札を隠しました。`));
}

function clearMovedFlags(player: PlayerState): PlayerState {
  return {
    ...player,
    field: player.field.map((card) => (card ? { ...card, movedThisTurn: false } : null))
  };
}

export function revealHandForActivePlayer(state: GameState): GameState {
  return {
    ...state,
    handVisibleFor: state.activePlayer
  };
}

export function transformFieldCard(state: GameState, playerId: PlayerId, slot: number, cardId: string): GameState {
  const current = state.players[playerId].field[slot];
  if (!current) return state;
  const replacement = createCardInstance(cardId);
  const next = updatePlayer(state, playerId, (player) => ({
    ...player,
    field: player.field.map((item, index) => (index === slot ? replacement : item))
  }));
  return log(next, `${state.players[playerId].name} の ${cards[current.cardId].name} を ${cards[cardId].name} に変化させた。`);
}

export function selectedFieldSlot(state: GameState, playerId: PlayerId): number | null {
  if (state.selection.type !== "field" || state.selection.playerId !== playerId) return null;
  return state.selection.slot;
}

export function selectField(state: GameState, playerId: PlayerId, slot: number): GameState {
  return { ...state, selection: { type: "field", playerId, slot } };
}

export function selectHand(state: GameState, playerId: PlayerId, instanceId: string): GameState {
  return { ...state, selection: { type: "hand", playerId, instanceId } };
}

export function clearSelection(state: GameState): GameState {
  return { ...state, selection: { type: "none" } };
}

export function moveSelectedToSlot(state: GameState, playerId: PlayerId, slot: number): GameState {
  if (state.selection.type === "hand" && state.selection.playerId === playerId) {
    return clearSelection(summonFromHand(state, playerId, state.selection.instanceId, slot));
  }
  if (state.selection.type === "field" && state.selection.playerId === playerId) {
    const selectedSlot = state.selection.slot;
    if (state.players[playerId].field[slot]) {
      return clearSelection(swapFieldCards(state, playerId, selectedSlot, slot));
    }
    return clearSelection(moveFieldCard(state, playerId, selectedSlot, slot));
  }
  return state;
}

export function findFieldCardSlot(state: GameState, playerId: PlayerId, instanceId: string): number {
  return findInField(state.players[playerId], instanceId);
}
