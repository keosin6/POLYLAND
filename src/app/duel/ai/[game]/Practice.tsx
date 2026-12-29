"use client";

import { useEffect, useRef, useState } from "react";
import { findDuel, RULES, type AnyState, type DuelGameId } from "@/modules/duel/games";
import { SETUPS } from "@/modules/duel/janggi";
import type { Level, Side } from "@/modules/duel/types";
import ui from "@/ui/controls.module.css";
import { fx, pointIn } from "@/ui/fx";
import { sfx } from "@/ui/sound";
import { useChange } from "@/ui/useChange";
import type { Question } from "../../ai.worker";
import { BOARDS } from "../../boards";
import styles from "../../duel.module.css";
import { Player } from "../../Player";
import { SetupPick } from "../../SetupPick";

const LEVELS: readonly [Level, string][] = [["easy", "쉬움"], ["normal", "보통"], ["hard", "어려움"]];
const ORDERS: readonly [Side | null, string][] = [[0, "먼저"], [1, "나중"], [null, "아무나"]];
/** 너무 빨리 두면 무엇을 두었는지 보기 어렵다. 알까기는 돌이 멈출 때까지 기다린다. */
const PAUSE = (game: DuelGameId) => (game === "alkkagi" ? 2300 : 650);

/** 브라우저 안에서만 두는 대결. 서버에는 아무것도 묻지 않는다. */
export function Practice({ game, items }: { game: DuelGameId; items: string[] }) {
  const { sides } = findDuel(game)!, rules = RULES[game], Board = BOARDS[game];
  const [level, setLevel] = useState<Level>("normal"), [order, setOrder] = useState<Side | null>(null), [setup, setSetup] = useState("inner");
  const [play, setPlay] = useState<{ me: Side; past: AnyState[]; resigned: boolean } | null>(null);
  const worker = useRef<Worker | null>(null), asked = useRef(0);
  useEffect(() => { const w = new Worker(new URL("../../ai.worker.ts", import.meta.url), { type: "module" }); worker.current = w; return () => w.terminate(); }, []);

  const state = play?.past.at(-1), result = !state || !play ? null : play.resigned ? { winner: play.me ? 0 : 1, reason: "기권" } : rules.result(state);
  // 알까기는 돌이 모두 멈춘 뒤에 승부를 알린다.
  const [settled, setSettled] = useState(0), ended = !!result && (!("shots" in state!) || state.shots === settled);
  const duel = useRef<HTMLDivElement>(null);
  // 결과는 그릴 때마다 새로 만들어지므로 끝난 순간만 본다.
  useChange(ended, (over) => {
    if (!over || !result || !play) return;
    if (result.winner === play.me) { fx.cheer(duel.current, 3); fx.word(pointIn(duel.current, 0.5, 0.3), "이겼다!", { size: 58, life: 1800, wait: 0.5 }); }
    else if (result.winner !== null) { sfx("lose"); fx.shake(duel.current, 6, 320); }
  });
  const waiting = !!play && !result && state!.turn !== play.me;
  useEffect(() => {
    const w = worker.current;
    if (!waiting || !state || !w) return;
    const id = ++asked.current, start = performance.now();
    let timer: ReturnType<typeof setTimeout>;
    const answer = ({ data }: MessageEvent<{ id: number; move: unknown }>) => {
      if (data.id !== id) return;
      timer = setTimeout(() => setPlay((p) => p && p.past.at(-1) === state ? { ...p, past: [...p.past, rules.play(state, rules.accept(state, data.move))] } : p), Math.max(0, PAUSE(game) - (performance.now() - start)));
    };
    w.addEventListener("message", answer);
    w.postMessage({ id, game, state, level } satisfies Question);
    return () => { w.removeEventListener("message", answer); clearTimeout(timer); };
  }, [waiting, state, game, level, rules]);

  const start = () => {
    const me = order ?? (Math.random() < 0.5 ? 0 : 1), foe = SETUPS[Math.floor(Math.random() * SETUPS.length)]!.id;
    setPlay({ me, past: [rules.start(me ? [foe, setup] : [setup, foe])], resigned: false });
  };
  if (!play || !state) return (
    <div className={styles.options}>
      <p>얼마나 센 상대와 둘까요?</p>
      <div role="group" aria-label="난이도">{LEVELS.map(([id, name]) => <button key={id} type="button" aria-pressed={level === id} onClick={() => setLevel(id)}>{name}</button>)}</div>
      <p>누가 먼저 둘까요?</p>
      <div role="group" aria-label="순서">{ORDERS.map(([id, name]) => <button key={name} type="button" aria-pressed={order === id} onClick={() => setOrder(id)}>{id === null ? name : `내가 ${name}`}</button>)}</div>
      {game === "janggi" && <SetupPick value={setup} onChange={setSetup} />}
      <button type="button" className={ui.primary} onClick={start}>시작</button>
    </div>
  );
  const tally = rules.tally(state), foe: Side = play.me ? 0 : 1, turn = result ? null : state.turn;
  // 내 차례였던 가장 가까운 앞 모습
  const back = play.past.findLastIndex((s, i) => i < play.past.length - 1 && s.turn === play.me);
  return (
    <div ref={duel} className={styles.duel} data-playing={!result || undefined}>
      <div className={styles.board}><Board state={state} side={play.me} active={!result && !waiting} onSettled={setSettled} onMove={(raw) => { const move = rules.accept(state, raw); if (move !== null) setPlay({ ...play, past: [...play.past, rules.play(state, move)] }); }} /></div>
      <div className={styles.side}>
        <Player name={`AI ${LEVELS.find(([id]) => id === level)![1]}`} color={sides[foe]} tally={tally[foe]} active={turn === foe} />
        <p className={styles.status} role="status" data-mine={turn === play.me || undefined}>{result && !ended ? "돌이 굴러가고 있어요" : result ? `${result.winner === null ? "비겼어요." : result.winner === play.me ? "이겼어요!" : "졌어요."} ${result.reason}` : waiting ? "AI가 생각하고 있어요" : "내 차례예요"}</p>
        <Player name="나" items={items} color={sides[play.me]} tally={tally[play.me]} active={turn === play.me} />
        <div className={styles.actions}>
          {result && <button type="button" className={ui.primary} onClick={start}>한 판 더</button>}
          {result ? <button type="button" className={ui.secondary} onClick={() => setPlay(null)}>난이도 바꾸기</button> : <button type="button" className={ui.secondary} onClick={() => setPlay({ ...play, resigned: true })}>기권</button>}
          {back >= 0 && !play.resigned && <button type="button" className={ui.secondary} disabled={waiting} onClick={() => setPlay({ ...play, past: play.past.slice(0, back + 1) })}>한 수 무르기</button>}
        </div>
      </div>
    </div>
  );
}
