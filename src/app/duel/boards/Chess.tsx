import { useRef, useState } from "react";
import { inCheck, legalMoves, NAMES, type ChessState } from "@/modules/duel/chess";
import { useChange } from "@/ui/useChange";
import { Pixels } from "@/ui/Pixels";
import { CHESS_ART, CHESS_COLORS } from "../art";
import styles from "./boards.module.css";
import { Grid, showMove, type BoardProps } from "./Grid";

const nameOf = (i: number) => `${"abcdefgh"[i % 8]}${8 - Math.floor(i / 8)}`;
export function ChessBoard({ state, side, active, onMove }: BoardProps<ChessState>) {
  const [from, setFrom] = useState<number | null>(null);
  const [promote, setPromote] = useState<{ from: number; to: number } | null>(null);
  const moves = active ? legalMoves(state) : [], picked = from !== null && moves.some((m) => m.from === from) ? from : null, targets = moves.filter((m) => m.from === picked);
  const alarm = inCheck(state, state.turn) ? state.board.indexOf(state.turn ? -6 : 6) : -1;
  const board = useRef<HTMLDivElement>(null);
  // 무르기로 앞 모습이 되면 수의 기록이 짧아지므로 효과를 내지 않는다.
  useChange(state, (now, before) => { if (now.last && now.turn !== before.turn) showMove(board.current, { at: now.last.to, captured: before.board[now.last.to] !== 0 && before.board[now.last.from] !== 0, call: inCheck(now, now.turn) ? "체크!" : undefined }); });
  const pick = (i: number) => {
    const to = targets.filter((m) => m.to === i);
    if (to.length) { setFrom(null); if (to[0]!.promo) setPromote({ from: picked!, to: i }); else onMove({ from: picked!, to: i }); return; }
    setPromote(null);
    setFrom(i !== picked && moves.some((m) => m.from === i) ? i : null);
  };
  return (
    <>
      <Grid board={board} name="체스판" kind="chess" cols={8} rows={8} flip={side === 1} onPick={pick} cell={(i) => {
        const p = state.board[i]!, kind = Math.abs(p), to = targets.some((m) => m.to === i);
        return {
          label: `${nameOf(i)} ${p ? `${p > 0 ? "백" : "흑"} ${NAMES[kind]}` : "빈칸"}${to ? ", 갈 수 있음" : ""}`, pick: to || moves.some((m) => m.from === i),
          mark: i === picked ? "on" : to ? (p ? "hit" : "to") : i === alarm ? "alert" : i === state.last?.to || i === state.last?.from ? "last" : undefined,
          content: p ? <Pixels rows={CHESS_ART[kind]!} size={48} colors={CHESS_COLORS[p > 0 ? 0 : 1]} /> : null,
        };
      }} />
      {promote && active && <div className={styles.promote} role="group" aria-label="폰을 무엇으로 바꿀까요?"><p>폰을 무엇으로 바꿀까요?</p>{[5, 4, 3, 2].map((promo) => <button key={promo} type="button" onClick={() => { setPromote(null); onMove({ ...promote, promo }); }}><Pixels rows={CHESS_ART[promo]!} size={36} colors={CHESS_COLORS[state.turn]} />{NAMES[promo]}</button>)}</div>}
    </>
  );
}
