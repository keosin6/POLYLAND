import { useEffect, useRef, useState } from "react";
import { BOARD, flick, PULL_MAX, PULL_MIN, RADIUS, sideOf, type AlkkagiState, type Spot } from "@/modules/duel/alkkagi";
import { fx, HUES, pointIn } from "@/ui/fx";
import { sfx } from "@/ui/sound";
import styles from "./boards.module.css";
import type { BoardProps } from "./Grid";

const EDGE = 60, VIEW = BOARD + EDGE * 2;
/** 판에서 당긴 길이에 비해 돌이 받는 힘 */
const REACH = 2.6;

export function AlkkagiBoard({ state, side, active, onMove, onSettled }: BoardProps<AlkkagiState>) {
  const [stones, setStones] = useState(state.stones), [moving, setMoving] = useState(false);
  const [pull, setPull] = useState<{ stone: number; x: number; y: number } | null>(null);
  const before = useRef(state), svg = useRef<SVGSVGElement>(null);

  /** 장면 사이에 방향이 확 바뀐 돌은 부딪힌 것이고, 사라진 돌은 판 밖으로 떨어진 것이다. */
  const clash = (frames: readonly Spot[][], from: number, to: number) => {
    const at = ([x, y]: readonly [number, number]) => { const [a, b] = side === 1 ? [BOARD - x, BOARD - y] : [x, y]; return pointIn(svg.current, (a + EDGE) / VIEW, (b + EDGE) / VIEW); };
    for (let n = Math.max(2, from); n <= to; n++) frames[n]!.forEach((now, i) => {
      const old = frames[n - 1]![i], older = frames[n - 2]![i];
      if (!old) return;
      if (!now) { sfx("puff"); sfx("star", { wait: 0.05 }); fx.burst(at(old), { n: 24, colors: sideOf(i) ? ["#f3ead8", "#a8977c", "#ffffff"] : ["#2b2836", "#7c7892", "#4c465e"], speed: 420, size: 4, life: 0.9 }); fx.ring(at(old), HUES.gold[1], 90); fx.puff(at(old), 9); fx.shake(svg.current, 8, 300); fx.word(at(old), "탈락!", { size: 32, life: 1000 }); return; }
      if (older && old[0] === older[0] && old[1] === older[1] && (now[0] !== old[0] || now[1] !== old[1]) && n > 2) { sfx("stone", { pitch: 1.2 }); fx.burst(at(old), { n: 14, shape: "spark", colors: HUES.gold, speed: 420, life: 0.35 }); fx.ring(at(old), HUES.star[0], 40, { life: 0.25 }); fx.shake(svg.current, 4, 140); }
    });
  };
  const clashRef = useRef(clash), settledRef = useRef(onSettled);
  useEffect(() => { clashRef.current = clash; settledRef.current = onSettled; });

  // 새 수가 오면 서버와 같은 계산으로 튕기는 모습을 보여 준다.
  useEffect(() => {
    const old = before.current;
    before.current = state;
    const frames: Spot[][] = [];
    if (state.last && state.shots === old.shots + 1 && old.stones[state.last.stone] && !matchMedia("(prefers-reduced-motion: reduce)").matches) flick(old.stones, state.last, (s) => frames.push(s));
    if (frames.length) sfx("stone", { pitch: 0.85 });
    const start = performance.now();
    let seen = 0;
    let id = requestAnimationFrame(function draw(now) {
      // 화면 갱신 시각은 start보다 조금 앞설 수 있다.
      const n = Math.max(0, Math.floor((now - start) / (1000 / 60)));
      if (n >= frames.length) {
        if (frames.length > seen + 1) clashRef.current(frames, seen + 1, frames.length - 1);
        setStones(state.stones); setMoving(false); settledRef.current?.(state.shots); return; }
      setMoving(true);
      if (n > seen) { clashRef.current(frames, seen + 1, n); seen = n; }
      setStones(frames[n]!);
      id = requestAnimationFrame(draw);
    });
    return () => cancelAnimationFrame(id);
  }, [state]);

  // 나중에 두는 사람은 판을 돌려 자기 돌을 아래에서 본다.
  const turned = side === 1, view = ([x, y]: readonly [number, number]) => (turned ? [BOARD - x, BOARD - y] : [x, y]) as [number, number];
  const point = (e: React.PointerEvent) => { const r = svg.current!.getBoundingClientRect(); return view([((e.clientX - r.left) / r.width) * VIEW - EDGE, ((e.clientY - r.top) / r.height) * VIEW - EDGE]); };
  const ready = active && !moving;
  const aim = pull && ready && stones[pull.stone] ? (() => {
    const [x, y] = stones[pull.stone]!, dx = (x - pull.x) * REACH, dy = (y - pull.y) * REACH, len = Math.sqrt(dx * dx + dy * dy), cut = len > PULL_MAX ? PULL_MAX / len : 1;
    return { dx: Math.round(dx * cut), dy: Math.round(dy * cut), power: Math.min(len, PULL_MAX) / PULL_MAX, far: len >= PULL_MIN + 5 };
  })() : null;
  const release = () => { if (aim?.far) onMove({ stone: pull!.stone, dx: aim.dx, dy: aim.dy }); setPull(null); };
  return (
    <>
      <svg ref={svg} className={styles.felt} data-active={ready || undefined} viewBox={`${-EDGE} ${-EDGE} ${VIEW} ${VIEW}`} role="group" aria-label="알까기판"
        onPointerMove={(e) => { if (pull) { const [x, y] = point(e); setPull({ ...pull, x, y }); } }} onPointerUp={release} onPointerCancel={() => setPull(null)}>
        <rect x={-EDGE} y={-EDGE} width={VIEW} height={VIEW} fill="#2a1b2e" />
        <rect width={BOARD} height={BOARD + 16} fill="#6d4630" /><rect width={BOARD} height={BOARD} fill="#d9b67c" />
        <g stroke="#b98e55" strokeWidth="4">{Array.from({ length: 9 }, (_, i) => <path key={i} d={`M100 ${100 + i * 100}H900M${100 + i * 100} 100V900`} />)}</g>
        {aim && pull && (() => { const [x, y] = view(stones[pull.stone]!), s = turned ? -1 : 1, ax = x + aim.dx * 0.45 * s, ay = y + aim.dy * 0.45 * s; return <g stroke={aim.far ? "#c1483c" : "#8d7a6a"} strokeWidth="14" strokeLinecap="square"><path d={`M${x} ${y}L${ax} ${ay}`} strokeDasharray="22 20" /><circle cx={ax} cy={ay} r="16" fill="#c1483c" stroke="none" /></g>; })()}
        {stones.map((at, i) => {
          if (!at) return null;
          const [x, y] = view(at), mine = ready && sideOf(i) === state.turn;
          return (
            <g key={i} transform={`translate(${x} ${y})`} className={styles.disc} data-mine={mine || undefined} role={mine ? "button" : "img"} aria-label={`${sideOf(i) ? "백" : "흑"} ${(i % 6) + 1}번 돌`}
              onPointerDown={(e) => { if (!mine) return; svg.current!.setPointerCapture(e.pointerId); const [px, py] = point(e); setPull({ stone: i, x: px, y: py }); }}>
              <circle r={RADIUS + 14} fill="transparent" /><circle cy="8" r={RADIUS} fill="#5c3a28" opacity="0.55" />
              <circle r={RADIUS} fill={sideOf(i) ? "#f3ead8" : "#2b2836"} stroke={sideOf(i) ? "#a8977c" : "#120f1a"} strokeWidth="6" />
              <path d="M-18 -14h12v-8h12" fill="none" stroke={sideOf(i) ? "#ffffff" : "#7c7892"} strokeWidth="8" />
            </g>
          );
        })}
      </svg>
      <p className={styles.tip} aria-live="off">{aim ? `힘 ${Math.round(aim.power * 100)}%` : ready ? "내 돌을 누른 채 뒤로 당겼다가 놓으면 앞으로 튕겨 나가요." : "\u00a0"}</p>
    </>
  );
}
