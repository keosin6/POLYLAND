"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { RAID_LENGTH, RAID_MS, RAID_SLIPS, readPresses, type RaidKey } from "@/modules/casino/raid";
import type { RaidView } from "@/modules/casino/raids";
import { AvatarPreview } from "@/ui/AvatarPreview";
import ui from "@/ui/controls.module.css";
import { fx, HUES, pointIn } from "@/ui/fx";
import { sfx, stair } from "@/ui/sound";
import { useChange } from "@/ui/useChange";
import { messageOf } from "../api";
import { CHASE_H, CHASE_W, createChase } from "./chase";
import styles from "./raid.module.css";

const CODES: Readonly<Record<string, RaidKey>> = { ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right" };
const NAMES: Record<RaidKey, string> = { up: "위", down: "아래", left: "왼쪽", right: "오른쪽" };
const TURN: Record<RaidKey, number> = { up: 0, right: 90, down: 180, left: 270 };
const Arrow = ({ to }: { to: RaidKey }) => <svg viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true" style={{ transform: `rotate(${TURN[to]}deg)` }}><path d="M5 1h2v1h1v1h1v1h1v1h1v2H8v4H4V7H1V5h1V4h1V3h1V2h1z" fill="currentColor" /></svg>;

interface Props {
  first: RaidView; items: readonly string[]; practice?: boolean;
  onStart(): Promise<RaidView>;
  onFinish(pressed: RaidKey[], keys: RaidKey[]): Promise<RaidView>;
  onClose(): void;
}

export function Raid({ first, items, practice = false, onStart, onFinish, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const [raid, setRaid] = useState(first);
  const [pressed, setPressed] = useState<RaidKey[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [left, setLeft] = useState(1);
  /** 그림이 매 장면 읽는 값. 화살표를 누를 때마다 전체를 다시 그리지 않게 한다. */
  const live = useRef({ end: 0, at: 0, sent: false, pressed: [] as RaidKey[] });
  const running = raid.status === "running", read = readPresses(raid.keys, pressed);

  useEffect(() => { dialog.current?.showModal(); }, []);

  const finish = useCallback(async () => {
    live.current.sent = true;
    setBusy(true);
    setError("");
    try { setRaid(await onFinish(live.current.pressed, raid.keys)); } catch (e) { setError(messageOf(e)); } finally { setBusy(false); }
  }, [onFinish, raid.keys]);
  const finishRef = useRef(finish);
  useEffect(() => { finishRef.current = finish; });

  const begin = async () => {
    setBusy(true);
    setError("");
    try { setRaid(await onStart()); } catch (e) { setError(messageOf(e)); } finally { setBusy(false); }
  };

  const press = useCallback((key: RaidKey) => {
    const l = live.current;
    if (l.sent) return;
    l.pressed = [...l.pressed, key];
    setPressed(l.pressed);
    const now = readPresses(raid.keys, l.pressed);
    l.at = now.at;
    if (now.escaped || now.failed) void finishRef.current();
  }, [raid.keys]);

  useEffect(() => {
    if (!running) return;
    live.current.end = performance.now() + raid.leftMs;
    const down = (e: KeyboardEvent) => {
      const key = CODES[e.code];
      if (!key || e.repeat) return;
      e.preventDefault();
      press(key);
    };
    addEventListener("keydown", down);
    return () => removeEventListener("keydown", down);
  }, [running, raid.leftMs, press]);

  // 쫓고 쫓기는 그림과 남은 시간
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    let raf = 0, stopped = false;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    void createChase(ctx, items).then((draw) => {
      if (stopped) return;
      const from = performance.now();
      const frame = (now: number) => {
        const l = live.current;
        raf = requestAnimationFrame(frame);
        const time = running ? Math.max(0, (l.end - now) / RAID_MS) : 1;
        if (running) setLeft(Math.ceil(time * 40) / 40);
        draw({ time: calm ? 0 : (now - from) / 1000, moving: running, lead: running ? l.at / RAID_LENGTH - (1 - time) : raid.status === "escaped" ? 1 : 0 });
        if (running && time <= 0 && !l.sent) void finishRef.current();
      };
      raf = requestAnimationFrame(frame);
    });
    return () => { stopped = true; cancelAnimationFrame(raf); };
  }, [items, running, raid.status]);

  const keys = useRef<HTMLOListElement>(null);
  useChange(read, (now, before) => {
    if (!running) return;
    if (now.at > before.at) { sfx("good", { pitch: stair(now.at / 2) }); const key = keys.current?.children[now.at - 1]; fx.burst(key, { n: 12, shape: "star", colors: HUES.gold, speed: 280, size: 3.2, life: 0.5 }); fx.ring(key, HUES.gold[1], 46); fx.pop(key, 1.25); }
    if (now.slips > before.slips) { sfx("thud"); sfx("wrong"); fx.shake(dialog.current, 12, 360); fx.flash(canvas.current, HUES.bad[1]); fx.word(canvas.current, "넘어졌다!", { size: 36, color: "#ffb79a", life: 800 }); }
  });
  useEffect(() => { if (raid.status === "called") sfx("siren"); }, [raid.status]);
  useChange(raid.status, (now) => {
    if (now === "running") { sfx("go"); fx.word(canvas.current, "달려!", { size: 52, life: 700 }); fx.puff(pointIn(canvas.current, 0.5, 0.85), 14); }
    if (now === "escaped") { fx.cheer(dialog.current, 3); fx.word(pointIn(dialog.current, 0.5, 0.3), "따돌렸다!", { size: 52, life: 1500 }); }
    if (now === "caught") { sfx("caught"); sfx("lose", { wait: 0.45 }); fx.shake(dialog.current, 14, 520); fx.burst(pointIn(dialog.current, 0.5, 0.35), { n: 30, colors: HUES.smoke, shape: "smoke", speed: 300, size: 9, fall: -30, life: 0.9 }); fx.word(pointIn(dialog.current, 0.5, 0.3), "철컹!", { size: 56, color: "#c4c2da", life: 1400 }); }
  });

  const over = raid.status === "escaped" || raid.status === "caught";
  return (
    <dialog ref={dialog} className={styles.raid} data-status={raid.status} aria-labelledby="raid-title" onCancel={(e) => { e.preventDefault(); if (over || practice) onClose(); }}>
      <h2 id="raid-title">{raid.status === "called" ? "경찰이 출동했다!" : running ? "도망쳐!" : raid.status === "escaped" ? "무사히 따돌렸어요" : "잡혔어요!"}</h2>
      {raid.status === "caught" ? (
        <div className={styles.cell}><AvatarPreview items={items} scale={4} /><span aria-hidden="true" /></div>
      ) : <canvas ref={canvas} className={styles.chase} width={CHASE_W} height={CHASE_H} aria-hidden="true" />}

      {raid.status === "called" && (
        <>
          <p>{practice ? "연습이라 잡혀도 벌금이 없어요. " : ""}누르는 순간부터 {RAID_MS / 1000}초 안에 화살표 {RAID_LENGTH}개를 차례대로 누르면 도망칠 수 있어요. 잘못 누르는 것은 {RAID_SLIPS}번까지 괜찮아요.</p>
          {!practice && <p className={styles.fine}>잡히면 벌금 <b>{raid.fine}포인트</b></p>}
          <button type="button" autoFocus className={ui.primary} disabled={busy} onClick={begin}>도망치기!</button>
        </>
      )}
      {running && (
        <>
          <div className={styles.time} role="timer" aria-label="남은 시간"><i style={{ width: `${left * 100}%` }} /></div>
          <ol ref={keys} className={styles.keys} aria-label="누를 화살표">{raid.keys.map((key, i) => <li key={i} data-key={key} data-state={i < read.at ? "done" : i === read.at ? "now" : undefined} aria-label={NAMES[key]} aria-current={i === read.at || undefined}><Arrow to={key} /></li>)}</ol>
          <p className={styles.slip} role="status">{read.slips ? "한 번 넘어졌어요. 더 틀리면 잡혀요!" : "\u00a0"}</p>
          <div className={styles.pad} role="group" aria-label="화살표">
            {(["up", "left", "down", "right"] as const).map((key) => <button key={key} type="button" style={{ gridArea: { up: "1 / 2", left: "2 / 1", down: "2 / 2", right: "2 / 3" }[key] }} aria-label={NAMES[key]} onPointerDown={(e) => { e.preventDefault(); press(key); }} onClick={(e) => { if (e.detail === 0) press(key); }}><Arrow to={key} /></button>)}
          </div>
        </>
      )}
      {over && (
        <>
          <p>{raid.status === "escaped" ? "골목으로 사라졌어요. 한동안은 조용할 거예요." : practice ? "연습이라 벌금은 없어요. 다시 해 보세요." : raid.fine ? <>유치장에서 하룻밤을 보내고 벌금 <b>{raid.fine}포인트</b>를 냈어요. 오늘은 더 오지 않아요.</> : "가진 포인트가 없어서 훈방됐어요. 오늘은 더 오지 않아요."}</p>
          <button type="button" autoFocus className={ui.primary} onClick={onClose}>{raid.status === "escaped" ? "돌아가기" : "풀려나기"}</button>
        </>
      )}
      {error && <p className={ui.error} role="alert">{error} {running && <button type="button" className={ui.secondary} disabled={busy} onClick={() => void finish()}>다시 보내기</button>}</p>}
    </dialog>
  );
}
