import { useState, type ReactNode } from "react";
import { fx, HUES } from "@/ui/fx";
import { sfx, stair } from "@/ui/sound";
import styles from "./boards.module.css";

/** 화면에 놓을 놀이판이 받는 것. side는 내가 두는 쪽이고 구경할 때는 null이다. */
export interface BoardProps<S> { state: S; side: 0 | 1 | null; /** 지금 내가 둘 수 있는지 */ active: boolean; onMove(move: Record<string, number>): void; /** 움직임을 다 보여 주었다. 알까기에서만 부르며, 지금까지 튕긴 수를 넘긴다. */ onSettled?(shots: number): void }
export interface Cell { label: string; content?: ReactNode; /** last 방금 둔 곳, on 고른 말, to 갈 수 있는 곳, hit 잡을 수 있는 곳, alert 장군 */ mark?: string; pick?: boolean }

interface Props { name: string; kind: string; cols: number; rows: number; /** 나중에 두는 사람은 판을 돌려 본다. */ flip?: boolean; lines?: ReactNode; board?: React.Ref<HTMLDivElement>; cell(i: number): Cell; onPick(i: number): void }
/** 놀이판에서 일어난 일을 보여 준다. 칸은 뒤집어 보아도 같은 번호로 찾는다. */
export function showMove(board: HTMLElement | null, { at, captured = false, call, line = [], turned = [] }: { at: number; captured?: boolean; /** 외치는 말(장군, 체크) */ call?: string; /** 이어진 돌 */ line?: readonly number[]; /** 뒤집힌 돌 */ turned?: readonly number[] }) {
  const cell = (i: number) => board?.querySelector(`[data-cell="${i}"]`), to = cell(at);
  sfx("stone", { pitch: captured ? 0.8 : 1 });
  if (captured) { fx.blast(to, 0.7); fx.shake(board, 7, 260); }
  else { fx.ring(to, HUES.dust[0], 36, { life: 0.3 }); fx.burst(to, { n: 9, colors: HUES.dust, speed: 190, life: 0.35 }); }
  turned.forEach((i, k) => { sfx("flip", { pitch: stair(k), wait: 0.05 + k * 0.05 }); fx.burst(cell(i), { n: 7, shape: "star", colors: HUES.star, speed: 180, size: 3, life: 0.5, wait: 0.05 + k * 0.05 }); fx.ring(cell(i), HUES.gold[1], 30, { wait: 0.05 + k * 0.05, life: 0.3 }); });
  if (turned.length >= 6) { fx.word(to, `${turned.length}개 뒤집기!`, { size: 28, life: 1000 }); fx.shake(board, 5, 220); }
  if (call) { sfx("call", { wait: 0.06 }); fx.word(board, call, { size: 56, color: "#ffb79a", life: 1100 }); fx.ring(board, HUES.fire[1], 200); }
  line.forEach((i, k) => { fx.burst(cell(i), { n: 14, shape: "star", colors: HUES.gold, speed: 280, size: 4, life: 0.9, wait: 0.1 + k * 0.1 }); fx.ring(cell(i), HUES.gold[1], 44, { wait: 0.1 + k * 0.1 }); });
}

/** 칸이 있는 놀이판. 방향키로 옮겨 다닐 수 있다. */
export function Grid({ name, kind, cols, rows, flip = false, lines, board, cell, onPick }: Props) {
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
    <div ref={board} className={styles.grid} data-kind={kind} role="group" aria-label={name} style={{ "--cols": cols, "--rows": rows } as React.CSSProperties} onKeyDown={move}>
      {lines && <svg viewBox={`0 0 ${cols * 20} ${rows * 20}`} shapeRendering="crispEdges" aria-hidden="true">{lines}</svg>}
      {Array.from({ length: count }, (_, n) => {
        const i = flip ? count - 1 - n : n, { label, content, mark, pick } = cell(i);
        return <button key={n} type="button" data-cell={i} tabIndex={n === at ? 0 : -1} data-mark={mark} data-pick={pick || undefined} data-dark={(Math.floor(i / cols) + i) % 2 || undefined} aria-label={label} onFocus={() => setAt(n)} onClick={() => onPick(i)}>{content}</button>;
      })}
    </div>
  );
}
