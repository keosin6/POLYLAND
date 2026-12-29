"use client";

import { useRef, useState } from "react";
import ui from "@/ui/controls.module.css";
import { fx, HUES, pointIn } from "@/ui/fx";
import { sfx, stair } from "@/ui/sound";
import { useChange } from "@/ui/useChange";
import play from "../play/play.module.css";
import { useKeys } from "../play/realtime";
import { useTurns } from "../play/turn";
import type { GameViewProps } from "../views";
import { isGuess, LEVELS, type GuessView } from "./core";
import styles from "./view.module.css";

export default function NumberGuessView(props: GameViewProps) {
  const { view, busy, submit } = useTurns<GuessView>(props);
  const [typed, setTyped] = useState("");
  const { length, tries } = LEVELS[view.level], board = useRef<HTMLDivElement>(null);
  useChange(view, (now, before) => {
    if (now.guesses.length === before.guesses.length) return;
    const g = now.guesses.at(-1)!, row = board.current?.querySelector("ol")?.lastElementChild;
    if (now.over && now.won) { fx.cheer(board.current, 3); fx.word(board.current, "정답!", { size: 56, life: 1500 }); return; }
    if (now.over) { sfx("lose"); fx.shake(board.current, 8, 360); return; }
    if (!g.strikes && !g.balls) { sfx("wrong"); fx.shake(row, 5, 220); fx.puff(row, 6); return; }
    sfx("star", { pitch: stair(g.strikes * 2 + g.balls) });
    fx.burst(row, { n: g.strikes * 14, shape: "star", colors: HUES.gold, speed: 320, size: 4, life: 0.7, spread: 30 });
    fx.burst(row, { n: g.balls * 7, colors: HUES.water, speed: 220, size: 3, spread: 30 });
    if (g.strikes) fx.word(pointIn(row, 0.5, 0), `${g.strikes} 스트라이크!`, { size: 22 + g.strikes * 5, life: 900 });
  });
  const add = (d: string) => setTyped((old) => (old.length < length && !old.includes(d) ? old + d : old));
  const erase = () => setTyped((old) => old.slice(0, -1));
  const guess = async () => { if (isGuess(typed, view.level) && !busy && (await submit({ digits: typed }))) setTyped(""); };
  useKeys((code) => {
    const digit = /^(?:Digit|Numpad)(\d)$/.exec(code)?.[1];
    if (digit) add(digit);
    else if (code === "Backspace") erase();
    else if (code === "Enter" || code === "NumpadEnter") void guess();
    else return false;
    return true;
  }, !view.over);
  return (
    <div className={play.game}>
      <div className={play.bar}><p><strong data-testid="score">{view.guesses.length}</strong>번 냈어요 <span>남은 기회 {tries - view.guesses.length}번</span></p></div>
      <div ref={board} className={styles.board}>
        <ol className={styles.log} aria-label="지금까지 낸 숫자">
          {view.guesses.map((g, i) => (
            <li key={i} data-hit={g.strikes === length || undefined}>
              <b>{g.digits}</b>
              <span>{g.strikes || g.balls ? <><i data-s>{g.strikes}</i> 스트라이크 <i>{g.balls}</i> 볼</> : "하나도 없어요"}</span>
            </li>
          ))}
          {!view.guesses.length && <li className={styles.empty}>서로 다른 숫자 {length}개를 골라 보세요</li>}
        </ol>
        {view.over ? <p role="status" className={styles.answer}>{view.won ? "맞혔어요!" : "기회를 다 썼어요."} 정답은 <b>{view.answer}</b></p> : (
          <>
            <div className={styles.slots} aria-label={`고른 숫자 ${typed || "없음"}`} role="img">{Array.from({ length }, (_, i) => <span key={i}>{typed[i] ?? ""}</span>)}</div>
            <div className={styles.keys}>
              {[..."1234567890"].map((d) => <button key={d} type="button" className={play.pad} disabled={typed.includes(d)} onClick={() => add(d)}>{d}</button>)}
            </div>
            <div className={styles.actions}>
              <button type="button" className={ui.secondary} onClick={erase} disabled={!typed}>지우기</button>
              <button type="button" className={ui.primary} onClick={() => void guess()} disabled={typed.length < length || busy}>확인하기</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
