"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { fx, HUES, pointIn } from "@/ui/fx";
import { sfx, stair } from "@/ui/sound";
import { PixelCanvas, type Paint } from "../play/PixelCanvas";
import { useKeys } from "../play/realtime";
import play from "../play/play.module.css";
import type { ReplayEvent } from "../sdk/types";
import type { GameViewProps } from "../views";
import { bubbleCore, centerOf, MAX_ROWS, MISSES_PER_ROW, ROW_H, SHOOTER, trace, WIDTH, type Aim, type BubbleState } from "./core";

/** 날아가는 빠르기(1초에 지나는 점)와 가장 짧은 시간. 화면을 자주 그리는 기기에서도 같다. */
const FLY = 180, FLY_MIN = 170;
const HEIGHT = SHOOTER.y + 14;
const LINE = MAX_ROWS * ROW_H + 2;
const COLORS = [["#c4553d", "#ef8d6c", "#7f3024"], ["#e3ad4f", "#fbdc94", "#a06d2c"], ["#7f9c55", "#b0ca82", "#506836"], ["#5a83b0", "#93b8da", "#395a80"], ["#8a63a3", "#b995cd", "#5d3f73"]] as const;

function bubble(paint: Paint, color: number, cx: number, cy: number) {
  const [main, light, dark] = COLORS[color - 1]!;
  const x = Math.round(cx) - 8, y = Math.round(cy) - 8;
  paint(dark, x + 4, y, 8, 16); paint(dark, x + 2, y + 2, 12, 12); paint(dark, x, y + 4, 16, 8);
  paint(main, x + 4, y + 1, 8, 14); paint(main, x + 2, y + 3, 12, 10); paint(main, x + 1, y + 5, 14, 6);
  paint(light, x + 4, y + 2, 4, 2); paint(light, x + 3, y + 4, 2, 2);
  // 색 대신 무늬로도 구분할 수 있게 한다.
  const mark = [[[7, 6, 2, 6], [5, 8, 6, 2]], [[6, 7, 4, 4]], [[5, 8, 6, 2]], [[7, 6, 2, 6]], [[5, 6, 2, 2], [9, 6, 2, 2], [7, 10, 2, 2]]][color - 1]!;
  for (const [mx, my, w, h] of mark) paint(dark, x + mx!, y + my!, w!, h!);
}

/** 방울이 붙은 뒤의 효과. 터진 방울은 맞은 곳에서 멀수록 늦게 터진다. */
function popped(stage: Element | null, before: BubbleState, after: BubbleState, end: { x: number; y: number }, color: number) {
  const at = (x: number, y: number) => pointIn(stage, x / WIDTH, y / HEIGHT), hit = at(end.x, end.y), gained = after.score - before.score;
  if (!gained) {
    sfx(after.misses < before.misses ? "thud" : "stone", { loud: 0.7 });
    fx.burst(hit, { n: 6, colors: COLORS[color - 1]!, speed: 130, life: 0.3 });
    if (after.misses < before.misses) { fx.shake(stage, 7, 260); fx.flash(stage, HUES.bad[1], [0, 0, 1, ROW_H / HEIGHT]); }
    return;
  }
  let count = 1;
  sfx("pop");
  fx.burst(hit, { n: 10, colors: COLORS[color - 1]!, speed: 260, size: 3 });
  // 판을 비워 새 줄이 나온 때는 있던 방울이 모두 터진 것이다.
  const cleared = gained >= 500;
  before.rows.forEach((row, r) => row.forEach((was, c) => {
    if (!was || (!cleared && after.rows[r]?.[c])) return;
    count++;
    const p = centerOf(r, c, before.shift), wait = Math.hypot(p.x - end.x, p.y - end.y) / 300, same = was === color;
    sfx("pop", { pitch: stair(count / 1.5), wait });
    fx.burst(at(p.x, p.y), { n: 9, colors: COLORS[was - 1]!, speed: same ? 260 : 120, size: 3.4, fall: same ? 420 : 1100, life: same ? 0.6 : 0.9, wait });
    fx.ring(at(p.x, p.y), COLORS[was - 1]![1], 30, { wait, life: 0.3 });
  }));
  fx.word(hit, `+${gained}`, { size: Math.min(48, 20 + count * 2), life: 900 });
  if (count >= 6) fx.shake(stage, Math.min(10, count * 0.8), 240);
  if (cleared) { fx.cheer(stage, 3); fx.word(at(WIDTH / 2, HEIGHT * 0.4), "모두 터뜨렸어요!", { size: 36, life: 1500 }); }
  else if (count >= 10) { fx.cheer(stage, count >= 16 ? 2 : 1); fx.word(at(WIDTH / 2, HEIGHT * 0.45), `${count}개 한꺼번에!`, { size: 34, life: 1100, wait: 0.2 }); }
}

/** 화면의 한 점을 겨누는 방향. 너무 낮은 각도는 쏠 수 있는 가장 낮은 각도로 바꾼다. */
function aimAt(x: number, y: number): Aim {
  const dx = x - SHOOTER.x, dy = Math.max(1, SHOOTER.y - y), scale = 1000 / Math.max(Math.abs(dx), dy);
  return { dx: Math.round(dx * scale), dy: Math.max(130, Math.round(dy * scale)) };
}

interface Flight { before: BubbleState; path: readonly { x: number; y: number }[]; color: number; after: BubbleState }

export default function BubbleShooterView({ seed, mode, finish }: GameViewProps) {
  const [state, setState] = useState(() => bubbleCore.init(seed!, mode));
  const [angle, setAngle] = useState<Aim>({ dx: 0, dy: 1000 });
  const [flight, setFlight] = useState<Flight | null>(null);
  const [step, setStep] = useState(0);
  const events = useRef<ReplayEvent[]>([]);
  const { over } = bubbleCore.result(state), stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!flight) return;
    const from = performance.now(), last = flight.path.length, ms = Math.max(FLY_MIN, (last / FLY) * 1000);
    let frame = requestAnimationFrame(function fly(now) {
      const at = Math.max(0, Math.floor(((now - from) / ms) * last));
      if (at < flight.path.length) {
        setStep(at);
        const p = flight.path[at]!;
        fx.burst(pointIn(stage.current, p.x / WIDTH, p.y / HEIGHT), { n: 2, colors: COLORS[flight.color - 1]!, speed: 60, size: 2.6, fall: 60, life: 0.35, spread: 5 });
        frame = requestAnimationFrame(fly);
        return;
      }
      popped(stage.current, flight.before, flight.after, flight.path.at(-1)!, flight.color);
      setState(flight.after);
      setFlight(null);
      if (bubbleCore.result(flight.after).over) finish({ events: events.current, endTick: 0 });
    });
    return () => cancelAnimationFrame(frame);
  }, [flight, finish]);

  const fire = useCallback((aim: Aim) => {
    if (flight || over) return;
    events.current.push({ tick: 0, input: aim });
    setStep(0);
    sfx("shoot");
    fx.puff(pointIn(stage.current, SHOOTER.x / WIDTH, SHOOTER.y / HEIGHT), 5);
    setFlight({ before: state, path: trace(state, aim).path, color: state.current, after: bubbleCore.apply(state, aim) });
  }, [flight, over, state]);

  const turn = (by: number) => setAngle((old) => {
    const radians = Math.max(-1.42, Math.min(1.42, Math.atan2(old.dx, old.dy) + by));
    return aimAt(SHOOTER.x + Math.sin(radians) * 100, SHOOTER.y - Math.cos(radians) * 100);
  });
  useKeys((code, repeat) => {
    if (code === "ArrowLeft" || code === "KeyA") turn(-0.035);
    else if (code === "ArrowRight" || code === "KeyD") turn(0.035);
    else if (code === "Space" || code === "ArrowUp") { if (!repeat) fire(angle); }
    else return false;
    return true;
  }, !over);

  const pointed = (e: PointerEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    return aimAt(((e.clientX - box.left) / box.width) * WIDTH, ((e.clientY - box.top) / box.height) * HEIGHT);
  };

  const draw = (ctx: CanvasRenderingContext2D, paint: Paint) => {
    ["#2b2a4c", "#322d50", "#3b3153", "#463756"].forEach((c, i) => paint(c, 0, (i * HEIGHT) / 4, WIDTH, HEIGHT / 4 + 1));
    for (let i = 0; i < 26; i++) paint("#5d5680", (i * 53) % WIDTH, (i * 31) % (LINE - 6), 1, 1);
    for (let x = 0; x < WIDTH; x += 6) paint("#b0697a", x, LINE, 3, 1);
    if (!flight && !over) trace(state, angle).path.slice(5, 60).forEach((p, i) => { if (i % 4 === 0) paint("#f6ead2", p.x - 1, p.y - 1, 2, 2); });
    state.rows.forEach((row, r) => row.forEach((color, c) => { if (color) { const p = centerOf(r, c, state.shift); bubble(paint, color, p.x, p.y); } }));
    paint("#5a3a2b", SHOOTER.x - 14, SHOOTER.y + 8, 28, 6); paint("#8a5d3d", SHOOTER.x - 12, SHOOTER.y + 8, 24, 2);
    if (flight) { const p = flight.path[step]!; bubble(paint, flight.color, p.x, p.y); bubble(paint, state.next, SHOOTER.x, SHOOTER.y); }
    else { bubble(paint, state.current, SHOOTER.x, SHOOTER.y); bubble(paint, state.next, SHOOTER.x + 30, SHOOTER.y + 5); }
    for (let i = 0; i < MISSES_PER_ROW - state.misses; i++) paint("#aeb4d0", 6 + i * 6, SHOOTER.y + 4, 4, 4);
  };

  return (
    <div className={play.game} data-size="tall">
      <div className={play.bar}>
        <p>점수 <strong data-testid="score">{state.score.toLocaleString("ko-KR")}</strong> <span>{MISSES_PER_ROW - state.misses}번 더 놓치면 한 줄 내려와요</span></p>
      </div>
      <div
        ref={stage}
        className={play.stage}
        onPointerMove={(e) => setAngle(pointed(e))}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setAngle(pointed(e)); }}
        onPointerUp={(e) => { if (e.button === 0 && e.currentTarget.hasPointerCapture(e.pointerId)) fire(pointed(e)); }}
      >
        <PixelCanvas width={WIDTH} height={HEIGHT} label={`버블 슈터 판. 방울이 ${state.rows.length}줄 남음`} draw={draw} />
      </div>
    </div>
  );
}
