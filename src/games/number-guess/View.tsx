"use client";

import { useState } from "react";
import ui from "@/ui/controls.module.css";
import play from "../play/play.module.css";
import { useKeys } from "../play/realtime";
import { useTurns } from "../play/turn";
import type { GameViewProps } from "../views";
import { isGuess, LEVELS, type GuessView } from "./core";
import styles from "./view.module.css";

export default function NumberGuessView(props: GameViewProps) {
  const { view, busy, submit } = useTurns<GuessView>(props);
  const [typed, setTyped] = useState("");
  const { length, tries } = LEVELS[view.level];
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
      <div className={styles.board}>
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
