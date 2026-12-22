"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import ui from "@/ui/controls.module.css";
import type { ReplayEvent } from "../sdk/types";
import type { GameViewProps } from "../views";
import { core2048, slide, SIZE, type Direction, type State2048 } from "./core";
import styles from "./view.module.css";

const KEYS: Record<string, Direction> = {
  ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right",
};
const SWIPE = 24;

interface Tile { id: number; cell: number; value: number; state: "new" | "merged" | "still" }
interface Game { state: State2048; tiles: Tile[]; nextId: number }

function create(seed: string): Game {
  const state = core2048.init(seed, "default");
  const tiles = state.board.flatMap((value, cell) => (value ? [{ id: cell, cell, value, state: "new" as const }] : []));
  return { state, tiles, nextId: SIZE * SIZE };
}

/** 타일의 정체를 유지한 채 옮겨야 화면에서 미끄러지는 움직임이 보인다. */
function advance(game: Game, direction: Direction): Game | null {
  const { slides, moved } = slide(game.state.board, direction);
  if (!moved) return null;
  const state = core2048.apply(game.state, direction);
  const byCell = new Map(game.tiles.map((t) => [t.cell, t]));
  const next = new Map<number, Tile>();
  for (const { from, to, merged } of slides) {
    const tile = byCell.get(from)!;
    next.set(to, { ...tile, cell: to, value: merged ? tile.value * 2 : tile.value, state: merged ? "merged" : "still" });
  }
  const born = state.board.findIndex((value, cell) => value && !next.has(cell));
  next.set(born, { id: game.nextId, cell: born, value: state.board[born]!, state: "new" });
  return { state, tiles: [...next.values()].sort((a, b) => a.id - b.id), nextId: game.nextId + 1 };
}

export default function View2048({ seed, finish }: GameViewProps) {
  const [game, setGame] = useState(() => create(seed!));
  // 키를 빠르게 누르면 렌더보다 입력이 먼저 온다. 규칙은 항상 이 값에 적용한다.
  const current = useRef(game);
  const events = useRef<ReplayEvent[]>([]);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const done = useRef(false);

  const end = useCallback(() => {
    done.current = true;
    finish({ events: events.current, endTick: 0 });
  }, [finish]);

  const move = useCallback((direction: Direction) => {
    if (done.current) return;
    const next = advance(current.current, direction);
    if (!next) return;
    current.current = next;
    events.current.push({ tick: 0, input: direction });
    setGame(next);
    if (core2048.result(next.state).over) end();
  }, [end]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const direction = KEYS[e.code];
      if (!direction || e.ctrlKey || e.metaKey || e.altKey) return;
      if (done.current) return;
      e.preventDefault();
      move(direction);
    };
    addEventListener("keydown", down);
    return () => removeEventListener("keydown", down);
  }, [move]);

  const onPointerMove = (e: PointerEvent) => {
    if (!touch.current) return;
    const dx = e.clientX - touch.current.x, dy = e.clientY - touch.current.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE) return;
    touch.current = null;
    move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up");
  };

  const giveUp = () => {
    if (done.current) return;
    events.current.push({ tick: 0, input: "end" });
    end();
  };

  const rows = Array.from({ length: SIZE }, (_, y) => game.state.board.slice(y * SIZE, (y + 1) * SIZE).map((v) => v || "빈칸").join(" "));
  return (
    <div className={styles.game}>
      <div className={styles.bar}>
        <p>점수 <strong data-testid="score">{game.state.score.toLocaleString("ko-KR")}</strong></p>
        <button type="button" className={ui.secondary} onClick={giveUp} disabled={!game.state.moves}>여기서 끝내기</button>
      </div>
      <div
        className={styles.board}
        role="img"
        aria-label={`2048 판. ${rows.join(", ")}`}
        onPointerDown={(e) => { touch.current = { x: e.clientX, y: e.clientY }; e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerMove={onPointerMove}
        onPointerUp={() => { touch.current = null; }}
        onPointerCancel={() => { touch.current = null; }}
      >
        {Array.from({ length: SIZE * SIZE }, (_, i) => <i key={i} className={styles.slot} />)}
        <div className={styles.tiles}>
          {game.tiles.map((t) => (
            <div key={t.id} className={styles.tile} style={{ transform: `translate(${(t.cell % SIZE) * 100}%, ${Math.floor(t.cell / SIZE) * 100}%)` }}>
              {/* 값이 바뀌면 key가 바뀌어 합쳐지는 동작이 다시 재생된다. */}
              <span key={t.value} data-state={t.state} data-value={Math.min(t.value, 4096)} data-digits={String(t.value).length}>{t.value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
