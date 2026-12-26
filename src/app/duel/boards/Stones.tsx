import { useRef, useState } from "react";
import { fiveThrough } from "@/games/gomoku/core";
import { canPlace, SIZE, type OmokState } from "@/modules/duel/omok";
import { legalMoves, type OthelloState } from "@/modules/duel/othello";
import { useChange } from "@/ui/useChange";
import styles from "./boards.module.css";
import { Grid, showMove, type BoardProps } from "./Grid";

const STONE = ["흑돌", "백돌"] as const;
const Stone = ({ side, ghost }: { side: 0 | 1; ghost?: boolean }) => <i className={styles.stone} data-side={side} data-ghost={ghost || undefined} />;
const LINES = (
  <g>
    <g stroke="#7a4b36" strokeWidth="1">{Array.from({ length: SIZE }, (_, i) => <path key={i} d={`M10 ${10 + i * 20}H290M${10 + i * 20} 10V290`} />)}</g>
    {[3, 7, 11].flatMap((y) => [3, 7, 11].map((x) => <rect key={`${x}-${y}`} x={x * 20 + 8} y={y * 20 + 8} width="4" height="4" fill="#5a3426" />))}
  </g>
);
export function OmokBoard({ state, active, onMove }: BoardProps<OmokState>) {
  const [mark, setMark] = useState<number | null>(null), touch = useRef(false);
  const line = state.last === null ? [] : fiveThrough(state.board, state.last);
  const board = useRef<HTMLDivElement>(null), count = [...state.board].filter((c) => c !== ".").length;
  useChange(count, (now, before) => { if (now === before + 1 && state.last !== null) showMove(board.current, { at: state.last, line }); });
  const pick = (cell: number) => {
    if (!active || !canPlace(state, cell)) return;
    // 휴대폰에서는 칸이 작아 잘못 누르기 쉽다. 한 번 눌러 고르고 다시 눌러 둔다.
    if (touch.current && mark !== cell) { setMark(cell); return; }
    setMark(null);
    onMove({ cell });
  };
  return (
    <div onPointerDown={(e) => { touch.current = e.pointerType === "touch"; }}>
      <Grid board={board} name="오목판" kind="omok" cols={SIZE} rows={SIZE} lines={LINES} onPick={pick} cell={(i) => {
        const c = state.board[i]!, side = c === "b" ? 0 : 1, banned = active && c === "." && !canPlace(state, i);
        return {
          label: `${Math.floor(i / SIZE) + 1}행 ${(i % SIZE) + 1}열 ${c === "." ? (banned ? "둘 수 없음(삼삼)" : "빈칸") : STONE[side]}`, pick: active && c === "." && !banned,
          mark: line.includes(i) ? "line" : i === state.last ? "last" : banned ? "ban" : undefined,
          content: c !== "." ? <Stone side={side} /> : i === mark && active ? <Stone side={state.turn} ghost /> : null,
        };
      }} />
      {mark !== null && active && <p className={styles.tip}>같은 자리를 한 번 더 누르면 둬요.</p>}
    </div>
  );
}
export function OthelloBoard({ state, active, onMove }: BoardProps<OthelloState>) {
  const moves = active ? legalMoves(state).map((m) => m.cell) : [], board = useRef<HTMLDivElement>(null);
  useChange(state, (now, before) => { if (now.last !== null && !before.board[now.last]) showMove(board.current, { at: now.last, turned: now.board.flatMap((p, i) => (before.board[i] && p !== before.board[i] ? [i] : [])) }); });
  return (
    <>
      <Grid board={board} name="오델로판" kind="othello" cols={8} rows={8} onPick={(cell) => { if (moves.includes(cell)) onMove({ cell }); }} cell={(i) => {
        const p = state.board[i]!, to = moves.includes(i);
        return { label: `${Math.floor(i / 8) + 1}행 ${(i % 8) + 1}열 ${p ? STONE[p > 0 ? 0 : 1] : to ? "둘 수 있음" : "빈칸"}`, pick: to, mark: to ? "to" : i === state.last ? "last" : undefined, content: p ? <Stone key={p} side={p > 0 ? 0 : 1} /> : null };
      }} />
      {state.passed && <p className={styles.tip}>상대가 둘 곳이 없어 {state.turn ? "백" : "흑"}이 한 번 더 둬요.</p>}
    </>
  );
}
