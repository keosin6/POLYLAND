"use client";

import { useRef } from "react";
import { fx, HUES, pointIn } from "@/ui/fx";
import { sfx, stair } from "@/ui/sound";
import { useChange } from "@/ui/useChange";
import { PixelCanvas, type Paint } from "../play/PixelCanvas";
import { PadButton, RealtimeFrame, useKeys, useRealtime } from "../play/realtime";
import type { GameViewProps } from "../views";
import { blockStackCore, cellsOf, COLS, landing, levelOf, ROWS, TICK_MS, type BlockInput, type BlockState, type Piece } from "./core";
import styles from "./view.module.css";

const KEYS: Record<string, BlockInput> = { ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", ArrowUp: "cw", KeyW: "cw", KeyX: "cw", KeyZ: "ccw", ArrowDown: "softOn", KeyS: "softOn", Space: "hard", KeyC: "hold" };
const REPEATS: readonly BlockInput[] = ["left", "right"];
const C = 12;
/** 마을의 지붕과 벽에서 딴 색. [바탕, 밝은 면, 어두운 면, 무늬] */
const TILES = [["#5f8fa8", "#8fbdd0", "#3f6780"], ["#e0ab52", "#f8d58c", "#ab7431"], ["#7e5f97", "#a98bbf", "#594073"], ["#7f9b57", "#abc67c", "#58713c"], ["#b9553f", "#de8265", "#833629"], ["#52629c", "#7f90c9", "#384674"], ["#c07a45", "#e4a76f", "#8c532c"]] as const;

function tile(paint: Paint, kind: number, x: number, y: number) {
  const [main, light, dark] = TILES[kind]!;
  paint(dark, x, y, C, C);
  paint(main, x + 1, y + 1, C - 2, C - 2);
  paint(light, x + 1, y + 1, C - 2, 2);
  paint(light, x + 1, y + 1, 1, C - 3);
  // 색을 구분하기 어려워도 조각을 알아보도록 무늬를 다르게 넣는다.
  const marks = [[[5, 5, 2, 2]], [[4, 4, 4, 4]], [[5, 3, 2, 6], [3, 5, 6, 2]], [[3, 7, 3, 2], [6, 4, 3, 2]], [[3, 4, 3, 2], [6, 7, 3, 2]], [[3, 4, 2, 5]], [[7, 4, 2, 5]]][kind]!;
  for (const [mx, my, w, h] of marks) paint(dark, x + mx!, y + my!, w!, h!);
}

function Slot({ title, kinds }: { title: string; kinds: readonly number[] }) {
  return (
    <div className={styles.slot}>
      <span>{title}</span>
      <PixelCanvas
        width={52}
        height={Math.max(1, kinds.length) * 34}
        label={`${title} ${kinds.length ? `${kinds.length}개` : "없음"}`}
        draw={(_, paint) => kinds.forEach((kind, i) => {
          const cells = cellsOf({ kind, turn: 0, x: 0, y: 0 }), xs = cells.map(([x]) => x), ys = cells.map(([, y]) => y);
          const left = (52 - (Math.max(...xs) - Math.min(...xs) + 1) * C) / 2 - Math.min(...xs) * C, top = i * 34 + (34 - (Math.max(...ys) - Math.min(...ys) + 1) * C) / 2 - Math.min(...ys) * C;
          for (const [x, y] of cells) tile(paint, kind, left + x * C, top + y * C);
        })}
      />
    </div>
  );
}

/** 조각이 굳은 순간의 효과. 지워진 줄은 규칙이 이미 없앴으므로 굳기 전 판에서 다시 찾는다. */
function celebrate(table: HTMLElement | null, now: BlockState, before: BlockState) {
  const board = table?.querySelector("canvas"), at = (x: number, y: number) => pointIn(board, (x + 0.5) / COLS, (y + 0.5) / ROWS);
  if (now.over && !before.over) {
    fx.shake(table, 12, 500);
    now.board.forEach((v, i) => { if (v && i % 3 === 0) fx.burst(at(i % COLS, Math.floor(i / COLS)), { n: 2, colors: TILES[v - 1]!, speed: 160, size: 3, life: 0.8, wait: (ROWS - Math.floor(i / COLS)) * 0.02 }); });
    return;
  }
  if (now.board === before.board) {
    if (now.hold !== before.hold) sfx("card");
    else if (now.piece.turn !== before.piece.turn) sfx("flip", { loud: 0.7 });
    else if (now.piece.x !== before.piece.x) sfx("slide", { loud: 0.6 });
    return;
  }
  const landed = landing(before.board, before.piece), cells = cellsOf(landed), fell = landed.y - before.piece.y, colors = TILES[landed.kind]!;
  for (const [x, y] of cells) if (!cells.some(([ox, oy]) => ox === x && oy > y)) {
    fx.burst(pointIn(board, (x + 0.5) / COLS, (y + 1) / ROWS), { n: fell > 1 ? 5 : 2, colors: HUES.dust, speed: fell > 1 ? 190 : 90, to: -Math.PI / 2, wide: 2.6, life: 0.35 });
    if (fell > 1) fx.flash(board, colors[1], [x / COLS, Math.max(0, y - fell) / ROWS, 1 / COLS, fell / ROWS], { life: 0.22 });
  }
  sfx("lock", { loud: fell > 1 ? 1 : 0.7 });
  if (fell > 3) fx.shake(table, 3, 130);
  const lines = now.lines - before.lines;
  if (!lines) return;
  sfx("line", { pitch: stair(lines - 1) });
  const full = Array.from({ length: ROWS }, (_, y) => y).filter((y) => Array.from({ length: COLS }, (_, x) => x).every((x) => before.board[y * COLS + x] || cells.some(([cx, cy]) => cx === x && cy === y)));
  for (const y of full) {
    fx.flash(board, "#fff4cf", [0, y / ROWS, 1, 1 / ROWS], { life: 0.4 });
    for (let x = 0; x < COLS; x++) { const kind = (before.board[y * COLS + x] || landed.kind + 1) - 1; fx.burst(at(x, y), { n: 3 + lines, colors: TILES[kind]!, speed: 220 + lines * 60, size: 3, life: 0.7, wait: Math.abs(x - 4.5) * 0.018 }); }
  }
  const y = full[0] ?? 10;
  fx.shake(table, 3 + lines * 2, 200 + lines * 50);
  fx.word(at(4.5, y), ["", "한 줄!", "두 줄!", "세 줄!", "네 줄!!"][lines]!, { size: 26 + lines * 7, life: 900 });
  if (lines >= 4) fx.cheer(board, 3); else if (lines === 3) fx.cheer(board, 1);
  if (levelOf(now.lines) > levelOf(before.lines)) { fx.ring(board, HUES.gold[1], 220, { wait: 0.3 }); fx.word(pointIn(board, 0.5, 0.25), `${levelOf(now.lines)}단계!`, { size: 40, color: "#c9e39a", life: 1200, wait: 0.35 }); }
}

const tick = () => TICK_MS;
const RELEASE = ["softOff"] as const;

export default function BlockStackView({ seed, mode, finish }: GameViewProps) {
  const game = useRealtime({ core: blockStackCore, seed: seed!, mode, tickMs: tick, onPause: RELEASE, finish });
  const { state, act } = game, table = useRef<HTMLDivElement>(null);
  useChange(state, (now, before) => celebrate(table.current, now, before));
  useKeys((code, repeat) => {
    const input = KEYS[code];
    if (input && (!repeat || REPEATS.includes(input))) act(input);
    return !!input;
  }, !game.over, (code) => { if (KEYS[code] === "softOn") act("softOff"); });

  const draw = (paint: Paint) => {
    paint("#232038", 0, 0, COLS * C, ROWS * C);
    for (let x = 0; x < COLS; x++) if (x % 2) paint("#29263f", x * C, 0, C, ROWS * C);
    state.board.forEach((v, i) => { if (v) tile(paint, v - 1, (i % COLS) * C, Math.floor(i / COLS) * C); });
    if (state.over) return;
    const shadow = (piece: Piece) => { for (const [x, y] of cellsOf(piece)) { paint("#7b75a0", x * C, y * C, C, C); paint("#2f2b47", x * C + 1, y * C + 1, C - 2, C - 2); } };
    shadow(landing(state.board, state.piece));
    for (const [x, y] of cellsOf(state.piece)) tile(paint, state.piece.kind, x * C, y * C);
  };
  return (
    <RealtimeFrame
      game={game}
      size="tall"
      status={<>점수 <strong data-testid="score">{state.score.toLocaleString("ko-KR")}</strong> <span>{state.lines}줄, {levelOf(state.lines)}단계</span></>}
      controls={
        <>
          <PadButton label="왼쪽" onPress={() => act("left")} every={60} />
          <PadButton label="돌리기" onPress={() => act("cw")} />
          <PadButton label="오른쪽" onPress={() => act("right")} every={60} />
          <PadButton label="바꾸기" onPress={() => act("hold")} />
          <PadButton label="내리기" onPress={() => act("softOn")} onRelease={() => act("softOff")} />
          <PadButton label="놓기" onPress={() => act("hard")} />
        </>
      }
    >
      <div ref={table} className={styles.table}>
        <PixelCanvas width={COLS * C} height={ROWS * C} label={`블록 쌓기 판. ${state.lines}줄 지움`} draw={(_, paint) => draw(paint)} />
        <div className={styles.side}>
          <Slot title="다음" kinds={state.queue.slice(0, 3)} />
          <Slot title="보관" kinds={state.hold === null ? [] : [state.hold]} />
        </div>
      </div>
    </RealtimeFrame>
  );
}
