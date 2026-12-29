"use client";

import { useRef, useState } from "react";
import type { StepView } from "@/modules/casino/solo";
import { CHESTS, TRAPS, type StepId, type StepMove } from "@/modules/casino/steps";
import ui from "@/ui/controls.module.css";
import { fx, HUES, pointIn } from "@/ui/fx";
import { sfx, stair } from "@/ui/sound";
import { useChange } from "@/ui/useChange";
import { Pixels } from "@/ui/Pixels";
import { ask, messageOf } from "../api";
import { Bets, Purse, usePurse } from "../Bets";
import { Card } from "../Cards";
import { Me } from "../Me";
import styles from "../casino.module.css";
import { showSpoils } from "../spoils";
import { CHEST_ART, GEM_ART, TRAP_ART } from "./art";
import own from "./games.module.css";

export function Steps({ game, start, ...purse }: { game: StepId; start: StepView | null; balance: number }) {
  const [round, setRound] = useState(start);
  const [money, setMoney] = usePurse(purse);
  const [bet, setBet] = useState(0);
  const [traps, setTraps] = useState<(typeof TRAPS)[number]>(TRAPS.find((n) => n === start?.traps) ?? 5);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const send = async (body: unknown) => {
    setBusy(true);
    setError("");
    try {
      const { view, balance } = await ask<StepView>(game, body);
      setRound(view);
      setMoney({ balance });
    } catch (e) { setError(messageOf(e)); } finally { setBusy(false); }
  };
  const stage = useRef<HTMLDivElement>(null);
  useChange(round, (now, before) => {
    if (now && now.id !== before?.id) fx.clear();
    if (!now || now.id !== before?.id) return;
    const box = (i: number) => stage.current?.querySelectorAll("button")[i], card = stage.current?.querySelector(`.${own.big}`);
    if (now.over === "taken") { showSpoils(stage.current, now); return; }
    if (now.over) {
      sfx("lose", { wait: 0.15 });
      const at = game === "chests" ? box(now.opened.at(-1) ?? 0) : card;
      fx.shake(stage.current, 11, 440);
      if (game === "chests") { fx.blast(at, 1.2); now.trapsAt?.forEach((i, k) => { if (!now.opened.includes(i)) fx.puff(box(i), 5, 0.2 + k * 0.05); }); }
      else fx.burst(at, { n: 24, colors: HUES.bad, speed: 340, size: 3.4 });
      return;
    }
    if (now.count <= before.count) return;
    // 이어서 맞힐수록 조금씩 화려해진다.
    sfx("star", { pitch: stair(now.count - 1) });
    const at = game === "chests" ? box(now.opened.find((i) => !before.opened.includes(i)) ?? 0) : card, n = Math.min(10, now.count);
    fx.burst(at, { n: 12 + n * 2, shape: "star", colors: HUES.gold, speed: 260 + n * 18, size: 3.4, life: 0.7 });
    fx.ring(at, HUES.gold[1], 54 + n * 7);
    fx.word(pointIn(at, 0.5, 0.1), `${now.multiplier.toFixed(2)}배`, { size: 22 + n * 2, life: 800 });
  });
  const playing = !!round && !round.over, move = (m: StepMove) => round && void send({ do: "move", id: round.id, count: round.count, move: m });
  const worth = round ? Math.floor(round.bet * round.multiplier + 1e-9) : 0;
  return (
    <>
      <Purse {...money} />
      <div className={styles.solo} data-playing>
        <Me />
        {game === "hilo" ? (
          <div ref={stage} className={own.stage}>
            <div className={own.hilo}>
              <div key={round ? `${round.id}${round.cards.length}` : "none"} className={own.big}><Card card={round?.cards.at(-1) ?? null} /></div>
              {round && round.cards.length > 1 && <div className={own.past} aria-label="지난 카드">{round.cards.slice(0, -1).slice(-7).map((c, i) => <Card key={`${i}-${c}`} card={c} />)}</div>}
            </div>
          </div>
        ) : (
          <div ref={stage} className={own.stage}>
            <div className={own.chests} role="group" aria-label="상자">
              {Array.from({ length: CHESTS }, (_, i) => {
                const opened = round?.opened.includes(i), trap = round?.trapsAt?.includes(i), state = trap ? "trap" : opened ? "gem" : "closed";
                return <button key={i} type="button" data-state={state} data-opened={opened || undefined} disabled={!playing || busy || opened} onClick={() => move(i)} aria-label={`${i + 1}번 상자${trap ? ", 함정" : opened ? ", 보물" : ""}`}><Pixels rows={trap ? TRAP_ART : opened ? GEM_ART : CHEST_ART} size={48} /></button>;
              })}
            </div>
          </div>
        )}
        <div className={styles.panel}>
          <div className={styles.status} role="status">
            {!round ? <><strong>{game === "hilo" ? "다음 카드를 맞혀 보세요" : "함정을 피해 열어 보세요"}</strong><p className={styles.note}>포인트를 걸지 않고 연습할 수 있어요.</p></>
              : playing ? <><strong>{round.count ? `지금 ${round.multiplier.toFixed(2)}배` : game === "hilo" ? "높을까요, 낮을까요?" : "상자를 하나 골라 주세요"}</strong><p className={styles.note}>{round.bet ? `${round.bet}포인트를 걸었어요` : "연습 판이에요"}{round.next.open ? ` · 다음은 ${round.next.open.toFixed(2)}배` : ""}</p></>
              : <><strong data-good={round.over === "taken" || undefined}>{round.over === "taken" ? `${round.multiplier.toFixed(2)}배에 받았어요` : game === "hilo" ? "틀렸어요" : "함정이에요!"}</strong><p className={styles.note}>{!round.bet ? "연습 판이에요" : round.payout ? `${round.payout}포인트를 돌려받았어요` : `${round.bet}포인트를 잃었어요`}</p></>}
          </div>
          {playing ? (
            <div className={styles.moves}>
              {game === "hilo" && <><button type="button" className={ui.primary} disabled={busy || !round.next.up} onClick={() => move("up")}>같거나 높다{round.next.up ? ` (${round.next.up.toFixed(2)}배)` : ""}</button><button type="button" className={ui.primary} disabled={busy || !round.next.down} onClick={() => move("down")}>같거나 낮다{round.next.down ? ` (${round.next.down.toFixed(2)}배)` : ""}</button></>}
              <button type="button" className={game === "hilo" ? ui.secondary : ui.primary} disabled={busy || !round.count} onClick={() => move("take")}>{round.bet && round.count ? `${worth}포인트 받고 끝내기` : "받고 끝내기"}</button>
            </div>
          ) : <button type="button" className={ui.primary} disabled={busy || bet > money.balance} onClick={() => send({ do: "start", bet, traps })}>{bet ? `${bet}포인트 걸고 시작` : "연습으로 시작"}</button>}
          {error && <p className={ui.error} role="alert">{error}</p>}
          <Bets value={bet} onChange={setBet} {...money} disabled={playing || busy} />
          {game === "chests" && (
            <fieldset className={own.picks} data-game="chests" disabled={playing || busy}>
              <legend>함정의 수</legend>
              {TRAPS.map((n) => <label key={n}><input type="radio" name="traps" checked={traps === n} onChange={() => setTraps(n)} /><span>{n}개</span></label>)}
            </fieldset>
          )}
        </div>
      </div>
    </>
  );
}
