"use client";

import { useRef } from "react";
import ui from "@/ui/controls.module.css";
import { fx, HUES } from "@/ui/fx";
import { sfx } from "@/ui/sound";
import { useChange } from "@/ui/useChange";
import play from "../play/play.module.css";
import { useGrid } from "../play/grid";
import { useTurns } from "../play/turn";
import type { GameViewProps } from "../views";
import { ROUNDS, type TicTacToeView } from "./core";
import styles from "./view.module.css";

const NAMES = { win: "이김", draw: "비김", lose: "짐" } as const;

export default function TicTacToeGame(props: GameViewProps) {
  const { view, busy, submit } = useTurns<TicTacToeView>(props);
  const { cell, onKeyDown } = useGrid(3, 9);
  const last = view.outcomes.at(-1), board = useRef<HTMLDivElement>(null);
  useChange(view, (now, before) => {
    const at = (i: number) => board.current?.children[i];
    if (now.round === before.round) [...now.board].forEach((mark, i) => { if (mark !== before.board[i] && mark !== ".") { sfx("stone", { pitch: mark === "o" ? 1.15 : 0.9 }); fx.burst(at(i), { n: 9, colors: mark === "o" ? HUES.gold : HUES.water, speed: 220, size: 3, life: 0.45 }); fx.ring(at(i), mark === "o" ? HUES.gold[1] : HUES.water[1], 54); } });
    if (now.outcomes.length === before.outcomes.length) return;
    const won = now.outcomes.at(-1) === "win";
    now.line?.forEach((i, k) => fx.burst(at(i), { n: 14, shape: "star", colors: won ? HUES.star : HUES.bad, speed: 300, size: 4, life: 0.8, wait: 0.1 + k * 0.1 }));
    if (won) { fx.cheer(board.current, now.over ? 3 : 2); fx.word(board.current, "+3점!", { size: 46, life: 1200, wait: 0.2 }); } else if (now.outcomes.at(-1) === "lose") { sfx("lose"); fx.shake(board.current, 7, 300); }
  });
  return (
    <div className={play.game}>
      <div className={play.bar}><p>점수 <strong data-testid="score">{view.score}</strong> <span>{view.round} / {ROUNDS}번째 판</span></p></div>
      <div ref={board} className={styles.board} role="group" aria-label="틱택토 판" onKeyDown={onKeyDown}>
        {[...view.board].map((mark, i) => (
          <button key={i} type="button" {...cell(i)} data-mark={mark} data-line={view.line?.includes(i) || undefined} aria-label={`${Math.floor(i / 3) + 1}행 ${(i % 3) + 1}열 ${mark === "o" ? "내 돌" : mark === "x" ? "상대 돌" : "빈칸"}`} onClick={() => { if (!busy && !view.ended && mark === ".") void submit({ cell: i }); }} />
        ))}
      </div>
      <div className={styles.foot}>
        <ol aria-label="판마다의 결과">{Array.from({ length: ROUNDS }, (_, i) => { const o = view.outcomes[i]; return <li key={i} data-outcome={o}>{o ? NAMES[o] : i + 1}</li>; })}</ol>
        {view.ended && !view.over && <button type="button" className={ui.primary} disabled={busy} onClick={() => void submit({ next: true })}>다음 판</button>}
      </div>
      {view.ended && <p role="status">{last === "win" ? "이겼어요. 3점을 얻었어요." : last === "draw" ? "비겼어요. 1점을 얻었어요." : "이번 판은 졌어요."}</p>}
    </div>
  );
}
