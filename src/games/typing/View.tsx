"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import ui from "@/ui/controls.module.css";
import { RealtimeFrame, useRealtime } from "../play/realtime";
import type { GameViewProps } from "../views";
import { LIVES, TICK_MS, typingCore } from "./core";
import styles from "./view.module.css";

const tick = () => TICK_MS;

export default function TypingView({ seed, mode, finish }: GameViewProps) {
  const game = useRealtime({ core: typingCore, seed: seed!, mode, tickMs: tick, finish });
  const [wrong, setWrong] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const { state, act, phase } = game;

  useEffect(() => { if (phase === "running") input.current?.focus(); }, [phase]);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (phase !== "running") return;
    const text = input.current!.value.normalize("NFC").trim();
    if (text) setWrong(!act(text));
    input.current!.value = "";
  };

  return (
    <RealtimeFrame game={game} status={<><strong data-testid="score">{state.strokes}</strong>타 <span>남은 기회 {Math.max(0, LIVES - state.missed)}번</span></>}>
      <div className={styles.sky}>
        {state.words.map((w) => (
          <span key={w.id} data-word={w.text} data-low={state.ticks - w.born > w.life * 0.7 || undefined} style={{ left: `${w.lane * 25}%`, top: `${((state.ticks - w.born) / w.life) * 100}%` }}>{w.text}</span>
        ))}
        <div className={styles.ground} />
      </div>
      <form className={styles.form} onSubmit={submit}>
        <input ref={input} type="text" aria-label="낱말" autoComplete="off" autoCapitalize="off" spellCheck={false} enterKeyHint="send" maxLength={12} placeholder="보이는 낱말을 치고 Enter" data-wrong={wrong || undefined} onChange={() => setWrong(false)} />
        <button type="submit" className={ui.secondary}>지우기</button>
      </form>
      {wrong && <p className={styles.wrong} role="status">그 낱말은 지금 없어요.</p>}
    </RealtimeFrame>
  );
}
