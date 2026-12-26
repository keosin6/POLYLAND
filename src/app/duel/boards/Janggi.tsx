import { useRef, useState } from "react";
import { H, inCheck, isPass, legalMoves, NAMES, W, type JanggiState } from "@/modules/duel/janggi";
import { useChange } from "@/ui/useChange";
import styles from "./boards.module.css";
import { Grid, showMove, type BoardProps } from "./Grid";

const HANJA = [["", "楚", "車", "包", "馬", "象", "士", "卒"], ["", "漢", "車", "包", "馬", "象", "士", "兵"]] as const;
const SIZE = ["", "big", "", "", "", "", "small", "small"] as const;
const titleOf = (kind: number, side: 0 | 1) => (kind === 1 ? (side ? "한" : "초") : kind === 7 && side ? "병" : NAMES[kind]!);
const LINES = (
  <g stroke="#7a4b36" strokeWidth="1" fill="none">
    {Array.from({ length: H }, (_, y) => <path key={`h${y}`} d={`M10 ${10 + y * 20}H170`} />)}
    {Array.from({ length: W }, (_, x) => <path key={`v${x}`} d={`M${10 + x * 20} 10V190`} />)}
    <path d="M70 10L110 50M110 10L70 50M70 150L110 190M110 150L70 190" />
  </g>
);
export function JanggiBoard({ state, side, active, onMove }: BoardProps<JanggiState>) {
  const [from, setFrom] = useState<number | null>(null);
  const [hangul, setHangul] = useState(false);
  const moves = active ? legalMoves(state) : [], picked = from !== null && moves.some((m) => m.from === from) ? from : null, targets = moves.filter((m) => m.from === picked && !isPass(m));
  const alarm = inCheck(state, state.turn) ? state.board.indexOf(state.turn ? -1 : 1) : -1;
  const board = useRef<HTMLDivElement>(null);
  useChange(state, (now, before) => { if (now.last && !isPass(now.last) && now.turn !== before.turn) showMove(board.current, { at: now.last.to, captured: before.board[now.last.to] !== 0 && before.board[now.last.from] !== 0, call: inCheck(now, now.turn) ? "장군!" : now.facing ? "빅장!" : undefined }); });
  const pick = (i: number) => {
    if (targets.some((m) => m.to === i)) { setFrom(null); onMove({ from: picked!, to: i }); return; }
    setFrom(i !== picked && moves.some((m) => m.from === i) ? i : null);
  };
  return (
    <>
      <Grid board={board} name="장기판" kind="janggi" cols={W} rows={H} flip={side === 1} lines={LINES} onPick={pick} cell={(i) => {
        const p = state.board[i]!, kind = Math.abs(p), owner = p > 0 ? 0 : 1, to = targets.some((m) => m.to === i);
        return {
          label: `${(i % W) + 1}줄 ${Math.floor(i / W) + 1}행 ${p ? `${owner ? "한" : "초"}의 ${titleOf(kind, owner)}` : "빈 곳"}${to ? ", 갈 수 있음" : ""}`, pick: to || moves.some((m) => m.from === i),
          mark: i === picked ? "on" : to ? (p ? "hit" : "to") : i === alarm ? "alert" : state.last && !isPass(state.last) && (i === state.last.to || i === state.last.from) ? "last" : undefined,
          content: p ? <span className={styles.man} data-size={SIZE[kind] || undefined} data-side={owner}><b>{hangul ? titleOf(kind, owner) : HANJA[owner][kind]}</b></span> : null,
        };
      }} />
      <div className={styles.extra}>
        <button type="button" aria-pressed={hangul} onClick={() => setHangul(!hangul)}>한글로 보기</button>
        {moves.some(isPass) && <button type="button" onClick={() => onMove({ from: -1, to: -1 })}>한 수 쉬기</button>}
        {state.facing && <p>빅장이에요! 풀지 않으면 점수로 승부가 나요.</p>}
        {!state.facing && state.last && isPass(state.last) && <p>방금 한 수 쉬었어요.</p>}
      </div>
    </>
  );
}
