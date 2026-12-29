"use client";

import { useEffect, useRef, useState } from "react";
import { BUY_IN, SEATS } from "@/modules/casino/config";
import type { Action, Options, SeatView, TableView } from "@/modules/casino/table";
import { AvatarPreview } from "@/ui/AvatarPreview";
import ui from "@/ui/controls.module.css";
import { fx, HUES, pointIn } from "@/ui/fx";
import { sfx } from "@/ui/sound";
import { useChange } from "@/ui/useChange";
import { ask, messageOf } from "../../api";
import { Card, Hwatu } from "../../Cards";
import common from "../../casino.module.css";
import { Me } from "../../Me";
import styles from "./table.module.css";

/** 판이 돌 때와 쉴 때 소식을 묻는 간격. 무료 서버의 요청 한도를 아끼려고 다르게 둔다. */
const BUSY_MS = 2500, IDLE_MS = 5000;
/** 내 자리가 아래 가운데에 오게 놓는 순서 */
const PLACES = ["bm", "bl", "tl", "tm", "tr", "br"] as const;

function raises({ call, minTo, maxTo, pot }: Options, myBet: number): [string, number][] {
  if (minTo > maxTo) return [];
  const level = myBet + call, fit = (n: number) => Math.min(maxTo, Math.max(minTo, n));
  const list: [string, number][] = [["최소", minTo], ["하프", fit(level + Math.floor((pot + call) / 2))], ["판만큼", fit(level + pot + call)], ["올인", maxTo]];
  return list.filter(([name, to], i) => name === "올인" || (to < maxTo && list.findIndex(([, other]) => other === to) === i));
}

export function Table({ id, real, start }: { id: string; real: boolean; start: TableView }) {
  const [view, setView] = useState(start);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [left, setLeft] = useState(Math.ceil(start.left / 1000));
  const lastStep = useRef(start.step), until = useRef(0);

  const send = async (body: unknown) => {
    const { view: next } = await ask<TableView>(`table/${id}`, body);
    // 늦게 도착한 옛 소식은 버린다.
    if (next.step < lastStep.current) return;
    lastStep.current = next.step;
    until.current = performance.now() + next.left;
    setLeft(Math.ceil(next.left / 1000));
    setView(next);
  };
  const sendRef = useRef(send);
  useEffect(() => { sendRef.current = send; });

  const seated = !!view.me, running = view.seats.some((s) => s?.playing) || (view.left > 0 && !!view.last);
  useEffect(() => {
    let stopped = false, timer: ReturnType<typeof setTimeout>;
    const next = () => { if (!stopped) timer = setTimeout(poll, running ? BUSY_MS : IDLE_MS); };
    const poll = async () => {
      // 구경만 하는 창이 가려져 있으면 묻지 않는다.
      if (seated || !document.hidden) try { await sendRef.current({ kind: "look" }); if (!stopped) setError(""); } catch (e) { if (!stopped) setError(messageOf(e)); }
      next();
    };
    next();
    return () => { stopped = true; clearTimeout(timer); };
  }, [seated, running]);
  useEffect(() => {
    if (!until.current) until.current = performance.now() + start.left;
    const timer = setInterval(() => setLeft(Math.max(0, Math.ceil((until.current - performance.now()) / 1000))), 500);
    return () => clearInterval(timer);
  }, [start.left]);

  const run = async (body: unknown) => {
    setBusy(true);
    setError("");
    try { await send(body); } catch (e) { setError(messageOf(e)); } finally { setBusy(false); }
  };
  const act = (action: Action) => run({ kind: "act", step: view.step, action });

  const mySeat = view.seats.findIndex((s) => s && s.id === view.me), first = Math.max(0, mySeat), me = view.seats[mySeat];
  const inHand = !!me?.playing && !me.folded, turn = view.seats.find((s) => s?.turn), showing = view.seats.some((s) => s?.playing) ? null : view.last;
  const Piece = view.game === "seotda" ? Hwatu : Card;
  const winners = showing?.rows.filter((r) => r.net > 0) ?? [];
  const status = view.picking ? (view.picks ? `겨룰 두 장을 골라 주세요. ${left}초` : `다른 사람이 패를 고르고 있어요. ${left}초`)
    : turn ? (turn.id === view.me ? `내 차례예요. ${left}초` : `${turn.name}의 차례예요. ${left}초`)
    : showing ? (winners.length ? `${winners.map((r) => `${r.name} ${r.net}개`).join(", ")} 획득` : "모두 비겼어요")
    : seated ? "다른 사람이 앉으면 시작해요" : "자리에 앉으면 함께할 수 있어요";

  // 거는 칩은 가운데로, 모인 칩은 이긴 사람에게 날아간다.
  const felt = useRef<HTMLDivElement>(null);
  useChange(view, (now, before) => {
    const place = (n: number) => felt.current?.querySelector(`[data-place="${PLACES[(n - first + SEATS) % SEATS]}"]`), middle = pointIn(felt.current, 0.5, 0.5);
    now.seats.forEach((seat, i) => {
      const old = before.seats[i];
      if (seat && old && seat.id === old.id && seat.bet > old.bet) { sfx("chip"); fx.fly(place(i), middle, { n: Math.min(16, 3 + Math.ceil((seat.bet - old.bet) / 4)) }); if (seat.stack === 0 && old.stack > 0) { fx.word(place(i), "올인!", { size: 38, color: "#ffc566", life: 1300 }); fx.ring(place(i), HUES.fire[1], 110); fx.shake(felt.current, 6, 300); } }
    });
    if (now.board.length > before.board.length || (now.seats.some((s) => s?.playing) && !before.seats.some((s) => s?.playing))) { sfx("card"); sfx("card", { wait: 0.1, pitch: 0.9 }); }
    const mineNow = now.seats.some((s) => s?.turn && s.id === now.me);
    if (mineNow && !before.seats.some((s) => s?.turn && s.id === before.me)) sfx("turn", { always: true });
    if (now.board.length > before.board.length && now.pot) felt.current?.querySelectorAll(`.${styles.board} > *`).forEach((card, i) => { if (i >= before.board.length) fx.burst(card, { n: 8, shape: "star", colors: HUES.star, speed: 200, size: 2.8, life: 0.45, wait: (i - before.board.length) * 0.08 }); });
    const ended = now.last && now.last !== before.last && before.seats.some((s) => s?.playing) && !now.seats.some((s) => s?.playing);
    if (!ended) return;
    sfx("chip", { wait: 0.5 });
    if (now.last!.rows.some((r) => r.id === now.me && r.net < 0)) sfx("lose", { wait: 0.3 });
    for (const row of now.last!.rows) {
      if (row.net <= 0) continue;
      const seat = place(row.seat), mine = row.id === now.me;
      fx.fly(middle, seat, { n: Math.min(30, 10 + row.net / 6) });
      fx.burst(seat, { n: 18, shape: "star", colors: HUES.gold, speed: 300, size: 3.6, life: 0.8, wait: 0.6 });
      fx.ring(seat, HUES.gold[1], 100, { wait: 0.6 });
      if (mine) { fx.cheer(felt.current, row.net >= 100 ? 3 : row.net >= 30 ? 2 : 1); fx.word(middle, `+${row.net}개!`, { size: 46, life: 1600, wait: 0.3 }); }
    }
  });

  return (
    <div className={styles.wrap} data-playing>
      <div ref={felt} className={styles.table}>
        {PLACES.map((place, k) => {
          const seat = view.seats[(first + k) % SEATS]!, row = showing?.rows.find((r) => r.seat === (first + k) % SEATS && (!seat || r.id === seat.id));
          return <Seat key={place} place={place} seat={seat} cards={seat?.playing ? seat.cards : (row?.cards ?? [])} label={seat?.playing ? seat.label : (row?.label ?? null)} gain={row && row.net > 0 ? row.net : 0} mine={!!seat && seat.id === view.me} Piece={Piece} button={view.button === (first + k) % SEATS} />;
        })}
        <div className={styles.center}>
          {view.game === "poker" && <div className={styles.board} role="group" aria-label="가운데 카드">{view.board.length ? view.board.map((c) => <Card key={c} card={c} />) : <span className={styles.wait}>카드가 여기에 펼쳐져요</span>}</div>}
          {view.pot > 0 && <p>모인 칩 <b data-testid="pot">{view.pot}</b></p>}
          <p role="status" className={styles.status} data-mine={(!!view.me && turn?.id === view.me) || !!view.picks || undefined}>{status}</p>
        </div>
      </div>
      <div className={styles.controls}>
        {view.picks ? view.picks.map(({ cards, name }) => (
          <button key={cards.join()} type="button" className={styles.pick} disabled={busy} onClick={() => run({ kind: "pick", cards })}>{cards.map((c) => <Hwatu key={c} card={c} />)}<b>{name}</b></button>
        )) : view.options && me ? (
          <>
            <button type="button" className={ui.secondary} disabled={busy} onClick={() => act({ kind: "fold" })}>다이</button>
            <button type="button" className={ui.primary} disabled={busy} onClick={() => act({ kind: "call" })}>{view.options.call ? `콜 ${view.options.call}` : "체크"}</button>
            {raises(view.options, me.bet).map(([name, to]) => <button key={name} type="button" className={ui.primary} disabled={busy} onClick={() => act({ kind: "raise", to })}>{name} {to - me.bet}</button>)}
          </>
        ) : !seated && <button type="button" className={ui.primary} disabled={busy} onClick={() => run({ kind: "sit" })}>{real ? `${BUY_IN}포인트로 앉기` : "연습으로 앉기"}</button>}
        {seated && <button type="button" className={`${ui.secondary} ${styles.leave}`} disabled={busy} onClick={() => run({ kind: "leave" })}>{inHand ? "죽고 일어나기" : "일어나기"}</button>}
      </div>
      {!seated && <Me />}
      {error && <p className={ui.error} role="alert">{error}</p>}
      {seated && <p className={common.note}>{real ? `지금 일어나면 ${me?.stack ?? 0}포인트를 돌려받아요.` : "연습 칩이라 포인트는 바뀌지 않아요."} 다른 화면으로 가면 1분 뒤에 저절로 일어나요.</p>}
    </div>
  );
}

function Seat({ place, seat, cards, label, gain, mine, Piece, button }: { place: string; seat: SeatView | null; cards: readonly (number | null)[]; label: string | null; gain: number; mine: boolean; Piece: typeof Card; button: boolean }) {
  if (!seat) return <div className={styles.seat} data-place={place} data-empty><span>빈자리</span></div>;
  return (
    <div className={styles.seat} data-place={place} data-turn={seat.turn || undefined} data-folded={seat.folded || undefined} data-mine={mine || undefined} data-gain={gain || undefined} role="group" aria-label={seat.name}>
      <span className={styles.face}><AvatarPreview items={seat.look} scale={2} scenery animated /></span>
      <div className={styles.cards} data-count={cards.length}>{cards.map((c, i) => <span key={i} data-off={(seat.keep && c !== null && !seat.keep.includes(c)) || undefined}><Piece card={c} /></span>)}</div>
      <div className={styles.who}>
        <div>
          <strong>{seat.name}{seat.bot && <small>컴퓨터</small>}</strong>
          <span>칩 <b data-testid={mine ? "chips" : undefined}>{seat.stack}</b>{button && " · 선"}</span>
        </div>
      </div>
      <p className={styles.label}>{seat.folded ? "다이" : gain ? `${label} · ${gain}개 획득` : (label ?? (seat.bet ? `${seat.bet}개 걸었어요` : ""))}{!seat.folded && label && seat.bet > 0 ? ` · ${seat.bet}개` : ""}</p>
    </div>
  );
}
