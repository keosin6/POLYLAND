"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import ui from "@/ui/controls.module.css";
import { fx, HUES, pointIn } from "@/ui/fx";
import { sfx, stair } from "@/ui/sound";
import { useChange } from "@/ui/useChange";
import type { ReplayEvent } from "../sdk/types";
import type { GameViewProps } from "../views";
import { core2048, slide, SIZE, type Direction, type State2048 } from "./core";
import styles from "./view.module.css";

const KEYS: Record<string, Direction> = {
  ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right",
};
const SWIPE = 24;
const GLOW = [HUES.dust, HUES.gold, HUES.fire, HUES.party];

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

  const board = useRef<HTMLDivElement>(null);
  useChange(game, (now, before) => {
    const merged = now.tiles.filter((t) => t.state === "merged"), top = Math.max(0, ...merged.map((t) => t.value));
    sfx("slide");
    if (top) sfx("merge", { pitch: stair(Math.log2(top) - 2), wait: 0.05 });
    for (const t of merged) {
      const at = pointIn(board.current, ((t.cell % SIZE) + 0.5) / SIZE, (Math.floor(t.cell / SIZE) + 0.5) / SIZE), level = Math.log2(t.value);
      fx.burst(at, { n: 3 + level * 2, colors: GLOW[Math.min(GLOW.length - 1, Math.floor(level / 3))]!, shape: level >= 6 ? "star" : "dot", speed: 120 + level * 28, size: level >= 6 ? 3 : 2.4, life: 0.4 + level * 0.03, spread: 14, wait: 0.08 });
      if (level >= 5) fx.ring(at, HUES.gold[1], 34 + level * 7, { wait: 0.08 });
    }
    if (merged.length > 2) fx.word(pointIn(board.current, 0.5, 0.5), `${merged.length}번 합치기!`, { size: 22, life: 700, color: "#ffe1a6" });
    // 처음 만든 큰 수는 더 크게 알린다.
    if (top >= 128 && top > Math.max(...before.tiles.map((t) => t.value))) {
      fx.shake(board.current, top >= 1024 ? 10 : 6);
      fx.word(pointIn(board.current, 0.5, 0.4), `${top}!`, { size: top >= 1024 ? 64 : 46, life: 1200 });
      fx.cheer(board.current, top >= 2048 ? 3 : top >= 512 ? 2 : 1);
    }
  });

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
        ref={board}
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
