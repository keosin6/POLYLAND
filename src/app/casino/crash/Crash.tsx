"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MAX_MULTIPLIER, multiplierAt } from "@/modules/casino/crash";
import type { CrashView } from "@/modules/casino/solo";
import ui from "@/ui/controls.module.css";
import { fx, HUES, pointIn } from "@/ui/fx";
import { sfx } from "@/ui/sound";
import { useChange } from "@/ui/useChange";
import { ask, messageOf } from "../api";
import { Bets, Purse, usePurse } from "../Bets";
import { Me } from "../Me";
import styles from "../casino.module.css";
import { showSpoils } from "../spoils";
import { drawSky, SKY_H, SKY_W, type SkyState } from "./sky";

const show = (n: number) => `${n.toFixed(2)}배`;

export function Crash({ start, ...purse }: { start: { current: CrashView | null; recent: { point: number; taken: number }[] }; balance: number }) {
  const [round, setRound] = useState(start.current);
  const [recent, setRecent] = useState(start.recent);
  const [money, setMoney] = usePurse(purse);
  const [bet, setBet] = useState(0);
  const [auto, setAuto] = useState(false);
  const [autoAt, setAutoAt] = useState("2");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null), label = useRef<HTMLParagraphElement>(null);
  /** 이 기기의 시계로 잰 띄운 때와 끝난 때 */
  const clock = useRef({ from: 0, end: 0, rise: 0 });
  const done = useRef<string | null>(null);

  const accept = useCallback(({ view, balance }: { view: CrashView; balance: number }) => {
    if (done.current === view.id) return;
    if (view.done) {
      done.current = view.id;
      clock.current.end = performance.now();
      setRecent((list) => [{ point: view.point, taken: view.taken }, ...list].slice(0, 10));
    } else clock.current = { from: performance.now() - view.elapsed, end: 0, rise: 0 };
    setRound(view);
    setMoney({ balance });
  }, [setMoney]);

  const flying = !!round && !round.done, id = round?.id;
  // 띄우면 바로 결과를 기다리는 요청을 건다. 끊기면 다시 건다.
  useEffect(() => {
    if (!flying || !id) return;
    let stopped = false;
    if (!clock.current.from && !round.done) clock.current.from = performance.now() - round.elapsed;
    const watch = async () => {
      while (!stopped) {
        try {
          const result = await ask<CrashView>("crash", { do: "watch", id });
          if (stopped) return;
          if (result.view.done) { accept(result); return; }
        } catch (e) { if (!stopped) setError(messageOf(e)); }
        await new Promise((r) => setTimeout(r, 1500));
      }
    };
    void watch();
    return () => { stopped = true; };
    // 판이 바뀔 때만 새로 기다린다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flying, id, accept]);

  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const c = clock.current;
      const phase: SkyState["phase"] = !round ? "ready" : !round.done ? "flying" : round.taken ? "taken" : "out";
      if (phase === "flying") c.rise = Math.max(0, now - c.from) / 1000;
      const text = !round ? "1.00배" : round.done ? show(round.taken || round.point) : show(multiplierAt(c.rise * 1000));
      if (label.current && label.current.textContent !== text) label.current.textContent = text;
      drawSky(ctx, { rise: calm ? 0 : c.rise, phase, since: round?.done && c.end ? (calm ? 0 : (now - c.end) / 1000) : 0, time: calm ? 0 : now / 1000 });
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [round]);

  const sky = useRef<HTMLDivElement>(null), passed = useRef(1);
  useChange(round, (now, before) => {
    if (now && now.id !== before?.id) { fx.clear(); sfx("shoot", { pitch: 0.6 }); }
    if (!now || now.id !== before?.id || !now.done || before.done) return;
    if (now.taken) showSpoils(sky.current, { multiplier: now.taken, bet: now.bet, payout: now.payout });
    else { fx.blast(pointIn(sky.current, 0.5, 0.45), 0.9); fx.shake(sky.current, 9, 380); }
  });
  // 오르다가 큰 배수를 지날 때마다 숫자가 튄다.
  useEffect(() => {
    if (!flying) return;
    passed.current = 1;
    let climbed = 0;
    const timer = setInterval(() => {
      const now = multiplierAt(performance.now() - clock.current.from), mark = [2, 3, 5, 10, 20, 30, 50].findLast((m) => now >= m) ?? 1;
      // 오를수록 높고 잦은 소리가 난다.
      const rung = Math.floor(Math.log(Math.max(1, now)) * 9);
      if (rung > climbed) { climbed = rung; sfx("climb", { pitch: Math.min(4, 2 ** (rung / 14)) }); }
      if (mark <= passed.current) return;
      sfx("star", { wait: 0.05 });
      passed.current = mark;
      fx.pop(label.current, 1.3);
      fx.ring(label.current, HUES.gold[1], 60 + mark * 5);
      fx.burst(label.current, { n: Math.min(40, 10 + mark), shape: "star", colors: HUES.gold, speed: 320, size: 3.4, fall: 100 });
    }, 80);
    return () => clearInterval(timer);
  }, [flying, id]);

  const send = async (body: unknown) => {
    setBusy(true);
    setError("");
    try { accept(await ask<CrashView>("crash", body)); } catch (e) { setError(messageOf(e)); } finally { setBusy(false); }
  };
  const target = Math.round(Number(autoAt) * 100) / 100, badAuto = auto && !(target >= 1.1 && target <= MAX_MULTIPLIER);
  return (
    <>
      <Purse {...money} />
      <div className={styles.solo} data-playing>
        <Me />
        <div>
          <div ref={sky} className={styles.sky}>
            <canvas ref={canvas} width={SKY_W} height={SKY_H} aria-hidden="true" />
            <p ref={label} className={styles.multiplier} data-testid="multiplier" data-end={round?.done ? (round.taken ? "taken" : "out") : undefined} aria-hidden="true" />
          </div>
          {recent.length > 0 && <ul className={styles.recent} aria-label="지난 판의 배수">{recent.map((r, i) => <li key={recent.length - i} data-taken={r.taken || undefined}>{show(r.point)}</li>)}</ul>}
        </div>
        <div className={styles.panel}>
          <div className={styles.status} role="status">
            {!round ? <><strong>풍등을 띄워 보세요</strong><p className={styles.note}>포인트를 걸지 않고 연습할 수 있어요.</p></>
              : !round.done ? <><strong>오르는 중</strong><p className={styles.note}>{round.bet ? `${round.bet}포인트를 걸었어요` : "연습 판이에요"}{round.auto ? ` · ${show(round.auto)}에 저절로 받아요` : ""}</p></>
              : round.taken ? <><strong data-good>{show(round.taken)}에 받았어요</strong><p className={styles.note}>{round.bet ? `${round.payout}포인트를 돌려받았어요. ` : ""}불은 {show(round.point)}에 꺼질 참이었어요.</p></>
              : <><strong>{show(round.point)}에 꺼졌어요</strong><p className={styles.note}>{round.bet ? `${round.bet}포인트를 잃었어요.` : "연습이라 잃은 것은 없어요."}</p></>}
          </div>
          {flying ? <button type="button" className={ui.primary} disabled={busy} onClick={() => send({ do: "take", id })}>지금 받기</button>
            : <button type="button" className={ui.primary} disabled={busy || badAuto || bet > money.balance} onClick={() => send({ do: "start", bet, auto: auto ? target : null })}>{bet ? `${bet}포인트 걸고 띄우기` : "연습으로 띄우기"}</button>}
          {error && <p className={ui.error} role="alert">{error}</p>}
          <Bets value={bet} onChange={setBet} {...money} disabled={flying || busy} />
          <fieldset className={styles.auto} disabled={flying || busy}>
            <legend>자동으로 받기</legend>
            <label><input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} /><input type="number" aria-label="자동으로 받을 배수" min={1.1} max={MAX_MULTIPLIER} step={0.1} value={autoAt} onChange={(e) => setAutoAt(e.target.value)} disabled={!auto} />배에서 받기</label>
            {badAuto && <p className={ui.error}>1.1배에서 {MAX_MULTIPLIER}배 사이로 적어 주세요.</p>}
          </fieldset>
        </div>
      </div>
    </>
  );
}
