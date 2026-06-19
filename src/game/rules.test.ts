import { describe, expect, it } from "vitest";
import { cards } from "../data/cards";
import {
  addScore,
  adjustAttack,
  drawMain,
  drawResourceCard,
  endTurn,
  killFieldCard,
  moveSelectedToSlot,
  revealHandForActivePlayer,
  sacrificeFieldCard,
  selectHand,
  startGame
} from "./rules";

describe("ANIMA! MVP rules", () => {
  it("deals three main cards and one resource card to each player", () => {
    const state = startGame("forest", "sea");

    expect(state.players.p1.hand).toHaveLength(4);
    expect(state.players.p2.hand).toHaveLength(4);
    expect(state.players.p1.mainDeck).toHaveLength(7);
    expect(state.players.p2.mainDeck).toHaveLength(7);
    expect(cards[state.players.p1.hand[3].cardId].resource).toBe(true);
  });

  it("blocks the first player draw on turn one", () => {
    const state = startGame("forest", "swamp");
    const afterMainDraw = drawMain(state, "p1");
    const afterResourceDraw = drawResourceCard(state, "p1");

    expect(afterMainDraw.players.p1.hand).toHaveLength(4);
    expect(afterResourceDraw.players.p1.hand).toHaveLength(4);
    expect(afterMainDraw.logs[0].text).toContain("先攻1ターン目");
  });

  it("summons a selected hand card into an empty field slot", () => {
    const state = startGame("forest", "swamp");
    const card = state.players.p1.hand[0];
    const selected = selectHand(state, "p1", card.instanceId);
    const afterSummon = moveSelectedToSlot(selected, "p1", 0);

    expect(afterSummon.players.p1.field[0]?.instanceId).toBe(card.instanceId);
    expect(afterSummon.players.p1.hand.some((item) => item.instanceId === card.instanceId)).toBe(false);
  });

  it("logs sacrifice, death, and attack adjustments", () => {
    let state = startGame("forest", "swamp");
    const first = state.players.p1.hand[0];
    const second = state.players.p1.hand[1];
    state = moveSelectedToSlot(selectHand(state, "p1", first.instanceId), "p1", 0);
    state = moveSelectedToSlot(selectHand(state, "p1", second.instanceId), "p1", 1);
    state = sacrificeFieldCard(state, "p1", 0);
    state = adjustAttack(state, "p1", 1, 1);
    state = killFieldCard(state, "p1", 1);

    const logText = state.logs.map((entry) => entry.text).join("\n");
    expect(logText).toContain("生贄");
    expect(logText).toContain("攻撃力 +1");
    expect(logText).toContain("死亡");
  });

  it("hides the next player's hand until it is revealed", () => {
    let state = startGame("forest", "swamp");
    state = endTurn(state);

    expect(state.activePlayer).toBe("p2");
    expect(state.handVisibleFor).toBeNull();

    state = revealHandForActivePlayer(state);
    expect(state.handVisibleFor).toBe("p2");
  });

  it("detects score gap victory and turn limit draw", () => {
    const gap = addScore(startGame("forest", "swamp"), "p1", 7);
    expect(gap.winner).toEqual({ type: "scoreGap", winner: "p1" });

    let limit = startGame("forest", "swamp");
    limit = { ...limit, turn: 30, activePlayer: "p2", phase: "attack" };
    limit = endTurn(limit);
    expect(limit.winner).toEqual({ type: "turnLimit", winner: "draw" });
  });
});
