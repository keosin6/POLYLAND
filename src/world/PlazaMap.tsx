"use client";

import { useEffect, useRef } from "react";
import { CASINO_GAMES } from "@/modules/casino/config";
import ui from "@/ui/controls.module.css";
import { gamesIn, GROUND, LAKE, ROADS, ZONES, type ZoneId } from "./map";
import styles from "./map.module.css";

const TONE = { stone: "#a8968f", dirt: "#a57d5a", gravel: "#857b86", sand: "#c9ae80" } as const;
const PLAZA = "오락실, 의상실, 전당, 도감, 상점, 뽑기";
export const placesIn = (zone: ZoneId) => (zone === "plaza" ? PLAZA : zone === "casino" ? CASINO_GAMES.map((g) => g.title).join(", ") : gamesIn(zone).join(", ") || "여럿이 하는 놀이를 준비하고 있어요");

/** 지역을 골라 바로 가는 지도. me와 others는 열었을 때의 자리다. */
export function PlazaMap({ me, others, onTravel, onClose }: { me: { x: number; z: number }; others: readonly { x: number; z: number }[]; onTravel(x: number, z: number): void; onClose(): void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} className={styles.map} aria-labelledby="map-title" onClose={onClose}>
      <header>
        <h2 id="map-title">폴리랜드 지도</h2>
        <button type="button" className={ui.secondary} onClick={() => ref.current?.close()}>닫기</button>
      </header>
      <svg viewBox={`${GROUND.x0} ${GROUND.z0} ${GROUND.x1 - GROUND.x0} ${GROUND.z1 - GROUND.z0}`} aria-hidden="true">
        <rect x={GROUND.x0} y={GROUND.z0} width="100%" height="100%" fill="#4d6644" />
        <ellipse cx={LAKE.x} cy={LAKE.z} rx={LAKE.rx} ry={LAKE.rz} fill="#5f8fa3" />
        {ROADS.map(({ from, to, half, ground }, i) => <line key={i} x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} stroke={TONE[ground]} strokeWidth={half * 2} />)}
        {ZONES.map((o) => <ellipse key={o.id} cx={o.x} cy={o.z} rx={o.rx} ry={o.rz} fill={TONE[o.ground]} stroke="#3a2a35" strokeWidth={0.5} />)}
        {ZONES.map((o) => <text key={o.id} x={o.x} y={o.z + 1.2} textAnchor="middle">{o.title}</text>)}
        {others.map((p, i) => <circle key={i} cx={p.x} cy={p.z} r={1.1} fill="#f3e2c0" stroke="#231a2a" strokeWidth={0.5} />)}
        <circle cx={me.x} cy={me.z} r={1.6} fill="#e8624a" stroke="#fff3da" strokeWidth={0.6} />
      </svg>
      <p>빨간 점이 나예요. 가고 싶은 곳을 고르면 바로 가요.</p>
      <ul>
        {ZONES.map((o) => (
          <li key={o.id}>
            <button type="button" onClick={() => { onTravel(o.arrive[0], o.arrive[1]); ref.current?.close(); }}>
              <strong>{o.title}</strong>
              <span>{placesIn(o.id)}</span>
            </button>
          </li>
        ))}
      </ul>
    </dialog>
  );
}
