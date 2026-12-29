"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "@/games/api";
import { PIECE_COUNTS, TEAM_COUNTS, TEAMS } from "@/modules/yut/config";
import type { RoomAction, YutEvent } from "@/modules/yut/room";
import type { RoomNews } from "@/modules/yut/rooms";
import { DONE, THROW_NAMES, WAIT, type Option, type Sticks as Four, type Throw } from "@/modules/yut/rules";
import type { YutReply } from "@/app/api/yut/[room]/route";
import { fx, pointIn } from "@/ui/fx";
import { sfx } from "@/ui/sound";
import { useChange } from "@/ui/useChange";
import { AvatarPreview } from "@/ui/AvatarPreview";
import ui from "@/ui/controls.module.css";
import { Pixels } from "@/ui/Pixels";
import { HORSE, horseColors } from "../art";
import styles from "../yut.module.css";
import { Board, spotOf } from "./Board";
import { Sticks } from "./Sticks";

/** 몇이서 할 때와 여럿이 모였을 때 소식을 묻는 간격. 무료 서버의 요청 한도를 아끼려고 다르게 둔다. */
const FEW = 8, FEW_MS = 2000, MANY_MS = 3000;
/** 밀린 장면이 이보다 많으면 앞은 건너뛴다. */
const MAX_SCENES = 6;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const messageOf = (e: unknown) => (e instanceof Error ? e.message : "문제가 생겼어요. 잠시 뒤 다시 시도해 주세요.");

async function ask(room: string, body: unknown): Promise<RoomNews> {
  let response: Response;
  try { response = await fetch(`/api/yut/${room}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }); } catch { throw new ApiError("network"); }
  const data = (await response.json().catch(() => null)) as YutReply | null;
  if (response.status === 401) throw new ApiError("signed_out");
  if (!response.ok || !data) throw new ApiError("server_error");
  if (!data.ok) throw new Error(data.message);
  return data.news;
}

/** 잇달아 일어난 일을 한 장면씩 보여 준다. */
function useScenes(start: { board: number[][]; log: YutEvent[] }) {
  const [board, setBoard] = useState(start.board);
  const [scene, setScene] = useState<YutEvent | null>(start.log.at(-1) ?? null);
  const [sticks, setSticks] = useState(() => { const last = start.log.findLast((e) => e.kind === "throw"); return { four: (last?.sticks ?? [true, false, true, false]) as Four, value: (last?.value ?? null) as Throw | null, rolling: false }; });
  const [playing, setPlaying] = useState(false);
  const r = useRef({ seen: start.log.at(-1)?.id ?? 0, queue: [] as YutEvent[], final: start.board, running: false, gone: false });
  useEffect(() => { const now = r.current; now.gone = false; return () => { now.gone = true; }; }, []);

  const feed = useCallback(async (next: { board: number[][]; log: YutEvent[] }) => {
    const now = r.current, fresh = next.log.filter((e) => e.id > now.seen);
    now.final = next.board;
    now.seen = next.log.at(-1)?.id ?? now.seen;
    now.queue = [...now.queue, ...fresh].slice(-MAX_SCENES);
    if (now.running) return;
    if (!now.queue.length) { setBoard(next.board); return; }
    now.running = true;
    setPlaying(true);
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!next.board.length || fresh.length === next.log.length) setBoard((old) => (old.length === next.board.length ? old : next.board));
    while (now.queue.length && !now.gone) {
      const e = now.queue.shift()!;
      setScene(e);
      if (e.kind === "throw") {
        if (!calm) { setSticks({ four: e.sticks, value: null, rolling: true }); await sleep(750); }
        setSticks({ four: e.sticks, value: e.value, rolling: false });
        await sleep(850);
      } else if (e.kind === "move") {
        for (const at of calm ? e.path.slice(-1) : e.path) { setBoard((old) => old.map((side, t) => (t === e.team ? side.map((p, i) => (e.pieces.includes(i) ? at : p)) : side))); await sleep(190); }
        if (e.caught.length) setBoard((old) => old.map((side, t) => side.map((p, i) => (e.caught.some(([a, b]) => a === t && b === i) ? WAIT : p))));
        await sleep(e.caught.length ? 700 : 250);
      } else await sleep(900);
    }
    now.running = false;
    if (now.gone) return;
    setBoard(now.final);
    setPlaying(false);
  }, []);
  return { board, scene, sticks, playing, feed };
}

function tell(e: YutEvent): string {
  const who = e.auto ? `${e.name} 대신` : e.name;
  if (e.kind === "throw") return `${who} ${THROW_NAMES[e.value]}!${e.value >= 4 ? " 한 번 더 던져요" : ""}`;
  if (e.kind === "rest") return `${TEAMS[e.team]!.name}은 뒤로 갈 말이 없어 쉬어요`;
  const teams = [...new Set(e.caught.map(([t]) => TEAMS[t]!.name))].join(", ");
  return e.caught.length ? `${who} ${teams} 말을 잡았어요! 한 번 더 던져요` : e.path.at(-1) === DONE ? `${who} 말 ${e.pieces.length}개를 냈어요!` : `${who} ${THROW_NAMES[e.value]}로 옮겼어요`;
}
function describe(o: Option, board: readonly (readonly number[])[], team: number): string {
  const end = o.path.at(-1), waiting = board[team]![o.piece] === WAIT;
  return `${waiting ? "새 말 내기" : o.pieces.length > 1 ? `업은 말 ${o.pieces.length}개 옮기기` : "말 옮기기"}${end === DONE ? ", 나기!" : o.caught.length ? ", 잡기!" : o.joins ? ", 업기" : end === 5 || end === 10 || end === 23 ? ", 지름길" : ""}`;
}

export function Yard({ id, me, items, leads, start }: { id: string; me: string; /** 내 모습 */ items: string[]; leads: boolean; start: RoomNews }) {
  const [view, setView] = useState(start.view!);
  const [members, setMembers] = useState(start.members!);
  const [left, setLeft] = useState(Math.ceil(start.left / 1000));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [chosen, setChosen] = useState<Throw | null>(null);
  const known = useRef({ step: start.step, roster: start.roster, event: start.view!.event, until: 0 });
  const { board, scene, sticks, playing, feed } = useScenes(start.view!);

  const send = useCallback(async (action: { kind: "look" } | RoomAction) => {
    const news = await ask(id, { ...action, event: known.current.event, step: known.current.step, roster: known.current.roster });
    // 늦게 도착한 옛 소식은 버린다.
    if (news.step < known.current.step) return;
    known.current = { step: news.step, roster: Math.max(news.roster, known.current.roster), event: news.view?.event ?? known.current.event, until: performance.now() + news.left };
    setLeft(Math.ceil(news.left / 1000));
    if (news.members) setMembers(news.members);
    if (news.view) { setView(news.view); setChosen(null); void feed(news.view); }
  }, [id, feed]);

  const mine = members.find((m) => m.id === me), gap = members.length > FEW ? MANY_MS : FEW_MS, inPlay = view.phase === "play";
  const joined = !!mine;
  useEffect(() => {
    let stopped = false, timer: ReturnType<typeof setTimeout>;
    const next = () => { if (!stopped) timer = setTimeout(poll, gap); };
    const poll = async () => {
      // 구경만 하는 창이 가려져 있으면 묻지 않는다.
      if (joined || !document.hidden) try { await send({ kind: "look" }); if (!stopped) setError(""); } catch (e) { if (!stopped) setError(messageOf(e)); }
      next();
    };
    next();
    return () => { stopped = true; clearTimeout(timer); };
  }, [send, gap, joined]);
  useEffect(() => {
    if (!known.current.until) known.current.until = performance.now() + start.left;
    const timer = setInterval(() => setLeft(Math.max(0, Math.ceil((known.current.until - performance.now()) / 1000))), 500);
    return () => clearInterval(timer);
  }, [start.left]);

  const myTurn = inPlay && view.actor === me && !playing;
  // 다른 창을 보고 있어도 차례를 알 수 있게 창 제목을 바꾼다.
  useEffect(() => {
    if (!myTurn) return;
    const before = document.title;
    document.title = "내 차례예요! 윷놀이";
    return () => { document.title = before; };
  }, [myTurn]);

  const run = async (action: RoomAction) => {
    setBusy(true);
    setError("");
    try { await send(action); } catch (e) { setError(messageOf(e)); } finally { setBusy(false); }
  };
  const lead = view.host === me || leads, locked = busy || playing;
  const kinds = [...new Set(view.rolls)], roll = chosen !== null && kinds.includes(chosen) ? chosen : (view.options[0]?.roll ?? null);
  const options = myTurn && view.stage === "move" ? view.options.filter((o) => o.roll === roll) : [];
  const move = (o: Option) => { if (!locked) void run({ kind: "move", piece: o.piece, roll: o.roll }); };
  const status = playing && scene ? tell(scene)
    : view.phase === "over" ? `${TEAMS[view.winner!]!.name}이 이겼어요!`
    : !inPlay ? (members.length ? "편이 정해지면 시작해요" : "편에 들면 시작할 수 있어요")
    : myTurn ? (view.stage === "throw" ? `내 차례예요! 윷을 던져 주세요. ${left}초` : `어느 말을 옮길까요? ${left}초`)
    : view.actor ? `${view.actorName}의 차례예요. ${left}초` : `${TEAMS[view.turn]!.name}은 컴퓨터가 하고 있어요`;
  // 장면을 보여 주는 동안에는 다음 차례가 아니라 그 장면의 편과 사람을 보인다.
  const lit = playing && scene ? scene.team : view.phase === "over" ? view.winner! : inPlay ? view.turn : null;
  const face = playing && scene?.name !== view.actorName ? [] : view.face;
  const mineNow = playing && scene ? scene.name === mine?.name : view.actor === me;
  const shown = board.length === view.teams ? board : view.board;

  const yard = useRef<HTMLDivElement>(null);
  const spot = (at: number) => { const [x, y] = spotOf(at); return pointIn(yard.current?.querySelector(`.${styles.board}`), x / 240, y / 240); };
  // 윷가락이 떨어져 결과가 보이는 순간
  useChange(sticks, (now, before) => {
    const mat = yard.current?.querySelector(`.${styles.sticks}`);
    if (now.rolling && !before.rolling) sfx("puff", { pitch: 1.6 });
    if (now.rolling || !before.rolling || now.value === null || !mat) return;
    sfx("sticks");
    fx.puff(pointIn(mat, 0.5, 0.8), 10);
    if (now.value >= 4) { fx.cheer(mat, now.value === 5 ? 3 : 2); fx.shake(mat, 8, 300); }
    fx.word(mat, `${THROW_NAMES[now.value]}!`, { size: now.value >= 4 ? 64 : 38, color: now.value === -1 ? "#c4c2da" : undefined, life: now.value >= 4 ? 1400 : 800 });
  });
  // 말이 한 칸 옮길 때마다, 잡을 때, 났을 때
  useChange(board, (now, before) => {
    if (!playing || scene?.kind !== "move") return;
    const colors = [TEAMS[scene.team]!.light, TEAMS[scene.team]!.color, "#fff4cf"];
    now.forEach((side, t) => {
      const i = side.findIndex((at, k) => at !== before[t]?.[k]);
      if (i < 0) return;
      const at = side[i]!, old = before[t]![i]!;
      if (t !== scene.team) {
        if (at !== WAIT) return;
        fx.blast(spot(old), 0.8);
        fx.burst(spot(old), { n: 20, colors: [TEAMS[t]!.light, TEAMS[t]!.color], speed: 420, size: 4, life: 0.9 });
        fx.shake(yard.current?.querySelector(`.${styles.board}`), 10, 380);
        fx.word(spot(old), "잡았다!", { size: 48, color: "#ffc566", life: 1300 });
      } else if (at === DONE) { const home = spot(old === WAIT || old === DONE ? 20 : old); fx.cheer(yard.current?.querySelector(`.${styles.board}`), 2); fx.burst(home, { n: 26, shape: "star", colors, speed: 380, size: 4, life: 1 }); fx.word(home, "났다!", { size: 48, life: 1300 }); }
      else if (at !== WAIT) { sfx("hop"); fx.burst(spot(at), { n: 6, colors, speed: 160, size: 2.8, life: 0.35 }); fx.ring(spot(at), colors[0], 34, { life: 0.3 }); }
    });
  });
  useChange(view.phase === "over" && !playing, (won) => {
    if (!won) return;
    const ours = !mine || mine.team === view.winner;
    fx.cheer(yard.current, ours ? 3 : 1);
    fx.word(pointIn(yard.current, 0.5, 0.35), `${TEAMS[view.winner!]!.name} 승리!`, { size: 56, life: 2200 });
  });

  return (
    <div ref={yard} className={styles.yard} data-playing={(joined && inPlay) || undefined}>
      <div className={styles.play}>
        <Board board={shown} options={locked ? [] : options} team={view.turn} onPick={move} />
        <div className={styles.side}>
          <div className={styles.now} style={{ "--team": lit === null ? "#4a578a" : TEAMS[lit]!.color } as React.CSSProperties}>
            <span className={styles.face}><AvatarPreview items={items} scale={2} scenery animated /></span>
            <p role="status" data-mine={myTurn || undefined}>{status}</p>
            {/* 다른 사람의 차례에는 그 사람도 함께 보인다. */}
            {face.length > 0 && !mineNow && <span className={styles.face}><AvatarPreview items={face} scale={2} scenery animated /></span>}
          </div>
          {inPlay && <Sticks sticks={sticks.four} value={sticks.value} rolling={sticks.rolling} />}
          {view.phase === "over" && !playing && <div className={styles.won}>{Array.from({ length: view.size }, (_, i) => <Pixels key={i} rows={HORSE} size={56} colors={horseColors(TEAMS[view.winner!]!)} />)}</div>}
          {myTurn && view.stage === "throw" && <button type="button" className={`${ui.primary} ${styles.throw}`} disabled={locked} onClick={() => run({ kind: "throw" })}>윷 던지기</button>}
          {inPlay && view.rolls.length > 0 && !playing && (
            <div className={styles.rolls} role="group" aria-label="던져 놓은 윷">
              {view.rolls.map((r, i) => (myTurn && view.stage === "move" && kinds.length > 1 ? <button key={i} type="button" aria-pressed={r === roll} onClick={() => setChosen(r)}>{THROW_NAMES[r]}</button> : <span key={i}>{THROW_NAMES[r]}</span>))}
            </div>
          )}
          {options.length > 0 && <div className={styles.options}>{options.map((o) => <button key={o.piece} type="button" className={ui.primary} disabled={locked} onClick={() => move(o)}>{describe(o, view.board, view.turn)}</button>)}</div>}
          {view.resting.includes(me) && <button type="button" className={ui.primary} disabled={busy} onClick={() => run({ kind: "back" })}>돌아왔어요, 다시 할래요</button>}
          {error && <p className={ui.error} role="alert">{error}</p>}
          {!inPlay && lead && members.length > 0 && (
            <div className={styles.setup}>
              <button type="button" className={ui.primary} disabled={locked} onClick={() => run({ kind: "start" })}>{view.phase === "over" ? "한 판 더 하기" : "윷놀이 시작"}</button>
              <div role="group" aria-label="편의 수">{TEAM_COUNTS.map((n) => <button key={n} type="button" aria-pressed={view.teams === n} disabled={locked} onClick={() => run({ kind: "setup", teams: n, size: view.size })}>{n}편</button>)}</div>
              <div role="group" aria-label="말의 수">{PIECE_COUNTS.map((n) => <button key={n} type="button" aria-pressed={view.size === n} disabled={locked} onClick={() => run({ kind: "setup", teams: view.teams, size: n })}>말 {n}개</button>)}</div>
              {members.length > 2 && <button type="button" className={ui.secondary} disabled={locked} onClick={() => run({ kind: "shuffle" })}>편 다시 섞기</button>}
            </div>
          )}
          {!inPlay && !lead && joined && <p className={styles.note}>{members.find((m) => m.id === view.host)?.name ?? "먼저 온 사람"}님이 시작하면 함께 해요.</p>}
        </div>
      </div>
      <ul className={styles.teams} data-count={view.teams}>
        {TEAMS.slice(0, view.teams).map((team, t) => {
          const people = members.filter((m) => m.team === t), side = shown[t];
          return (
            <li key={team.name} style={{ "--team": team.color, "--light": team.light } as React.CSSProperties} data-turn={(inPlay && lit === t) || undefined} aria-label={team.name}>
              <header>
                <h2>{team.name}</h2>
                {mine?.team !== t && !(joined && inPlay) && <button type="button" disabled={busy} onClick={() => run({ kind: "join", team: t })}>{joined ? "옮기기" : "들어가기"}</button>}
              </header>
              {side && <p className={styles.tally}>{side.map((at, i) => <span key={i} data-state={at === DONE ? "done" : at === WAIT ? undefined : "out"}><Pixels rows={HORSE} size={28} colors={horseColors(team)} /></span>)}<b>{side.filter((at) => at === DONE).length} / {view.size} 났어요</b></p>}
              <p className={styles.names}>{people.length ? people.map((m) => <span key={m.id} data-me={m.id === me || undefined} data-now={(inPlay && m.id === view.actor) || undefined} data-rest={view.resting.includes(m.id) || undefined}>{m.name}</span>) : "사람이 없으면 컴퓨터가 해요"}</p>
            </li>
          );
        })}
      </ul>
      <div className={styles.foot}>
        {!joined && <button type="button" className={ui.primary} disabled={busy} onClick={() => run({ kind: "join", team: null })}>사람이 적은 편에 들어가기</button>}
        {joined && <button type="button" className={ui.secondary} disabled={busy} onClick={() => run({ kind: "leave" })}>편에서 나가기</button>}
        {inPlay && lead && <button type="button" className={ui.secondary} disabled={busy} onClick={() => { if (confirm("지금 판을 그만둘까요? 모두에게 끝나요.")) void run({ kind: "stop" }); }}>판 그만두기</button>}
        <p className={styles.note}>{joined ? "다른 화면으로 가면 1분쯤 뒤에 차례를 건너뛰어요." : "편에 들지 않아도 구경할 수 있어요."}</p>
      </div>
    </div>
  );
}
