"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import ui from "@/ui/controls.module.css";
import { fx, pointIn } from "@/ui/fx";
import { sfx } from "@/ui/sound";
import { useChange } from "@/ui/useChange";
import type { GameCore, ReplayEvent, ReplayLog } from "../sdk/types";
import styles from "./play.module.css";

type Phase = "ready" | "running" | "paused";
const READY_MS = 900;

interface Options<S, I> {
  core: GameCore<S, I>;
  seed: string;
  mode: string;
  /** 한 틱의 길이. 상태에 따라 달라질 수 있다. */
  tickMs(state: S): number;
  /** 멈출 때 넣는 입력. 멈춘 사이 키를 떼도 눌린 채로 남지 않게 한다. */
  onPause?: readonly I[];
  finish(log: ReplayLog): void;
}

export interface Realtime<S, I> {
  state: S;
  phase: Phase;
  over: boolean;
  /** 규칙에 어긋난 입력은 무시하고 false를 돌려준다. */
  act(input: I): boolean;
  toggle(): void;
}

/** 실시간 게임의 진행: 규칙을 일정한 틱으로 돌리고 입력을 틱과 함께 적어 둔다. 서버가 같은 기록으로 다시 계산한다. */
export function useRealtime<S, I>({ core, seed, mode, tickMs, onPause, finish }: Options<S, I>): Realtime<S, I> {
  const [state, setState] = useState(() => core.init(seed, mode));
  const [phase, setPhase] = useState<Phase>("ready");
  const live = useRef({ state, tick: 0, events: [] as ReplayEvent[], done: false });
  const { over } = core.result(state);

  const settle = useCallback(() => {
    const game = live.current;
    setState(game.state);
    if (game.done || !core.result(game.state).over) return;
    game.done = true;
    finish({ events: game.events, endTick: game.tick });
  }, [core, finish]);

  const push = useCallback((input: I) => {
    const game = live.current;
    if (game.done) return false;
    try {
      game.state = core.apply(game.state, input);
    } catch {
      return false;
    }
    game.events.push({ tick: game.tick, input });
    settle();
    return true;
  }, [core, settle]);

  const act = useCallback((input: I) => phase === "running" && push(input), [phase, push]);
  const pause = useCallback(() => {
    if (live.current.done) return;
    for (const input of onPause ?? []) push(input);
    setPhase("paused");
  }, [onPause, push]);
  const toggle = useCallback(() => (phase === "paused" ? setPhase("ready") : pause()), [phase, pause]);

  useEffect(() => {
    if (phase !== "ready") return;
    const timer = setTimeout(() => setPhase("running"), READY_MS);
    return () => clearTimeout(timer);
  }, [phase]);

  useEffect(() => {
    if (phase !== "running") return;
    let frame = 0, last = performance.now(), waiting = 0;
    const loop = (now: number) => {
      const game = live.current;
      // 화면이 잠깐 끊겨도 한꺼번에 여러 틱이 지나가지 않게 한다.
      waiting += Math.min(200, Math.max(0, now - last));
      last = now;
      let moved = false;
      while (!game.done && !core.result(game.state).over && waiting >= tickMs(game.state)) {
        waiting -= tickMs(game.state);
        game.state = core.tick!(game.state);
        game.tick++;
        moved = true;
      }
      if (moved) settle();
      if (!game.done) frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [phase, core, tickMs, settle]);

  // 다른 창으로 가거나 화면을 끄면 저절로 멈춘다.
  useEffect(() => {
    const hidden = () => { if (document.hidden) pause(); };
    addEventListener("blur", pause);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      removeEventListener("blur", pause);
      document.removeEventListener("visibilitychange", hidden);
    };
  }, [pause]);

  useKeys((code) => {
    if (code !== "Escape") return false;
    toggle();
    return true;
  }, !over);

  return { state, phase, over, act, toggle };
}

/** 누른 키를 처리했으면 true를 돌려준다. 그러면 화면 스크롤 같은 기본 동작을 막는다. */
export function useKeys(onDown: (code: string, repeat: boolean) => boolean | void, enabled: boolean, onUp?: (code: string) => void) {
  const handlers = useRef({ onDown, onUp });
  useEffect(() => { handlers.current = { onDown, onUp }; });
  useEffect(() => {
    if (!enabled) return;
    const down = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      // 멈춘 동안에는 고른 단추를 Space와 Enter로 누를 수 있어야 한다.
      if ((e.code === "Space" || e.code === "Enter") && (e.target as Element).closest?.("[data-paused] button")) return;
      if (handlers.current.onDown(e.code, e.repeat)) e.preventDefault();
    };
    const up = (e: KeyboardEvent) => handlers.current.onUp?.(e.code);
    addEventListener("keydown", down);
    addEventListener("keyup", up);
    return () => {
      removeEventListener("keydown", down);
      removeEventListener("keyup", up);
    };
  }, [enabled]);
}

/** 실시간 게임의 공통 틀: 점수, 일시 정지 단추, 준비와 멈춤 안내. */
export function RealtimeFrame({ game, status, size = "square", controls, children }: { game: Pick<Realtime<unknown, never>, "phase" | "over" | "toggle">; status: ReactNode; size?: "square" | "wide" | "tall"; controls?: ReactNode; children: ReactNode }) {
  const { phase, over, toggle } = game, stage = useRef<HTMLDivElement>(null);
  useChange(phase, (now) => { if (now === "running" && !over) { sfx("go"); fx.word(pointIn(stage.current, 0.5, 0.5), "시작!", { size: 40, life: 600 }); fx.ring(stage.current, undefined, 110); } });
  useChange(over, (now) => { if (now) sfx("over", { wait: 0.12 }); });
  return (
    <div className={styles.game} data-size={size} data-paused={(phase === "paused" && !over) || undefined}>
      <div className={styles.bar}>
        <p>{status}</p>
        {!over && <button type="button" className={ui.secondary} onClick={toggle} disabled={phase === "ready"}>{phase === "paused" ? "계속하기" : "일시 정지"}</button>}
      </div>
      <div ref={stage} className={styles.stage} data-phase={phase}>
        {children}
        {!over && phase !== "running" && (
          <div className={styles.cover} role="status">
            {phase === "ready" ? <strong>준비</strong> : (
              <>
                <strong>멈췄어요</strong>
                <button type="button" className={ui.primary} onClick={toggle}>이어서 하기</button>
              </>
            )}
          </div>
        )}
      </div>
      {controls && <div className={styles.controls}>{controls}</div>}
    </div>
  );
}

/** 휴대폰용 단추. 누르고 있으면 되풀이한다. */
export function PadButton({ label, onPress, onRelease, every, wide }: { label: string; onPress(): void; onRelease?(): void; every?: number; wide?: boolean }) {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const press = useRef(onPress);
  useEffect(() => { press.current = onPress; });
  /** 지금 누르고 있는 손가락. 다른 손가락이 함께 닿아도 하나만 센다. */
  const finger = useRef<number | null>(null);
  const stop = () => clearTimeout(timer.current);
  useEffect(() => stop, []);
  const repeat = (wait: number) => { timer.current = setTimeout(() => { press.current(); repeat(every!); }, wait); };
  const release = (e: PointerEvent) => { if (finger.current !== e.pointerId) return; finger.current = null; stop(); onRelease?.(); };
  return (
    <button
      type="button"
      className={styles.pad}
      data-quiet-tap
      data-wide={wide || undefined}
      onPointerDown={(e) => { e.preventDefault(); if (e.button !== 0 || finger.current !== null) return; finger.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId); onPress(); if (every) repeat(220); }}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
      onContextMenu={(e) => e.preventDefault()}
    >
      {label}
    </button>
  );
}
