"use client";

import { useRef } from "react";
import { PixelCanvas, type Paint } from "../play/PixelCanvas";
import { RealtimeFrame, useKeys, useRealtime } from "../play/realtime";
import type { GameViewProps } from "../views";
import { SIZE, snakeCore, stepMs, type Direction, type SnakeState } from "./core";

const KEYS: Record<string, Direction> = { ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right" };
const C = 12;
const SWIPE = 18;

function draw(state: SnakeState, paint: Paint) {
  for (let i = 0; i < SIZE * SIZE; i++) {
    const x = i % SIZE, y = Math.floor(i / SIZE);
    paint((x + y) % 2 ? "#5f7a45" : "#69854b", x * C, y * C, C, C);
    if ((i * 7) % 23 === 0) { paint("#86a35c", x * C + 3, y * C + 5, 1, 3); paint("#86a35c", x * C + 5, y * C + 6, 1, 2); }
  }
  const fx = (state.food % SIZE) * C, fy = Math.floor(state.food / SIZE) * C;
  if (state.food >= 0) {
    paint("#3d5230", fx + 2, fy + 10, 8, 1);
    paint("#b8432f", fx + 2, fy + 4, 8, 5); paint("#b8432f", fx + 3, fy + 3, 6, 7); paint("#e77a5a", fx + 3, fy + 4, 2, 2);
    paint("#5a3b2a", fx + 6, fy + 1, 1, 3); paint("#b9d27f", fx + 7, fy + 1, 3, 1);
  }
  state.body.toReversed().forEach((cell, back) => {
    const i = state.body.length - 1 - back, x = (cell % SIZE) * C, y = Math.floor(cell / SIZE) * C;
    const main = state.dead ? "#8d7f86" : i % 4 < 2 ? "#e0a045" : "#cf8a38";
    paint("#4a2c33", x, y + 1, C, C - 1); paint("#4a2c33", x + 1, y, C - 2, C);
    paint(main, x + 1, y + 1, C - 2, C - 2); paint("#f6cf83", x + 2, y + 2, C - 5, 2);
    if (i) return;
    const across = state.dir === "left" || state.dir === "right";
    const fore = state.dir === "right" || state.dir === "down" ? 7 : 3;
    for (const side of [2, 8]) paint("#2b1a22", x + (across ? fore : side), y + (across ? side : fore), 2, 2);
  });
}

export default function SnakeView({ seed, mode, finish }: GameViewProps) {
  const game = useRealtime({ core: snakeCore, seed: seed!, mode, tickMs: stepMs, finish });
  const touch = useRef<{ x: number; y: number } | null>(null);
  const { state, act } = game;
  useKeys((code) => {
    const dir = KEYS[code];
    if (dir) act(dir);
    return !!dir;
  }, !game.over);
  return (
    <RealtimeFrame game={game} status={<>점수 <strong data-testid="score">{state.score}</strong></>}>
      <div
        onPointerDown={(e) => { touch.current = { x: e.clientX, y: e.clientY }; e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerMove={(e) => {
          if (!touch.current) return;
          const dx = e.clientX - touch.current.x, dy = e.clientY - touch.current.y;
          if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE) return;
          // 손가락을 떼지 않고 이어서 꺾을 수 있다.
          touch.current = { x: e.clientX, y: e.clientY };
          act(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up");
        }}
        onPointerUp={() => { touch.current = null; }}
        onPointerCancel={() => { touch.current = null; }}
      >
        <PixelCanvas width={SIZE * C} height={SIZE * C} label={`스네이크 판. 길이 ${state.body.length}칸`} draw={(_, paint) => draw(state, paint)} />
      </div>
    </RealtimeFrame>
  );
}
