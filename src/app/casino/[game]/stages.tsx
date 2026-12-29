"use client";

import { useEffect, useRef, useState } from "react";
import { CUPS, isRed, RACERS, ROWS, SYMBOLS, WHEEL } from "@/modules/casino/quick";
import type { QuickView } from "@/modules/casino/solo";
import { fx, HUES, pointIn } from "@/ui/fx";
import { sfx } from "@/ui/sound";
import { Pixels } from "@/ui/Pixels";
import { useChange } from "@/ui/useChange";
import { RACER_ART, SYMBOL_ART } from "./art";
import own from "./games.module.css";

export interface StageProps { view: QuickView | null; run: number; ms: number; moving: boolean }

/** 판이 시작된 뒤 흐른 정도(0~1). 끝났으면 1이다. */
function useProgress(run: number, ms: number, moving: boolean) {
  const [state, setState] = useState({ run: 0, t: 1 });
  useEffect(() => {
    if (!moving) return;
    let raf = 0, from = 0;
    const frame = (now: number) => { from ||= now; const t = Math.min(1, (now - from) / ms); setState({ run, t }); if (t < 1) raf = requestAnimationFrame(frame); };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [run, ms, moving]);
  return !moving ? 1 : state.run === run ? state.t : 0;
}
/** 움직이는 동안 n번째 장면으로 넘어갈 때마다 부른다. */
const useBeat = (n: number, moving: boolean, run: (n: number) => void) => useChange(n, (now, before) => { if (moving && now > before) run(now); });
const ease = (t: number) => 1 - (1 - t) ** 3;

export function SlotsStage({ view, run, ms, moving }: StageProps) {
  const t = useProgress(run, ms, moving), reels = view?.detail ?? [0, 0, 0], won = view && !moving && view.multiplier > 0, box = useRef<HTMLDivElement>(null);
  useBeat(Math.floor(t * ms / 70), moving && t < 0.94, () => sfx("tick"));
  useBeat(reels.filter((_, i) => t >= 0.4 + i * 0.27).length, moving && t < 1, (n) => {
    const reel = box.current?.children[n - 1], pair = n > 1 && reels.slice(0, n).every((r) => r === reels[0]);
    sfx("stop", { pitch: 1 + n * 0.12 });
    if (pair) sfx("star", { pitch: 1 + n * 0.15, wait: 0.08 });
    fx.shake(reel, 4, 140);
    fx.burst(pointIn(reel, 0.5, 1), { n: 8, shape: "spark", colors: HUES.gold, speed: 260, to: -Math.PI / 2, wide: 2.8, life: 0.35 });
    // 앞의 그림이 모두 같으면 마지막 하나를 기다리는 마음을 돋운다.
    if (pair) for (let i = 0; i < n; i++) { fx.glow(box.current?.children[i], HUES.gold[2], 90, { life: 0.8 }); fx.ring(box.current?.children[i], HUES.gold[1], 70); }
  });
  return (
    <div className={own.slots}>
      <h2>{won ? `${view.multiplier}배` : "행운의 순찰"}</h2>
      <div ref={box} className={own.reels} role="img" aria-label={moving ? "돌아가는 중" : reels.map((s) => SYMBOLS[s]!.title).join(", ")}>
        {reels.map((symbol, i) => {
          const stop = 0.4 + i * 0.27, spinning = t < stop, at = spinning ? Math.floor(t * 46 + i * 2) % SYMBOLS.length : symbol;
          return <span key={i} data-spinning={spinning || undefined} data-won={(won && reels.filter((s) => s === symbol).length > 1) || undefined}><Pixels rows={SYMBOL_ART[at]!} size={112} /></span>;
        })}
      </div>
      <ul>{SYMBOLS.map((s, i) => <li key={s.id}><Pixels rows={SYMBOL_ART[i]!} size={28} />셋 {s.triple}배</li>)}</ul>
    </div>
  );
}

const SIZE = 150, STEP = (Math.PI * 2) / WHEEL.length;
export function RouletteStage({ view, run, ms, moving }: StageProps) {
  const ref = useRef<HTMLCanvasElement>(null), t = useProgress(run, ms, moving), n = view?.detail[0];
  const index = n === undefined ? 0 : WHEEL.indexOf(n as (typeof WHEEL)[number]);
  useBeat(Math.floor(ease(t) * 44), moving, () => sfx("tick", { pitch: 1.2 - t * 0.4, loud: 1.3 }));
  useBeat(Math.floor(t * 22), moving, (k) => { if (k < 20) fx.burst(ref.current && pointIn(ref.current, 0.5 + Math.cos(k * 2.4) * 0.45, 0.5 + Math.sin(k * 2.4) * 0.45), { n: 2, shape: "star", colors: HUES.gold, speed: 50, size: 2, fall: 0, life: 0.3 }); });
  useChange(moving, (now) => { if (now || n === undefined) return; sfx("stone"); const a = 1.6 + index * STEP, at = pointIn(ref.current, 0.5 + (Math.cos(a) * 52) / SIZE, 0.5 + (Math.sin(a) * 52) / SIZE); fx.ring(at, HUES.gold[0], 44); fx.burst(at, { n: 14, shape: "star", colors: HUES.star, speed: 240, size: 3 }); });
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    const c = SIZE / 2, turn = ease(t) * 1.6;
    ctx.clearRect(0, 0, SIZE, SIZE);
    const disc = (r: number, fill: string) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(c, c, r, 0, 7); ctx.fill(); };
    disc(74, "#4a2f2c"); disc(71, "#8a5a3c"); disc(66, "#3a2430");
    WHEEL.forEach((number, i) => {
      const a = turn + i * STEP - STEP / 2;
      ctx.fillStyle = number === 0 ? "#5f8a4f" : isRed(number) ? "#b3453c" : "#2c2638";
      ctx.beginPath(); ctx.moveTo(c, c); ctx.arc(c, c, 63, a, a + STEP); ctx.fill();
    });
    ctx.strokeStyle = "#d9b06a"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(c, c, 63, 0, 7); ctx.stroke();
    disc(42, "#5b3a34"); disc(39, "#7b4f3a"); disc(12, "#d9b06a"); disc(8, "#f3dca0");
    for (let k = 0; k < 4; k++) { const a = turn + (k * Math.PI) / 2; ctx.fillStyle = "#d9b06a"; ctx.fillRect(Math.round(c + Math.cos(a) * 24) - 2, Math.round(c + Math.sin(a) * 24) - 2, 5, 5); }
    if (n === undefined) return;
    // 구슬은 바퀴와 반대로 돌다가 마지막에 안쪽 칸으로 떨어진다.
    const a = turn + index * STEP - (1 - ease(t)) * 26, r = 68 - Math.max(0, (t - 0.6) / 0.4) * 16;
    ctx.fillStyle = "#231a2a"; ctx.fillRect(Math.round(c + Math.cos(a) * r) - 3, Math.round(c + Math.sin(a) * r) - 3, 7, 7);
    ctx.fillStyle = "#fff6e2"; ctx.fillRect(Math.round(c + Math.cos(a) * r) - 2, Math.round(c + Math.sin(a) * r) - 2, 5, 5);
  }, [t, index, n]);
  return (
    <div className={own.roulette}>
      <canvas ref={ref} width={SIZE} height={SIZE} aria-hidden="true" />
      <p data-color={n === undefined || moving ? undefined : n === 0 ? "green" : isRed(n) ? "red" : "black"} role="img" aria-label={n === undefined ? "아직 굴리지 않았어요" : moving ? "구르는 중" : `${n}`}>{n === undefined || moving ? "?" : n}</p>
    </div>
  );
}

const PIPS = [[4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
export function DiceStage({ view, run, ms, moving }: StageProps) {
  const t = useProgress(run, ms, moving), dice = view?.detail ?? [1, 6], box = useRef<HTMLDivElement>(null);
  useBeat(dice.filter((_, i) => t >= 0.75 + i * 0.2).length, moving && t < 1, (n) => { const die = box.current?.children[n - 1]; sfx("dice", { pitch: 1.1 - n * 0.1 }); fx.puff(pointIn(die, 0.5, 1), 9); fx.ring(pointIn(die, 0.5, 1), HUES.dust[0], 50, { life: 0.3 }); fx.shake(box.current, 5, 160); });
  return (
    <div className={own.dice}>
      <div ref={box} role="img" aria-label={moving ? "구르는 중" : `${dice[0]}과 ${dice[1]}`}>
        {dice.map((face, i) => {
          const rolling = t < 0.75 + i * 0.2, shown = rolling ? (Math.floor(t * 17 + i * 3) * 5) % 6 : face - 1, hop = rolling ? Math.abs(Math.sin(t * 13 + i)) * 46 * (1 - t) : 0;
          return <span key={i} style={{ transform: `translateY(${-Math.round(hop / 3) * 3}px)` }}>{Array.from({ length: 9 }, (_, k) => <i key={k} data-on={PIPS[shown]!.includes(k) || undefined} />)}</span>;
        })}
      </div>
      <p>{view && !moving ? `합 ${dice[0]! + dice[1]!}, ${(dice[0]! + dice[1]!) % 2 ? "홀" : "짝"}` : "합 ?"}</p>
    </div>
  );
}

export function RaceStage({ view, run, ms, moving }: StageProps) {
  const t = useProgress(run, ms, moving), track = useRef<HTMLOListElement>(null);
  const racer = (i: number) => track.current?.children[i]?.querySelector("div > span");
  useBeat(Math.floor(t * 40), moving && t < 0.95, (n) => sfx("hoof", { pitch: n % 2 ? 1.1 : 0.9 }));
  useBeat(Math.floor(t * 34), moving, (n) => RACERS.forEach((_, i) => { if (t < 0.8 && (n + i) % 2) fx.burst(pointIn(racer(i), 0.1, 0.95), { n: 2, colors: HUES.dust, speed: 150, to: Math.PI * 1.1, wide: 0.7, fall: 160, life: 0.4 }); }));
  useBeat(Number(t >= 0.8), moving, () => { const first = racer(view!.detail[0]!); sfx("cheer1"); fx.burst(first, { n: 30, shape: "paper", colors: HUES.party, speed: 480, size: 3.4, life: 1.3 }); fx.word(pointIn(first, 0, 0.5), "1등!", { size: 30, life: 1100 }); });
  return (
    <ol ref={track} className={own.race} aria-label="경주로">
      {RACERS.map((r, i) => {
        const place = view ? view.detail.indexOf(i) : 0;
        // 빨리 들어올수록 짧은 시간에 끝까지 간다. 중간에는 앞서거니 뒤서거니 한다.
        const finish = 0.8 + place * 0.045, p = Math.min(1, t / finish), wobble = Math.sin(p * Math.PI) * Math.sin(p * 9 + i * 2.3) * 0.09, x = view ? Math.max(0, p * (1 - place * 0.07) + wobble) : 0;
        return (
          <li key={r.id} data-mine={view?.pick === r.id || undefined}>
            <b>{r.title}</b>
            <div><span style={{ left: `${x * 100}%`, transform: `translate(${-x * 100}%, ${moving && p < 1 && Math.floor(t * 40 + i) % 2 ? -4 : 0}px)` }}><Pixels rows={RACER_ART[i]!} size={56} /></span></div>
            <em>{view && !moving ? `${place + 1}등` : `${r.pays}배`}</em>
          </li>
        );
      })}
    </ol>
  );
}

const GAP = 20, TOP = 26, DROP = 20, W = (ROWS + 2) * GAP;
export function PlinkoStage({ view, run, ms, moving }: StageProps) {
  const t = useProgress(run, ms, moving), path = view?.detail ?? [], at = t * (ROWS + 0.6), row = Math.min(ROWS, Math.floor(at)), part = Math.min(1, at - row);
  const xAt = (n: number) => W / 2 + path.slice(0, n).reduce((s, d) => s + (d ? GAP / 2 : -GAP / 2), 0);
  const x = xAt(row) + (row < ROWS ? (xAt(row + 1) - xAt(row)) * part : 0), y = row < ROWS ? TOP - 8 + (row + part) * DROP - Math.sin(part * Math.PI) * 6 : TOP + ROWS * DROP + 2 + part * 8;
  const cup = path.reduce((a, b) => a + b, 0), board = useRef<SVGSVGElement>(null), high = TOP + ROWS * DROP + 34;
  useBeat(row, moving, (r) => { if (r < ROWS) sfx("flip", { pitch: 1.4 - r * 0.05 }); if (r < ROWS) fx.burst(pointIn(board.current, xAt(r) / W, (TOP + r * DROP) / high), { n: 6, shape: "spark", colors: HUES.gold, speed: 210, life: 0.3 }); });
  useBeat(Number(t >= ROWS / (ROWS + 0.6)), moving, () => { sfx("stop"); const at = pointIn(board.current, (W / 2 + (cup - ROWS / 2) * GAP) / W, (TOP + ROWS * DROP + 15) / high); fx.ring(at, HUES.gold[1], 50); fx.burst(at, { n: 12, shape: "star", colors: HUES.star, speed: 240, size: 3, to: -Math.PI / 2, wide: 2.4 }); });
  return (
    <svg ref={board} className={own.plinko} viewBox={`0 0 ${W} ${TOP + ROWS * DROP + 34}`} role="img" aria-label={view && !moving ? `${CUPS[cup]}배 칸` : "구슬 떨구는 판"} shapeRendering="crispEdges">
      {Array.from({ length: ROWS }, (_, r) => Array.from({ length: r + 1 }, (_, k) => <rect key={`${r}-${k}`} x={W / 2 + (k - r / 2) * GAP - 2} y={TOP + r * DROP + 1} width="4" height="4" fill="#d9b98c" />))}
      {CUPS.map((m, i) => {
        const cx = W / 2 + (i - ROWS / 2) * GAP, hit = view && !moving && i === cup;
        return <g key={i}><rect x={cx - 9} y={TOP + ROWS * DROP + (hit ? 9 : 6)} width="18" height="18" fill={hit ? "#ffe3a0" : m >= 5 ? "#c4594f" : m >= 1.2 ? "#a8693f" : "#4a4468"} /><text x={cx} y={TOP + ROWS * DROP + (hit ? 21 : 18)} textAnchor="middle" fill={hit ? "#2a1b22" : "#fff6e2"}>{m}</text></g>;
      })}
      {view && <><rect x={Math.round(x) - 5} y={Math.round(y) - 5} width="10" height="10" fill="#231a2a" /><rect x={Math.round(x) - 4} y={Math.round(y) - 4} width="8" height="8" fill="#f0b95f" /><rect x={Math.round(x) - 3} y={Math.round(y) - 3} width="3" height="3" fill="#fff0c4" /></>}
    </svg>
  );
}
