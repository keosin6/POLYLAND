import { useState, type ReactNode } from "react";
import styles from "./boards.module.css";

/** 화면에 놓을 놀이판이 받는 것. side는 내가 두는 쪽이고 구경할 때는 null이다. */
export interface BoardProps<S> { state: S; side: 0 | 1 | null; /** 지금 내가 둘 수 있는지 */ active: boolean; onMove(move: Record<string, number>): void }
export interface Cell { label: string; content?: ReactNode; /** last 방금 둔 곳, on 고른 말, to 갈 수 있는 곳, hit 잡을 수 있는 곳, alert 장군 */ mark?: string; pick?: boolean }

interface Props { name: string; kind: string; cols: number; rows: number; /** 나중에 두는 사람은 판을 돌려 본다. */ flip?: boolean; lines?: ReactNode; cell(i: number): Cell; onPick(i: number): void }
/** 칸이 있는 놀이판. 방향키로 옮겨 다닐 수 있다. */
export function Grid({ name, kind, cols, rows, flip = false, lines, cell, onPick }: Props) {
  const [at, setAt] = useState(Math.floor((cols * rows) / 2)), count = cols * rows;
  const move = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = at + step;
    if (next < 0 || next >= count || (Math.abs(step) === 1 && Math.floor(next / cols) !== Math.floor(at / cols))) return;
    setAt(next);
    (e.currentTarget.querySelectorAll("button")[next] as HTMLElement | undefined)?.focus();
  };
  return (
    <div className={styles.grid} data-kind={kind} role="group" aria-label={name} style={{ "--cols": cols, "--rows": rows } as React.CSSProperties} onKeyDown={move}>
      {lines && <svg viewBox={`0 0 ${cols * 20} ${rows * 20}`} shapeRendering="crispEdges" aria-hidden="true">{lines}</svg>}
      {Array.from({ length: count }, (_, n) => {
        const i = flip ? count - 1 - n : n, { label, content, mark, pick } = cell(i);
        return <button key={n} type="button" tabIndex={n === at ? 0 : -1} data-mark={mark} data-pick={pick || undefined} data-dark={(Math.floor(i / cols) + i) % 2 || undefined} aria-label={label} onFocus={() => setAt(n)} onClick={() => onPick(i)}>{content}</button>;
      })}
    </div>
  );
}
