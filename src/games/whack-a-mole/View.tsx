"use client";

import { useRef, useState } from "react";
import { fx, HUES, pointIn } from "@/ui/fx";
import { sfx, stair } from "@/ui/sound";
import { PixelIcon } from "@/ui/PixelIcon";
import { RealtimeFrame, useKeys, useRealtime } from "../play/realtime";
import type { GameViewProps } from "../views";
import { HOLES, POINTS, TICK_MS, TOTAL_TICKS, whackCore } from "./core";
import styles from "./view.module.css";

const tick = () => TICK_MS;
const NAMES = { mole: "두더지", gold: "금빛 두더지", cat: "고양이" } as const;

export default function WhackView({ seed, mode, finish }: GameViewProps) {
  const game = useRealtime({ core: whackCore, seed: seed!, mode, tickMs: tick, finish });
  const [pops, setPops] = useState<Record<number, { id: number; points: number }>>({});
  const { state, act } = game, field = useRef<HTMLDivElement>(null), streak = useRef(0);
  const hit = (hole: number) => {
    const kind = state.up.find((c) => c.hole === hole)?.kind ?? "miss";
    if (!act({ hole })) return;
    const cell = field.current?.children[hole], at = pointIn(cell, 0.5, 0.45);
    if (kind === "mole" || kind === "gold") {
      const row = ++streak.current;
      sfx("thud", { pitch: 1.3 });
      sfx("star", { pitch: stair((row - 1) % 10), loud: 0.7, wait: 0.03 });
      fx.burst(at, { n: 12, shape: "star", colors: HUES.star, speed: 300, size: 4 });
      fx.burst(at, { n: 10, colors: HUES.dust, speed: 260, to: -Math.PI / 2, wide: 2.4 });
      fx.ring(at, HUES.gold[1], 62);
      fx.shake(cell, 5, 160);
      if (kind === "gold") { fx.coins(at, 16); fx.shake(field.current, 5, 200); }
      if (row % 5 === 0) { fx.word(pointIn(field.current, 0.5, 0.5), `${row}번 연속!`, { size: Math.min(48, 26 + row), life: 900 }); fx.cheer(field.current, row % 20 === 0 ? 2 : 1); }
    } else {
      streak.current = 0;
      if (kind === "cat") { sfx("meow"); fx.flash(cell, HUES.bad[1]); fx.burst(at, { n: 14, colors: HUES.bad, speed: 280 }); fx.shake(field.current, 8, 280); fx.word(at, "야옹!", { size: 28, color: "#ffb79a", life: 800 }); }
      else { sfx("puff"); fx.puff(pointIn(cell, 0.5, 0.75), 6); }
    }
    setPops((old) => ({ ...old, [hole]: { id: (old[hole]?.id ?? 0) + 1, points: POINTS[kind] } }));
  };
  useKeys((code, repeat) => {
    const n = Number(/^(?:Digit|Numpad)([1-9])$/.exec(code)?.[1]);
    if (!n) return false;
    if (!repeat) hit(n - 1);
    return true;
  }, !game.over);
  return (
    <RealtimeFrame game={game} status={<>점수 <strong data-testid="score">{state.score}</strong> <span>{Math.ceil(((TOTAL_TICKS - state.ticks) * TICK_MS) / 1000)}초 남음</span></>}>
      <div ref={field} className={styles.field}>
        {Array.from({ length: HOLES }, (_, i) => {
          const kind = state.up.find((c) => c.hole === i)?.kind, pop = pops[i];
          return (
            <button key={i} type="button" data-kind={kind} aria-label={`${i + 1}번 구멍${kind ? `, ${NAMES[kind]}` : ""}`} onPointerDown={(e) => { e.preventDefault(); if (e.button === 0) hit(i); }}>
              <span className={styles.hole} />
              {kind && <span className={styles.critter}><PixelIcon name={kind === "cat" ? "cat" : "whack-a-mole"} size={72} /></span>}
              {pop && <b key={pop.id} data-bad={pop.points < 0 || undefined}>{pop.points > 0 ? `+${pop.points}` : `−${-pop.points}`}</b>}
            </button>
          );
        })}
      </div>
    </RealtimeFrame>
  );
}
