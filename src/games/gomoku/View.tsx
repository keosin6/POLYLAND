"use client";

import { useRef, useState } from "react";
import { fx, HUES } from "@/ui/fx";
import { sfx } from "@/ui/sound";
import { useChange } from "@/ui/useChange";
import play from "../play/play.module.css";
import { useGrid } from "../play/grid";
import { useTurns } from "../play/turn";
import type { GameViewProps } from "../views";
import { SIZE, type GomokuView } from "./core";
import styles from "./view.module.css";

const STARS = [3, 7, 11].flatMap((y) => [3, 7, 11].map((x) => y * SIZE + x));

export default function GomokuGame(props: GameViewProps) {
  const { view, busy, submit } = useTurns<GomokuView>(props);
  const [mark, setMark] = useState<number | null>(null);
  const [placed, setPlaced] = useState<number | null>(null);
  const touch = useRef(false);
  const { cell, onKeyDown } = useGrid(SIZE, SIZE * SIZE);
  const board = useRef<HTMLDivElement>(null);
  useChange(view, (now, before) => {
    const at = (i: number) => board.current?.children[i];
    if (now.stones > before.stones && now.last !== null) { sfx("stone"); fx.ring(at(now.last), HUES.dust[0], 34); fx.burst(at(now.last), { n: 8, colors: HUES.dust, speed: 170, life: 0.35 }); }
    if (!now.winner || before.winner) return;
    const won = now.winner === "b";
    now.line.forEach((i, k) => { fx.burst(at(i), { n: 12, shape: "star", colors: won ? HUES.gold : HUES.bad, speed: 260, size: 3.6, life: 0.8, wait: 0.15 + k * 0.1 }); fx.ring(at(i), won ? HUES.gold[1] : HUES.bad[0], 40, { wait: 0.15 + k * 0.1 }); });
    if (won) { fx.cheer(board.current, 3); fx.word(board.current, "오목!", { size: 56, life: 1500, wait: 0.4 }); } else { sfx("lose"); fx.shake(board.current, 7, 340); }
  });
  const put = async (i: number) => {
    if (busy || view.winner || view.board[i] !== ".") return;
    // 휴대폰에서는 칸이 작아 잘못 누르기 쉽다. 한 번 눌러 고르고 다시 눌러 둔다.
    if (touch.current && mark !== i) { setMark(i); return; }
    setMark(null);
    setPlaced(i);
    await submit({ cell: i });
    setPlaced(null);
  };
  const message = view.winner === "b" ? "다섯 알을 이었어요!" : view.winner ? (view.winner === "w" ? "상대가 먼저 다섯 알을 이었어요." : "둘 곳이 없어 비겼어요.") : mark !== null ? "같은 자리를 한 번 더 누르면 둬요." : placed !== null ? "상대가 생각하는 중" : "내 차례예요.";
  return (
    <div className={play.game}>
      <div className={play.bar}><p><strong data-testid="score">{view.stones}</strong>수 <span role="status">{message}</span></p></div>
      <div ref={board} className={styles.board} role="group" aria-label="오목판" onKeyDown={onKeyDown} onPointerDown={(e) => { touch.current = e.pointerType === "touch"; }}>
        {[...view.board].map((stone, i) => {
          const shown = i === placed ? "b" : stone;
          return (
            <button key={i} type="button" {...cell(i)} data-stone={shown} data-star={STARS.includes(i) || undefined} data-last={i === view.last || undefined} data-line={view.line.includes(i) || undefined} data-ghost={i === mark || undefined} aria-label={`${Math.floor(i / SIZE) + 1}행 ${(i % SIZE) + 1}열 ${shown === "b" ? "내 돌" : shown === "w" ? "상대 돌" : "빈칸"}`} onClick={() => void put(i)} />
          );
        })}
      </div>
    </div>
  );
}
