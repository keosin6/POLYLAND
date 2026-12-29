"use client";

import { useRef } from "react";
import { FRAME_H, FRAME_W, PAD_TOP, PAD_X } from "@/modules/avatar/sprite";
import { fx, HUES, pointIn } from "@/ui/fx";
import { sfx } from "@/ui/sound";
import { useChange } from "@/ui/useChange";
import { PixelCanvas, useAvatarSheet, type Paint } from "../play/PixelCanvas";
import { PadButton, RealtimeFrame, useKeys, useRealtime } from "../play/realtime";
import type { GameViewProps } from "../views";
import { endlessRunCore, GROUND, HEIGHT, OBSTACLES, RUNNER_X, speedOf, TICK_MS, WIDTH, type RunInput, type RunState } from "./core";

const KEYS: Record<string, RunInput> = { Space: "jump", ArrowUp: "jump", KeyW: "jump", ArrowDown: "duckOn", KeyS: "duckOn" };
const RELEASE = ["duckOff"] as const;
const tick = () => TICK_MS;
/** 되풀이되는 배경의 왼쪽 끝들. */
const repeat = (dist: number, every: number) => Array.from({ length: Math.ceil(WIDTH / every) + 2 }, (_, i) => ({ x: i * every - (dist % every), n: Math.floor(dist / every) + i }));

function scenery(dist: number, paint: Paint) {
  ["#4b4a7a", "#6b5480", "#94607c", "#c17a6e", "#e6a56c"].forEach((c, i) => paint(c, 0, i * 20, WIDTH, 20));
  paint("#ffdf9a", 236, 58, 22, 22); paint("#ffdf9a", 239, 55, 16, 28); paint("#ffdf9a", 233, 61, 28, 16);
  for (const { x, n } of repeat(dist * 0.12, 70)) { const h = 18 + (n * 13) % 17; paint("#6a4f73", x, 92 - h, 74, h + 12); paint("#7d5b7c", x + 12, 86 - h, 40, 8); }
  for (const { x, n } of repeat(dist * 0.35, 58)) {
    const h = 26 + (n * 11) % 15, top = 106 - h;
    paint("#4d3a58", x, top, 46, h);
    for (let i = 0; i < 6; i++) paint("#5d4055", x - 3 + i * 3, top - i * 2, 52 - i * 6, 2);
    paint("#ffcf7e", x + 8, top + 10, 6, 7); if (n % 3) paint("#ffcf7e", x + 28, top + 10, 6, 7);
  }
  paint("#6f7f4c", 0, 104, WIDTH, 8); paint("#879a59", 0, 104, WIDTH, 2);
  for (const { x, n } of repeat(dist * 0.7, 96)) { paint("#3f2f3a", x + 20, 66, 3, 42); paint("#ffe2a0", x + 17, 58, 9, 9); paint("#fff4d2", x + 19, 60, 5, 5); if (n % 2) { paint("#4d6239", x + 52, 94, 26, 12); paint("#63793f", x + 55, 91, 20, 6); } }
  paint("#8f7f7e", 0, 112, WIDTH, HEIGHT - 112); paint("#b3a294", 0, 112, WIDTH, 2);
  for (const { x, n } of repeat(dist, 24)) { paint("#7b6c6f", x, 120, 20, 1); paint("#7b6c6f", x + 12, 128 + (n % 2) * 4, 18, 1); paint("#a39389", x + 4, 137, 9, 1); }
}

function obstacle(kind: keyof typeof OBSTACLES, x: number, paint: Paint) {
  const { w, h, y } = OBSTACLES[kind], top = GROUND - y - h;
  if (kind !== "sign") paint("#5b4d55", x - 1, GROUND - 1, w + 3, 3);
  if (kind === "crate") { paint("#5a3a2b", x, top, w, h); paint("#b27a48", x + 1, top + 1, w - 2, h - 2); paint("#d69c61", x + 1, top + 1, w - 2, 2); paint("#7a4d32", x + 1, top + 7, w - 2, 1); paint("#7a4d32", x + 7, top + 3, 1, h - 4); }
  if (kind === "barrels") for (const bx of [x, x + 15]) { paint("#4a2e2a", bx, top, 15, h); paint("#96573a", bx + 1, top + 1, 13, h - 2); paint("#bd7a4c", bx + 3, top + 1, 3, h - 2); paint("#4f5670", bx, top + 4, 15, 2); paint("#4f5670", bx, top + 12, 15, 2); }
  if (kind === "post") { paint("#6e2f28", x, top + 2, w, h - 2); paint("#c4553d", x + 1, top + 3, w - 2, h - 5); paint("#e58264", x + 2, top + 3, 2, h - 5); paint("#6e2f28", x - 1, top, w + 2, 4); paint("#3a1f22", x + 3, top + 9, w - 6, 2); paint("#f3e2bd", x + 3, top + 14, w - 6, 4); }
  if (kind === "sign") { paint("#3f2f3a", x + 5, 0, 1, top + h - 26); paint("#3f2f3a", x + w - 6, 0, 1, top + h - 26); const t = GROUND - y - 26; paint("#4a2e2a", x, t, w, 26); paint("#c08a50", x + 1, t + 1, w - 2, 24); paint("#e2b172", x + 1, t + 1, w - 2, 2); paint("#4a2e2a", x + 8, t + 8, 14, 3); paint("#4a2e2a", x + 11, t + 11, 8, 3); paint("#4a2e2a", x + 13, t + 14, 4, 3); }
}

function draw(s: RunState, ctx: CanvasRenderingContext2D, paint: Paint, sheet: HTMLCanvasElement | null) {
  scenery(s.dist, paint);
  // 빨라질수록 바람 줄기가 길고 많아진다.
  const rush = (speedOf(s.dist) - 3.2) / 4.3;
  for (let i = 0; i < rush * 12; i++) paint(i % 3 ? "#d9b8a8" : "#fff0d0", WIDTH - ((s.dist * (2 + (i % 3) * 0.5) + i * 97) % (WIDTH + 60)), 14 + ((i * 37) % 88), 10 + rush * 26, 1);
  for (const o of s.obstacles) if (o.at - s.dist < WIDTH + 10) obstacle(o.kind, o.at - s.dist, paint);
  paint("#6b5c60", RUNNER_X - 3 + s.height * 0.05, GROUND - 1, 20 - s.height * 0.1, 3);
  if (!sheet) return;
  const frame = s.height > 0 ? 2 : 2 + (Math.floor(s.dist / 14) % 4), duck = s.ducking && s.height === 0;
  // 숙일 때는 다리를 접은 만큼 아래로 내려 그린다.
  const rows = duck ? 23 + PAD_TOP : FRAME_H - 2;
  ctx.drawImage(sheet, frame * FRAME_W, 2 * FRAME_H, FRAME_W, rows, RUNNER_X - 10 - PAD_X, Math.round(GROUND + 2 - rows - s.height), FRAME_W, rows);
}

export default function EndlessRunView({ seed, mode, avatar, finish }: GameViewProps) {
  const game = useRealtime({ core: endlessRunCore, seed: seed!, mode, tickMs: tick, onPause: RELEASE, finish });
  const sheet = useAvatarSheet(avatar);
  const { state, act } = game, stage = useRef<HTMLDivElement>(null);
  // 숙이기를 누른 채 뛰면, 내려온 뒤에도 누르고 있는 동안은 다시 숙인다.
  const held = useRef(false);
  const duck = (on: boolean) => { held.current = on; act(on ? "duckOn" : "duckOff"); };
  useChange(game.phase, (now) => { if (now === "paused") held.current = false; });
  useChange(state, (now, before) => {
    if (held.current && !now.height && !now.ducking && !now.hit) act("duckOn");
    const foot = pointIn(stage.current, (RUNNER_X + 4) / WIDTH, GROUND / HEIGHT), back = { to: Math.PI * 1.08, wide: 0.7 }, aloft = now.height > 0, was = before.height > 0, m = endlessRunCore.result(now).score, old = endlessRunCore.result(before).score;
    if (now.hit && !before.hit) {
      const body = pointIn(stage.current, (RUNNER_X + 12) / WIDTH, (GROUND - 14 - now.height) / HEIGHT);
      fx.shake(stage.current, 13, 480);
      fx.flash(stage.current, HUES.bad[0]);
      fx.blast(body, 0.9);
      fx.burst(body, { n: 20, colors: ["#b27a48", "#d69c61", "#7a4d32"], speed: 460, size: 4, life: 0.9 });
      fx.word(body, "쿵!", { size: 44, color: "#ffb79a", life: 1000 });
      return;
    }
    if (aloft && !was) { sfx("jump"); fx.puff(foot, 6); fx.burst(foot, { n: 6, colors: HUES.dust, speed: 200, ...back, life: 0.35 }); }
    if (!aloft && was) { sfx("land"); fx.puff(foot, 8); fx.ring(foot, HUES.dust[0], 30, { life: 0.25 }); }
    if (!aloft && Math.floor(now.dist / 26) > Math.floor(before.dist / 26)) fx.burst(foot, { n: now.ducking ? 4 : 2, colors: now.ducking ? HUES.gold : HUES.dust, shape: now.ducking ? "spark" : "dot", speed: 230, ...back, fall: 240, life: 0.4 });
    if (Math.floor(m / 100) > Math.floor(old / 100)) {
      const far = Math.floor(m / 100) * 100, big = far % 500 === 0;
      fx.word(pointIn(stage.current, 0.5, 0.35), `${far.toLocaleString("ko-KR")} m!`, { size: big ? 46 : 32, life: 1000 });
      fx.cheer(stage.current, big ? 2 : 1);
    }
  });
  useKeys((code, again) => {
    const input = KEYS[code];
    if (input === "duckOn") { if (!held.current) duck(true); } else if (input && !again) act(input);
    return !!input;
  }, !game.over, (code) => { if (KEYS[code] === "duckOn") duck(false); });
  return (
    <RealtimeFrame
      game={game}
      size="wide"
      status={<>달린 거리 <strong data-testid="score">{endlessRunCore.result(state).score.toLocaleString("ko-KR")}</strong> m</>}
      controls={<><PadButton wide label="숙이기" onPress={() => duck(true)} onRelease={() => duck(false)} /><PadButton wide label="뛰기" onPress={() => act("jump")} /></>}
    >
      <div ref={stage} onPointerDown={(e) => { if (e.button === 0) act("jump"); }}>
        <PixelCanvas width={WIDTH} height={HEIGHT} label="무한 달리기 화면" draw={(ctx, paint) => draw(state, ctx, paint, sheet)} />
      </div>
    </RealtimeFrame>
  );
}
