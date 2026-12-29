"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { fx, HUES, pointIn } from "@/ui/fx";
import { sfx, stair } from "@/ui/sound";
import { useChange } from "@/ui/useChange";
import type { ReplayEvent } from "../sdk/types";
import type { GameViewProps } from "../views";
import { FASTEST, reactionCore, ROUNDS, SLOWEST } from "./core";
import styles from "./view.module.css";

type Stage = "idle" | "waiting" | "lit" | "early" | "slow" | "shown";

export default function ReactionView({ seed, finish }: GameViewProps) {
  const [plan] = useState(() => reactionCore.init(seed!, "default"));
  const [stage, setStage] = useState<Stage>("idle");
  const [times, setTimes] = useState<number[]>([]);
  const litAt = useRef(0);
  const events = useRef<ReplayEvent[]>([]);
  const round = times.length;

  useEffect(() => {
    if (stage !== "waiting") return;
    const timer = setTimeout(() => setStage("lit"), plan.delays[round]);
    return () => clearTimeout(timer);
  }, [stage, round, plan]);

  useEffect(() => {
    if (stage !== "lit") return;
    // 불이 켜진 화면이 실제로 그려지는 프레임부터 잰다.
    litAt.current = Infinity;
    const frame = requestAnimationFrame((now) => { litAt.current = now; });
    const timer = setTimeout(() => setStage("slow"), SLOWEST);
    return () => { cancelAnimationFrame(frame); clearTimeout(timer); };
  }, [stage]);

  const press = useCallback((pressedAt: number) => {
    if (stage === "waiting") return setStage("early");
    if (stage !== "lit") return round < ROUNDS ? setStage("waiting") : undefined;
    const time = Math.round(pressedAt - litAt.current);
    if (!(time >= FASTEST)) return setStage("early");
    if (time > SLOWEST) return setStage("slow");
    events.current.push({ tick: 0, input: time });
    setTimes([...times, time]);
    setStage("shown");
    if (round + 1 === ROUNDS) finish({ events: events.current, endTick: 0 });
  }, [stage, round, times, finish]);

  useEffect(() => {
    // 다 끝난 뒤에는 스페이스 키로 "한 판 더"를 누를 수 있어야 한다.
    if (round >= ROUNDS) return;
    const down = (e: KeyboardEvent) => {
      if (e.code !== "Space" || e.repeat) return;
      e.preventDefault();
      press(e.timeStamp);
    };
    addEventListener("keydown", down);
    return () => removeEventListener("keydown", down);
  }, [press, round]);

  const last = times.at(-1), box = useRef<HTMLButtonElement>(null);
  // 불이 켜지기를 기다리거나 재는 동안에는 기록에 영향을 줄 수 있어 아무 효과도 내지 않는다.
  useChange(stage, (now) => {
    const lamp = pointIn(box.current?.firstElementChild, 0.5, 0.5);
    if (now === "waiting") fx.clear();
    if (now === "early") { sfx("wrong"); fx.puff(lamp, 12); fx.shake(box.current, 6, 240); }
    if (now !== "shown") return;
    const quick = last! < 200 ? 3 : last! < 260 ? 2 : 1;
    // 불이 켜질 때는 소리를 내지 않는다. 귀가 눈보다 빨라서 소리를 켠 사람만 유리해진다.
    sfx("star", { pitch: stair(quick * 2 - 2) });
    fx.glow(lamp, HUES.gold[2], 90 + quick * 50);
    fx.ring(lamp, HUES.gold[1], 80 + quick * 60);
    fx.burst(lamp, { n: 14 * quick, shape: "spark", colors: HUES.gold, speed: 400 + quick * 160, size: 2.4, fall: 200 });
    if (quick > 1) { fx.cheer(box.current, quick === 3 ? 2 : 1); fx.word(pointIn(box.current, 0.5, 0.2), quick === 3 ? "번개 같아요!" : "빨라요!", { size: 24 + quick * 7, life: 1000 }); }
  });
  const [title, hint] = {
    idle: ["준비되면 누르세요", "등불이 켜지는 순간 다시 눌러요"],
    waiting: ["기다리세요", "등불이 켜지면 눌러요"],
    lit: ["지금!", ""],
    early: ["너무 빨랐어요", "눌러서 이 차례를 다시 해요"],
    slow: ["등불을 놓쳤어요", "눌러서 이 차례를 다시 해요"],
    shown: [`${last}ms`, round < ROUNDS ? "눌러서 다음 차례로" : "다섯 번을 모두 마쳤어요"],
  }[stage];

  return (
    <div className={styles.game}>
      <button ref={box} type="button" className={styles.stage} data-stage={stage} onPointerDown={(e) => { if (e.button === 0) press(e.timeStamp); }}>
        <span className={styles.lantern} aria-hidden="true" />
        <strong role="status">{title}</strong>
        <span className={styles.hint}>{hint}</span>
      </button>
      <ol className={styles.rounds} aria-label="차례별 기록">
        {Array.from({ length: ROUNDS }, (_, i) => <li key={i} data-done={i < round}>{times[i] === undefined ? `${i + 1}번째` : `${times[i]}ms`}</li>)}
      </ol>
    </div>
  );
}
