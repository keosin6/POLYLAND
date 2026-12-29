"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { DuelNews } from "@/modules/duel/duels";
import { findDuel, RULES } from "@/modules/duel/games";
import { stakeText, swap, type DuelAction } from "@/modules/duel/room";
import type { Side } from "@/modules/duel/types";
import ui from "@/ui/controls.module.css";
import { fx, pointIn } from "@/ui/fx";
import { sfx } from "@/ui/sound";
import { useChange } from "@/ui/useChange";
import { askDuel, messageOf } from "../api";
import { BOARDS } from "../boards";
import styles from "../duel.module.css";
import { Player } from "../Player";
import { SetupPick } from "../SetupPick";

/** 상대의 수를 기다릴 때는 자주, 내 차례이거나 구경할 때는 드물게 묻는다. */
const WAIT_MS = 2000, CALM_MS = 5000;

/** 알까기에서 지금까지 튕긴 수. 다른 놀이는 언제나 0 */
const shotsOf = (game: object | null) => (game && "shots" in game ? (game.shots as number) : 0);

export function Duel({ id, me, start }: { id: string; me: string; start: DuelNews }) {
  const router = useRouter();
  const [view, setView] = useState(start.view!), [left, setLeft] = useState(Math.ceil(start.left / 1000));
  const [busy, setBusy] = useState(false), [error, setError] = useState(""), [setup, setSetup] = useState("inner");
  const known = useRef({ step: start.step, until: 0 });
  const send = useCallback(async (action: { kind: "look" } | DuelAction) => {
    const news = await askDuel(id, known.current.step, action);
    // 늦게 도착한 옛 소식은 버린다.
    if (news.step < known.current.step) return;
    known.current = { step: news.step, until: performance.now() + news.left };
    setLeft(Math.ceil(news.left / 1000));
    if (news.view) setView(news.view);
  }, [id]);

  const { stake, gameId, phase, seats, first, game } = view, { sides } = findDuel(gameId)!, rules = RULES[gameId], Board = BOARDS[gameId];
  const seat: Side | null = seats[0]?.id === me ? 0 : seats[1]?.id === me ? 1 : null, turn = phase === "play" ? swap(view, game!.turn) : null;
  const myTurn = seat !== null && turn === seat, gap = seat !== null && !myTurn && phase !== "over" ? WAIT_MS : CALM_MS, seated = seat !== null;
  useEffect(() => {
    let stopped = false, timer: ReturnType<typeof setTimeout>;
    const next = () => { if (!stopped) timer = setTimeout(poll, gap); };
    const poll = async () => {
      if (seated || !document.hidden) try { await send({ kind: "look" }); if (!stopped) setError(""); } catch (e) { if (!stopped) setError(messageOf(e)); }
      next();
    };
    next();
    return () => { stopped = true; clearTimeout(timer); };
  }, [send, gap, seated]);
  useEffect(() => {
    if (!known.current.until) known.current.until = performance.now() + start.left;
    const timer = setInterval(() => setLeft(Math.max(0, Math.ceil((known.current.until - performance.now()) / 1000))), 500);
    return () => clearInterval(timer);
  }, [start.left]);
  // 다른 창을 보고 있어도 상대가 왔거나 내 차례인 것을 알 수 있게 창 제목을 바꾼다.
  useEffect(() => {
    if (!myTurn) return;
    // 보고 있으면 두는 소리로 충분하다.
    if (document.hidden) sfx("turn", { always: true });
    const before = document.title;
    document.title = "내 차례예요! 대결";
    return () => { document.title = before; };
  }, [myTurn]);

  const run = async (action: DuelAction) => {
    setBusy(true);
    setError("");
    try { if (action.kind === "leave") { await askDuel(id, -1, action); router.push("/duel"); return; } await send(action); } catch (e) { setError(messageOf(e)); }
    setBusy(false);
  };
  const [idle] = useState(() => rules.start()), shown = game ?? idle, tally = game ? rules.tally(game) : null;
  // 아래쪽이 나, 구경할 때는 먼저 두는 사람
  const low: Side = seat ?? first, high: Side = low ? 0 : 1;
  const card = (n: Side) => { const p = seats[n], s = swap(view, n); return p ? <Player key={n} name={n === seat ? `${p.name} (나)` : p.name} items={p.items} color={game ? sides[s] : undefined} tally={tally?.[s]} active={turn === n} left={left} /> : <Player key={n} name={phase === "over" ? "상대가 나갔어요" : "상대를 기다리는 중"} active={false} />; };
  const { result, offer, again } = view;
  // 알까기는 돌이 모두 멈춘 뒤에 승부를 알린다.
  const [settled, setSettled] = useState(() => shotsOf(start.view!.game)), ended = phase === "over" && shotsOf(game) === settled;
  const duel = useRef<HTMLDivElement>(null);
  useChange(ended, () => {
    const now = ended ? result : null;
    if (!now) return;
    const won = now.winner === seat;
    if (won || (!seated && now.winner !== null)) { fx.cheer(duel.current, 3); fx.word(pointIn(duel.current, 0.5, 0.3), won ? "이겼다!" : "승부가 났어요!", { size: 58, life: 1800, wait: 0.5 }); }
    else if (now.winner !== null) { sfx("lose"); fx.shake(duel.current, 6, 320); }
  });
  // 건 포인트가 있으면 이긴 사람에게 동전이 쏟아진다.
  useChange(ended, (now) => { if (now && stake && seat !== null && result?.winner === seat) fx.coins(pointIn(duel.current, 0.5, 0.5), 30, 0.3); });
  const status = phase === "wait" ? (seated ? "상대가 오면 바로 시작해요" : "상대를 기다리는 방이에요")
    : phase === "over" ? !ended ? "돌이 굴러가고 있어요" : `${result!.winner === null ? "비겼어요." : seated ? (result!.winner === seat ? "이겼어요!" : "졌어요.") : `${seats[result!.winner]?.name ?? "먼저 나간 사람"}님이 이겼어요.`} ${result!.reason}${stake && result!.winner !== null && seated ? `, ${result!.winner === seat ? "+" : "-"}${stake}포인트` : ""}`
    : myTurn ? "내 차례예요" : `${seats[turn!]?.name ?? "상대"}님의 차례예요`;
  return (
    <div ref={duel} className={styles.duel} data-playing={(seated && phase === "play") || undefined}>
      <div className={styles.board} data-idle={!game || undefined}><Board state={shown} side={seat === null ? null : swap(view, seat)} active={myTurn && !busy} onSettled={setSettled} onMove={(move) => void run({ kind: "move", moves: view.moves, move })} /></div>
      <div className={styles.side}>
        <p className={styles.pot}>{stake ? `${stakeText(stake)}씩 건 대결` : "포인트를 걸지 않는 대결"}</p>
        {card(high)}
        <p className={styles.status} role="status" data-mine={myTurn || undefined}>{status}</p>
        {card(low)}
        {error && <p className={ui.error} role="alert">{error}</p>}
        {phase === "play" && seated && offer === (seat ? 0 : 1) && <p className={styles.offer}>상대가 비기자고 해요. 그냥 두면 거절이에요.</p>}
        {phase === "over" && seated && again[seat ? 0 : 1] && !again[seat!] && <p className={styles.offer}>상대가 한 판 더 하자고 해요.</p>}
        {phase === "over" && seated && gameId === "janggi" && !again[seat!] && <SetupPick value={setup} onChange={setSetup} />}
        <div className={styles.actions}>
          {phase === "over" && seated && <button type="button" className={ui.primary} disabled={busy || again[seat!]} onClick={() => run({ kind: "again", setup })}>{again[seat!] ? "상대의 답을 기다려요" : seats[seat ? 0 : 1] ? (stake ? `한 판 더 (${stake}포인트)` : "한 판 더") : "새 상대 기다리기"}</button>}
          {!seated && phase === "wait" && <>{gameId === "janggi" && <SetupPick value={setup} onChange={setSetup} />}<button type="button" className={ui.primary} disabled={busy} onClick={() => run({ kind: "sit", setup })}>{stake ? `${stake}포인트 걸고 상대하기` : "상대하기"}</button></>}
          {phase === "play" && seated && <button type="button" className={ui.secondary} disabled={busy || offer === seat} onClick={() => run({ kind: "draw" })}>{offer === seat ? "답을 기다려요" : offer !== null ? "비기기로 하기" : "비기자고 하기"}</button>}
          {phase === "play" && seated && <button type="button" className={ui.secondary} disabled={busy} onClick={() => { if (confirm("정말 기권할까요? 진 것으로 남아요." + (stake ? ` 건 ${stake}포인트도 잃어요.` : ""))) void run({ kind: "resign" }); }}>기권</button>}
          {phase !== "play" && seated && <button type="button" className={ui.secondary} disabled={busy} onClick={() => run({ kind: "leave" })}>나가기</button>}
        </div>
        {phase === "wait" && seated && <p className={styles.note}>광장에 있는 조직원에게 대결을 기다린다고 알려 줘요. 이 창을 열어 두면 상대가 왔을 때 창 제목이 바뀌어요.{stake > 0 && ` 포인트는 상대가 와서 시작할 때 내요.`}</p>}
      </div>
    </div>
  );
}
