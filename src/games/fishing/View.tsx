"use client";

import { useRef } from "react";
import { FRAME_H, FRAME_W, GROUND_Y, PAD_X } from "@/modules/avatar/sprite";
import { fx, HUES, pointIn } from "@/ui/fx";
import { sfx } from "@/ui/sound";
import { useChange } from "@/ui/useChange";
import { PixelCanvas, useAvatarSheet, type Paint } from "../play/PixelCanvas";
import { RealtimeFrame, useKeys, useRealtime } from "../play/realtime";
import type { GameViewProps } from "../views";
import { BAND, CASTS, FISH, fishingCore, TICK_MS, type FishingState } from "./core";
import styles from "./view.module.css";

const W = 260, H = 160, WATER = 92, BOB = { x: 142, y: 112 };
const RELEASE = ["up"] as const;
const tick = () => TICK_MS;

function draw(s: FishingState, ctx: CanvasRenderingContext2D, paint: Paint, sheet: HTMLCanvasElement | null) {
  ["#434a7c", "#605284", "#8b6086", "#b97a7d", "#dd9f7a"].forEach((c, i) => paint(c, 0, i * 16, W, 17));
  paint("#e6ab7e", 0, 80, W, WATER - 80);
  paint("#ffe0a0", 176, 56, 20, 24); paint("#ffe0a0", 173, 60, 26, 20);
  for (const [x, w, h] of [[0, 60, 22], [46, 70, 14], [120, 66, 18], [190, 80, 26]] as const) { paint("#5d4b72", x, WATER - h, w, h); paint("#6d567c", x + 8, WATER - h - 3, w - 20, 3); }
  ["#54618f", "#485686", "#3d4a79", "#33406c"].forEach((c, i) => paint(c, 0, WATER + i * 17, W, 18));
  for (let i = 0; i < 24; i++) paint(i % 4 ? "#6b79a6" : "#f0c293", (i * 47 + Math.floor(s.ticks / 12) * (i % 2 ? 1 : -1) + W * 40) % W, WATER + 3 + ((i * 19) % 62), 6 + (i % 5) * 2, 1);
  // 나무 선착장
  paint("#4a2f33", 0, 116, 74, 4); paint("#9b6c4a", 0, 108, 78, 8); paint("#c08c5e", 0, 108, 78, 2);
  for (let x = 10; x < 78; x += 13) paint("#6c4637", x, 110, 1, 6);
  for (const x of [14, 62]) { paint("#6c4637", x, 116, 5, 26); paint("#4a2f33", x, 128, 5, 14); }
  if (sheet) ctx.drawImage(sheet, (Math.floor(s.ticks / 12) % 2) * FRAME_W, 2 * FRAME_H, FRAME_W, FRAME_H, 38 - PAD_X, 110 - GROUND_Y, FRAME_W, FRAME_H);
  const bent = s.phase === "reel" ? 7 : 0;
  for (let i = 0; i < 30; i++) paint("#5a3a2b", 62 + i, 96 - i * 1.1 + (i * i * bent) / 900, 2, 2);
  const tip = { x: 92, y: 63 + bent };
  if (s.phase !== "idle") {
    const dip = s.phase === "bite" ? 4 + (s.ticks % 4 > 1 ? 2 : 0) : Math.floor(s.ticks / 14) % 2, bx = BOB.x + (s.phase === "reel" ? Math.round((50 - s.fishAt) / 6) : 0);
    for (let i = 0; i <= 40; i++) { const t = i / 40; paint("#e9e2d8", tip.x + (bx - tip.x) * t, tip.y + (BOB.y + dip - tip.y) * t + (s.phase === "reel" ? 0 : Math.sin(t * Math.PI) * 9), 1, 1); }
    paint("#7986b3", bx - 7, BOB.y + 5, 16, 1); paint("#c4553d", bx - 1, BOB.y - 2 + dip, 5, 4); paint("#f6ead2", bx - 1, BOB.y + 2 + dip, 5, Math.max(0, 4 - dip));
    if (s.phase === "bite") { paint("#2b1a22", bx - 2, BOB.y - 26, 7, 18); paint("#ffd98b", bx - 1, BOB.y - 25, 5, 10); paint("#ffd98b", bx - 1, BOB.y - 13, 5, 4); }
  }
  if (s.phase !== "reel") return;
  // 줄 당기기: 왼쪽 막대는 물고기와 줄의 위치, 오른쪽 막대는 끌어온 정도
  const top = 14, height = 126, y = (v: number) => top + height - (v / 100) * height;
  paint("#1b2038", 214, top - 3, 36, height + 6); paint("#2d3763", 217, top, 18, height);
  paint(s.fishAt >= s.band && s.fishAt <= s.band + BAND ? "#9ab46c" : "#c98a5a", 217, y(s.band + BAND), 18, (BAND / 100) * height);
  const fy = y(s.fishAt); paint("#f6ead2", 220, fy - 3, 9, 6); paint("#f6ead2", 229, fy - 4, 3, 8); paint("#2b1a22", 221, fy - 2, 2, 2);
  paint("#0f1323", 239, top, 8, height); paint("#f0b95f", 239, y(s.progress), 8, (s.progress / 100) * height);
}

const CALM_TICKS = 8;

export default function FishingView({ seed, mode, avatar, finish }: GameViewProps) {
  const game = useRealtime({ core: fishingCore, seed: seed!, mode, tickMs: tick, onPause: RELEASE, finish });
  const sheet = useAvatarSheet(avatar);
  const { state, act } = game, stage = useRef<HTMLDivElement>(null);
  // 끌어올리던 손이 한 번 더 눌러 새로 던지거나, 던지자마자 헛채는 일을 막는다.
  const changed = useRef(-CALM_TICKS);
  const press = () => { if ((state.phase === "idle" || state.phase === "wait") && state.ticks - changed.current < CALM_TICKS) return; act("down"); };
  useChange(state, (now, before) => {
    if (now.phase !== before.phase) changed.current = now.ticks;
    const bob = pointIn(stage.current, BOB.x / W, (BOB.y + 4) / H), up = { to: -Math.PI / 2, wide: 1.3, colors: HUES.water, shape: "drop" } as const;
    const pull = now.phase === "reel" ? pointIn(stage.current, (BOB.x + (50 - now.fishAt) / 6) / W, (BOB.y + 4) / H) : bob;
    if (now.phase === "wait" && before.phase === "idle") { sfx("splash", { loud: 0.7, pitch: 1.2 }); fx.burst(bob, { n: 12, ...up, speed: 260, life: 0.5, wait: 0.05 }); fx.ring(bob, HUES.water[1], 44, { wait: 0.05 }); }
    if (now.phase === "bite" && before.phase !== "bite") { sfx("bite"); fx.burst(bob, { n: 16, ...up, speed: 340 }); fx.ring(bob, HUES.gold[1], 70); fx.word(pointIn(stage.current, BOB.x / W, 0.42), "물었다!", { size: 34, life: 800 }); fx.shake(stage.current, 3, 160); }
    if (now.phase === "reel") {
      const inside = now.fishAt >= now.band && now.fishAt <= now.band + BAND;
      if (now.ticks % 3 === 0 && now.ticks !== before.ticks) sfx("reel", { pitch: 0.8 + now.progress / 125 });
      if (now.ticks % 3 === 0 && now.ticks !== before.ticks) fx.burst(pull, { n: inside ? 4 : 2, ...up, speed: inside ? 280 : 150, life: 0.4 });
      if (inside && now.ticks % 5 === 0 && now.ticks !== before.ticks) fx.burst(pointIn(stage.current, 243 / W, 0.9 - (now.progress / 100) * 0.79), { n: 2, shape: "star", colors: HUES.gold, speed: 90, size: 2.4, fall: 0, life: 0.35 });
    }
    if (now.catches.length === before.catches.length) return;
    const got = now.catches.at(-1);
    if (!got) { sfx("lose"); fx.puff(bob, 6); fx.word(bob, "놓쳤어요", { size: 24, color: "#c4c2da", life: 900 }); return; }
    const rare = got.fish >= 4 ? 3 : got.fish >= 2 ? 2 : 1;
    sfx("splash");
    fx.burst(bob, { n: 16 + rare * 12, ...up, speed: 420 + rare * 90, size: 3, life: 0.9 });
    fx.ring(bob, HUES.water[0], 60 + rare * 26);
    fx.cheer(stage.current, rare);
    if (rare > 1) fx.shake(stage.current, 3 + rare * 2);
    fx.word(pointIn(stage.current, 0.5, 0.36), `${FISH[got.fish]!.name} ${got.size}cm!`, { size: 26 + rare * 7, color: rare === 3 ? "#cfe8ff" : undefined, life: 1500 });
  });
  useKeys((code, repeat) => {
    if (code !== "Space") return false;
    if (!repeat) press();
    return true;
  }, !game.over, (code) => { if (code === "Space") act("up"); });
  const last = state.catches.at(-1);
  const hint = {
    idle: state.catches.length ? (last ? `${FISH[last.fish]!.name} ${last.size}cm를 낚았어요. 눌러서 다시 던져요` : "놓쳤어요. 눌러서 다시 던져요") : "눌러서 낚싯줄을 던져요",
    wait: "찌가 잠길 때까지 기다려요",
    bite: "지금 눌러요!",
    reel: "누르고 떼면서 칸을 물고기에 맞춰요. 맞으면 초록이에요",
  }[state.phase];
  return (
    <RealtimeFrame game={game} size="wide" status={<>합계 <strong data-testid="score">{fishingCore.result(state).score}</strong> cm <span>{Math.min(CASTS, state.catches.length + 1)} / {CASTS}번째</span></>}>
      <div ref={stage} data-fishing={state.phase} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); press(); }} onPointerUp={() => act("up")} onPointerCancel={() => act("up")} onContextMenu={(e) => e.preventDefault()}>
        <PixelCanvas width={W} height={H} label="낚시터 화면" draw={(ctx, paint) => draw(state, ctx, paint, sheet)} />
      </div>
      <p className={styles.hint} role="status">{game.over ? "다섯 번을 모두 던졌어요" : hint}</p>
      <ol className={styles.catches} aria-label="잡은 물고기">
        {Array.from({ length: CASTS }, (_, i) => { const c = state.catches[i]; return <li key={i} data-got={!!c}>{c ? `${FISH[c.fish]!.name} ${c.size}cm` : c === null ? "놓침" : `${i + 1}번째`}</li>; })}
      </ol>
    </RealtimeFrame>
  );
}
