"use client";

import { useState } from "react";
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
  const { state, act } = game;
  const hit = (hole: number) => {
    const kind = state.up.find((c) => c.hole === hole)?.kind ?? "miss";
    if (act({ hole })) setPops((old) => ({ ...old, [hole]: { id: (old[hole]?.id ?? 0) + 1, points: POINTS[kind] } }));
  };
  useKeys((code, repeat) => {
    const n = Number(/^(?:Digit|Numpad)([1-9])$/.exec(code)?.[1]);
    if (!n) return false;
    if (!repeat) hit(n - 1);
    return true;
  }, !game.over);
  return (
    <RealtimeFrame game={game} status={<>점수 <strong data-testid="score">{state.score}</strong> <span>{Math.ceil(((TOTAL_TICKS - state.ticks) * TICK_MS) / 1000)}초 남음</span></>}>
      <div className={styles.field}>
        {Array.from({ length: HOLES }, (_, i) => {
          const kind = state.up.find((c) => c.hole === i)?.kind, pop = pops[i];
          return (
            <button key={i} type="button" data-kind={kind} aria-label={`${i + 1}번 구멍${kind ? `, ${NAMES[kind]}` : ""}`} onPointerDown={(e) => { e.preventDefault(); hit(i); }}>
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
