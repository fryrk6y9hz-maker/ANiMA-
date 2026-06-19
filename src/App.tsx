import { useMemo, useState } from "react";
import {
  ArrowRightLeft,
  ChevronRight,
  Dices,
  Eye,
  Hand,
  Heart,
  RotateCcw,
  Skull,
  Swords,
  Trophy,
  Zap
} from "lucide-react";
import { cards, decks, habitatLabels, habitatTone } from "./data/cards";
import {
  addScore,
  addTokenToHand,
  adjustAttack,
  advancePhase,
  attackForward,
  clearSelection,
  deerAttack,
  directAttack,
  damageFieldCard,
  drawMain,
  drawResourceCard,
  endTurn,
  healFieldCard,
  killFieldCard,
  moveSelectedToSlot,
  returnFieldCardToDeck,
  returnFieldCardToHand,
  revealHandForActivePlayer,
  sacrificeFieldCard,
  selectField,
  selectHand,
  selectedFieldSlot,
  setPhase,
  startGame,
  transformFieldCard
} from "./game/rules";
import type { CardInstance, GameState, Habitat, Phase, PlayerId, PlayerState } from "./game/types";

const phaseLabels: Record<Phase, string> = {
  draw: "ドロー",
  main: "召喚/操作",
  attack: "攻撃"
};

const playerOrder: PlayerId[] = ["p2", "p1"];

const habitats: Habitat[] = ["forest", "swamp", "sea"];

function initialGame(): GameState {
  return {
    started: false,
    activePlayer: "p1",
    turn: 1,
    phase: "draw",
    handVisibleFor: null,
    players: {
      p1: emptyPlayer("p1", "プレイヤー1", "forest"),
      p2: emptyPlayer("p2", "プレイヤー2", "swamp")
    },
    logs: [],
    selection: { type: "none" },
    winner: { type: "none" }
  };
}

function emptyPlayer(id: PlayerId, name: string, deckChoice: Habitat): PlayerState {
  return {
    id,
    name,
    deckChoice,
    score: 0,
    mainDeck: [],
    hand: [],
    field: [null, null, null, null],
    discard: []
  };
}

export function App() {
  const [p1Deck, setP1Deck] = useState<Habitat>("forest");
  const [p2Deck, setP2Deck] = useState<Habitat>("swamp");
  const [state, setState] = useState<GameState>(() => initialGame());

  if (!state.started) {
    return (
      <main className="setup-shell">
        <section className="setup-panel">
          <div>
            <p className="eyebrow">LOCAL TWO PLAYER</p>
            <h1>ANIMA!</h1>
            <p className="setup-copy">生物を増やし、生贄に捧げ、循環させる対戦カードゲーム。</p>
          </div>
          <div className="deck-pickers">
            <DeckPicker label="プレイヤー1" value={p1Deck} onChange={setP1Deck} />
            <DeckPicker label="プレイヤー2" value={p2Deck} onChange={setP2Deck} />
          </div>
          <button className="primary-action" onClick={() => setState(startGame(p1Deck, p2Deck))}>
            <Dices size={20} />
            ゲーム開始
          </button>
        </section>
      </main>
    );
  }

  const activePlayer = state.players[state.activePlayer];
  const handIsHidden = state.handVisibleFor !== state.activePlayer;

  return (
    <main className="game-shell">
      <section className="table-area">
        <Header state={state} />

        {handIsHidden ? (
          <TurnGate state={state} onReveal={() => setState(revealHandForActivePlayer(state))} />
        ) : (
          <>
            <div className="player-stack">
              {playerOrder.map((playerId) => (
                <PlayerArea
                  key={playerId}
                  state={state}
                  player={state.players[playerId]}
                  isActive={playerId === state.activePlayer}
                  handVisible={state.handVisibleFor === playerId}
                  onSelectHand={(instanceId) => setState(selectHand(state, playerId, instanceId))}
                  onSelectField={(slot) => {
                    const selectedSlot = selectedFieldSlot(state, playerId);
                    if (selectedSlot !== null && selectedSlot !== slot) {
                      setState(moveSelectedToSlot(state, playerId, slot));
                    } else if (state.selection.type === "hand" && state.selection.playerId === playerId) {
                      setState(moveSelectedToSlot(state, playerId, slot));
                    } else {
                      setState(selectField(state, playerId, slot));
                    }
                  }}
                />
              ))}
            </div>
          </>
        )}
      </section>

      <aside className="side-panel">
        <section className="control-block active-block">
          <p className="eyebrow">ACTIVE</p>
          <h2>{activePlayer.name}</h2>
          <div className="phase-tabs">
            {(["draw", "main", "attack"] as Phase[]).map((phase) => (
              <button
                key={phase}
                className={state.phase === phase ? "phase active" : "phase"}
                onClick={() => setState(setPhase(state, phase))}
              >
                {phaseLabels[phase]}
              </button>
            ))}
          </div>
          <div className="button-grid">
            <button onClick={() => setState(drawMain(state, state.activePlayer))}>メインを引く</button>
            <button onClick={() => setState(drawResourceCard(state, state.activePlayer))}>資源を引く</button>
            <button onClick={() => setState(advancePhase(state))}>
              <ChevronRight size={16} />
              次へ
            </button>
            <button onClick={() => setState(endTurn(state))}>ターン終了</button>
          </div>
        </section>

        <SelectionPanel state={state} onChange={setState} />
        <TokenPanel state={state} onChange={setState} />
        <LogPanel state={state} />
        <button className="reset-button" onClick={() => setState(initialGame())}>
          <RotateCcw size={16} />
          新しいゲーム
        </button>
      </aside>
    </main>
  );
}

function DeckPicker({ label, value, onChange }: { label: string; value: Habitat; onChange: (value: Habitat) => void }) {
  return (
    <div className="deck-picker">
      <h2>{label}</h2>
      <div className="deck-options">
        {habitats.map((habitat) => (
          <button
            key={habitat}
            className={`deck-option ${habitatTone[habitat]} ${value === habitat ? "selected" : ""}`}
            onClick={() => onChange(habitat)}
          >
            <span>{habitatLabels[habitat]}</span>
            <small>{decks[habitat].main.map((entry) => `${cards[entry.cardId].name}${entry.count}`).join(" / ")}</small>
          </button>
        ))}
      </div>
    </div>
  );
}

function Header({ state }: { state: GameState }) {
  const winnerText = useMemo(() => {
    if (state.winner.type === "none") return null;
    if (state.winner.type === "scoreGap") return `${state.players[state.winner.winner].name} が得点差7点で勝利`;
    if (state.winner.winner === "draw") return "30ターン終了、引き分け";
    return `${state.players[state.winner.winner].name} が30ターン終了時の得点で勝利`;
  }, [state]);

  return (
    <header className="top-bar">
      <div>
        <p className="eyebrow">ANIMA!</p>
        <h1>ターン {state.turn}</h1>
      </div>
      <div className="score-strip">
        <ScoreBadge player={state.players.p1} />
        <ScoreBadge player={state.players.p2} />
      </div>
      <div className={winnerText ? "winner-banner visible" : "winner-banner"}>
        <Trophy size={18} />
        {winnerText ?? "勝利条件: 得点差7 / 30ターン"}
      </div>
    </header>
  );
}

function ScoreBadge({ player }: { player: PlayerState }) {
  return (
    <div className={`score-badge ${habitatTone[player.deckChoice]}`}>
      <span>{player.name}</span>
      <strong>{player.score}</strong>
    </div>
  );
}

function TurnGate({ state, onReveal }: { state: GameState; onReveal: () => void }) {
  return (
    <section className="turn-gate">
      <Eye size={34} />
      <h2>{state.players[state.activePlayer].name} のターン</h2>
      <p>相手に手札が見えないようにしています。</p>
      <button className="primary-action compact" onClick={onReveal}>
        手札を表示して始める
      </button>
    </section>
  );
}

function PlayerArea({
  state,
  player,
  isActive,
  handVisible,
  onSelectHand,
  onSelectField
}: {
  state: GameState;
  player: PlayerState;
  isActive: boolean;
  handVisible: boolean;
  onSelectHand: (instanceId: string) => void;
  onSelectField: (slot: number) => void;
}) {
  return (
    <section className={`player-area ${isActive ? "active" : ""}`}>
      <div className="player-summary">
        <div>
          <p className="eyebrow">{habitatLabels[player.deckChoice]}</p>
          <h2>{player.name}</h2>
        </div>
        <div className="pile-stats">
          <span>山札 {player.mainDeck.length}</span>
          <span>手札 {player.hand.length}</span>
          <span>捨札 {player.discard.length}</span>
        </div>
      </div>

      <div className="field-row">
        {player.field.map((card, index) => (
          <FieldSlot
            key={index}
            card={card}
            slot={index}
            selected={state.selection.type === "field" && state.selection.playerId === player.id && state.selection.slot === index}
            onClick={() => onSelectField(index)}
          />
        ))}
      </div>

      <div className={handVisible ? "hand-row" : "hand-row hidden-hand"}>
        {handVisible ? (
          player.hand.map((card) => (
            <CardView
              key={card.instanceId}
              card={card}
              compact
              selected={state.selection.type === "hand" && state.selection.instanceId === card.instanceId}
              onClick={() => onSelectHand(card.instanceId)}
            />
          ))
        ) : (
          <div className="hand-cover">
            <Hand size={18} />
            手札非表示
          </div>
        )}
      </div>
    </section>
  );
}

function FieldSlot({
  card,
  slot,
  selected,
  onClick
}: {
  card: CardInstance | null;
  slot: number;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button className={selected ? "field-slot selected" : "field-slot"} onClick={onClick}>
      <span className="slot-number">{slot + 1}</span>
      {card ? <CardView card={card} field /> : <span className="empty-slot">空きマス</span>}
    </button>
  );
}

function CardView({
  card,
  compact = false,
  field = false,
  selected = false,
  onClick
}: {
  card: CardInstance;
  compact?: boolean;
  field?: boolean;
  selected?: boolean;
  onClick?: () => void;
}) {
  const definition = cards[card.cardId];
  const content = (
    <>
      <div className="card-topline">
        <strong>{definition.name}</strong>
        <span>{habitatLabels[definition.habitat]}</span>
      </div>
      <div className="card-stats">
        <span>コスト {definition.cost}</span>
        <span>攻 {card.currentAttack}</span>
        <span>体 {card.currentHealth}</span>
      </div>
      {!compact && <p>{definition.effect}</p>}
      {compact && <small>{definition.effect}</small>}
    </>
  );

  if (onClick) {
    return (
      <button className={`card ${habitatTone[definition.habitat]} ${compact ? "compact" : ""} ${selected ? "selected" : ""}`} onClick={onClick}>
        {content}
      </button>
    );
  }

  return <div className={`card ${habitatTone[definition.habitat]} ${field ? "field-card" : ""}`}>{content}</div>;
}

function SelectionPanel({ state, onChange }: { state: GameState; onChange: (state: GameState) => void }) {
  const selected =
    state.selection.type === "field" ? state.players[state.selection.playerId].field[state.selection.slot] : null;
  const selectedPlayerId = state.selection.type === "field" ? state.selection.playerId : state.activePlayer;
  const selectedSlot = state.selection.type === "field" ? state.selection.slot : null;

  return (
    <section className="control-block">
      <p className="eyebrow">SELECTED</p>
      <h2>{selected ? cards[selected.cardId].name : "カード未選択"}</h2>
      {selected && selectedSlot !== null ? (
        <>
          <div className="button-grid">
            <button onClick={() => onChange(attackForward(state, selectedPlayerId, selectedSlot))}>
              <Swords size={16} />
              正面攻撃
            </button>
            <button onClick={() => onChange(directAttack(state, selectedPlayerId, selectedSlot))}>直接攻撃</button>
            <button onClick={() => onChange(deerAttack(state, selectedPlayerId, selectedSlot))}>シカ攻撃</button>
            <button onClick={() => onChange(adjustAttack(state, selectedPlayerId, selectedSlot, 1))}>
              <Zap size={16} />
              攻撃+1
            </button>
            <button onClick={() => onChange(adjustAttack(state, selectedPlayerId, selectedSlot, -1))}>攻撃-1</button>
            <button onClick={() => onChange(damageFieldCard(state, selectedPlayerId, selectedSlot, 1))}>ダメージ1</button>
            <button onClick={() => onChange(healFieldCard(state, selectedPlayerId, selectedSlot))}>
              <Heart size={16} />
              体力回復
            </button>
            <button onClick={() => onChange(sacrificeFieldCard(state, selectedPlayerId, selectedSlot))}>生贄</button>
            <button onClick={() => onChange(killFieldCard(state, selectedPlayerId, selectedSlot))}>
              <Skull size={16} />
              死亡
            </button>
            <button onClick={() => onChange(returnFieldCardToHand(state, selectedPlayerId, selectedSlot))}>手札へ</button>
            <button onClick={() => onChange(returnFieldCardToDeck(state, selectedPlayerId, selectedSlot))}>山札へ</button>
          </div>
          <div className="mini-actions">
            <button onClick={() => onChange(transformFieldCard(state, selectedPlayerId, selectedSlot, "squirrel"))}>リス化</button>
            <button onClick={() => onChange(transformFieldCard(state, selectedPlayerId, selectedSlot, "frog"))}>カエル化</button>
            <button onClick={() => onChange(clearSelection(state))}>選択解除</button>
          </div>
        </>
      ) : (
        <p className="muted">手札カードを選んで空きマスを押すと召喚。場のカードを選んで空きマスを押すと移動、別の自分のカードを押すと位置交換。</p>
      )}
    </section>
  );
}

function TokenPanel({ state, onChange }: { state: GameState; onChange: (state: GameState) => void }) {
  return (
    <section className="control-block">
      <p className="eyebrow">MANUAL</p>
      <h2>手動補助</h2>
      <div className="button-grid">
        <button onClick={() => onChange(addTokenToHand(state, state.activePlayer, decks[state.players[state.activePlayer].deckChoice].resourceCardId))}>
          資源を手札へ
        </button>
        <button onClick={() => onChange(addTokenToHand(state, state.activePlayer, "squirrel"))}>リスを手札へ</button>
        <button onClick={() => onChange(addTokenToHand(state, state.activePlayer, "frog"))}>カエルを手札へ</button>
        <button onClick={() => onChange(addScore(state, state.activePlayer, 1))}>得点+1</button>
        <button onClick={() => onChange(addScore(state, state.activePlayer, -1))}>得点-1</button>
        <button onClick={() => onChange(clearSelection(state))}>
          <ArrowRightLeft size={16} />
          選択解除
        </button>
      </div>
    </section>
  );
}

function LogPanel({ state }: { state: GameState }) {
  return (
    <section className="control-block log-block">
      <p className="eyebrow">LOG</p>
      <div className="log-list">
        {state.logs.length === 0 ? <p className="muted">まだログはありません。</p> : null}
        {state.logs.map((entry) => (
          <p key={entry.id}>{entry.text}</p>
        ))}
      </div>
    </section>
  );
}
