"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import ui from "@/ui/controls.module.css";
import { fx, HUES, pointIn } from "@/ui/fx";
import { sfx, stair } from "@/ui/sound";
import { useChange } from "@/ui/useChange";
import { RealtimeFrame, useRealtime } from "../play/realtime";
import type { GameViewProps } from "../views";
import { LIVES, TICK_MS, typingCore } from "./core";
import styles from "./view.module.css";

const tick = () => TICK_MS;

export default function TypingView({ seed, mode, finish }: GameViewProps) {
  const game = useRealtime({ core: typingCore, seed: seed!, mode, tickMs: tick, finish });
  const [wrong, setWrong] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const { state, act, phase } = game, sky = useRef<HTMLDivElement>(null), streak = useRef(0);
  useChange(state, (now, before) => {
    if (now.missed === before.missed) return;
    streak.current = 0;
    sfx("thud");
    fx.shake(sky.current, 7, 260);
    for (const w of before.words) if (w.born + w.life <= now.ticks) { const at = pointIn(sky.current, (w.lane + 0.5) / 4, 0.97); fx.burst(at, { n: 18, colors: HUES.bad, speed: 340, to: -Math.PI / 2, wide: 2.2, size: 3 }); fx.puff(at, 6); }
  });

  useEffect(() => { if (phase === "running") input.current?.focus(); }, [phase]);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (phase !== "running") return;
    const text = input.current!.value.normalize("NFC").trim();
    if (text) {
      // 지워지기 전에 낱말이 있던 자리를 적어 둔다. 여럿이면 바닥에 가까운 것이 지워진다.
      const at = [...sky.current!.querySelectorAll("[data-word]")].filter((w) => w.getAttribute("data-word") === text).map((w) => pointIn(w)).sort((a, b) => (b?.[1] ?? 0) - (a?.[1] ?? 0))[0], from = pointIn(input.current, 0.3, 0.2), hit = act(text);
      setWrong(!hit);
      if (hit && at) {
        const row = ++streak.current;
        sfx("star", { pitch: stair((row - 1) % 10) });
        fx.fly(from, at, { n: 8, shape: "star", colors: HUES.star });
        fx.burst(at, { n: 10 + text.length * 4, shape: "star", colors: HUES.gold, speed: 300, size: 3, life: 0.7, wait: 0.12 });
        fx.ring(at, HUES.gold[1], 34 + text.length * 10, { wait: 0.12 });
        if (row % 5 === 0) { fx.word(pointIn(sky.current, 0.5, 0.45), `${row}개 연속!`, { size: Math.min(46, 26 + row), life: 900 }); fx.cheer(sky.current, row % 20 === 0 ? 2 : 1); }
      } else if (!hit) { sfx("wrong"); fx.shake(input.current, 5, 180); }
    }
    input.current!.value = "";
  };

  return (
    <RealtimeFrame game={game} status={<><strong data-testid="score">{state.strokes}</strong>타 <span>남은 기회 {Math.max(0, LIVES - state.missed)}번</span></>}>
      <div ref={sky} className={styles.sky}>
        {state.words.map((w) => (
          <span key={w.id} data-word={w.text} data-low={state.ticks - w.born > w.life * 0.7 || undefined} style={{ left: `${w.lane * 25}%`, top: `${((state.ticks - w.born) / w.life) * 100}%` }}>{w.text}</span>
        ))}
        <div className={styles.ground} />
      </div>
      <form className={styles.form} onSubmit={submit}>
        <input ref={input} type="text" aria-label="낱말" autoComplete="off" autoCapitalize="off" spellCheck={false} enterKeyHint="send" maxLength={12} placeholder="보이는 낱말을 치고 Enter" data-wrong={wrong || undefined} onChange={() => { sfx("key"); setWrong(false); }} />
        <button type="submit" className={ui.secondary}>지우기</button>
      </form>
      {wrong && <p className={styles.wrong} role="status">그 낱말은 지금 없어요.</p>}
    </RealtimeFrame>
  );
}
