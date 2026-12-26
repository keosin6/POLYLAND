"use client";

import { useState } from "react";
import { AvatarPreview, TURNS, type View } from "./AvatarPreview";
import styles from "./turnable.module.css";

/** 단추로 돌려 앞, 옆, 뒤를 볼 수 있는 캐릭터. */
export function TurnableAvatar({ items, scale, view, scenery = false }: { items: readonly string[]; scale: number; view?: View; scenery?: boolean }) {
  const [turn, setTurn] = useState(0);
  const by = (n: number) => () => setTurn((t) => (t + n + TURNS.length) % TURNS.length);
  return (
    <div className={styles.turnable}>
      <AvatarPreview items={items} scale={scale} view={view} animated scenery={scenery} turn={turn} />
      <div className={styles.controls} role="group" aria-label="캐릭터 돌려 보기">
        <button type="button" onClick={by(1)} aria-label="왼쪽으로 돌리기"><Arrow /></button>
        <span role="status">{TURNS[turn]!.title}</span>
        <button type="button" onClick={by(-1)} aria-label="오른쪽으로 돌리기"><Arrow flip /></button>
      </div>
    </div>
  );
}

const Arrow = ({ flip = false }: { flip?: boolean }) => (
  <svg viewBox="0 0 8 8" width="20" height="20" shapeRendering="crispEdges" aria-hidden="true">
    <path d={flip ? "M3 1h1v1h1v1h1v2H5v1H4v1H3z" : "M5 1H4v1H3v1H2v2h1v1h1v1h1z"} fill="currentColor" />
  </svg>
);
