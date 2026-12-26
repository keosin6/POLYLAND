import { useEffect, useRef, useState } from "react";
import { BOARD, flick, PULL_MAX, PULL_MIN, RADIUS, sideOf, type AlkkagiState, type Spot } from "@/modules/duel/alkkagi";
import styles from "./boards.module.css";
import type { BoardProps } from "./Grid";

const EDGE = 60, VIEW = BOARD + EDGE * 2;
/** 판에서 당긴 길이에 비해 돌이 받는 힘 */
const REACH = 2.6;

export function AlkkagiBoard({ state, side, active, onMove }: BoardProps<AlkkagiState>) {
  const [stones, setStones] = useState(state.stones), [moving, setMoving] = useState(false);
  const [pull, setPull] = useState<{ stone: number; x: number; y: number } | null>(null);
  const before = useRef(state), svg = useRef<SVGSVGElement>(null);

  // 새 수가 오면 서버와 같은 계산으로 튕기는 모습을 보여 준다.
  useEffect(() => {
    const old = before.current;
    before.current = state;
    const frames: Spot[][] = [];
    if (state.last && state.shots === old.shots + 1 && old.stones[state.last.stone] && !matchMedia("(prefers-reduced-motion: reduce)").matches) flick(old.stones, state.last, (s) => frames.push(s));
    const start = performance.now();
    let id = requestAnimationFrame(function draw(now) {
      const n = Math.floor((now - start) / (1000 / 60));
      if (n >= frames.length) { setStones(state.stones); setMoving(false); return; }
      setMoving(true);
      setStones(frames[Math.max(0, n)]!);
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
