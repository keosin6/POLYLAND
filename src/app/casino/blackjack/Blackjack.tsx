"use client";

import { useRef, useState } from "react";
import type { BlackjackMove, BlackjackOutcome } from "@/modules/casino/blackjack";
import type { BlackjackView } from "@/modules/casino/solo";
import ui from "@/ui/controls.module.css";
import { fx, HUES, pointIn } from "@/ui/fx";
import { sfx } from "@/ui/sound";
import { useChange } from "@/ui/useChange";
import { ask, messageOf } from "../api";
import { Bets, Purse, usePurse } from "../Bets";
import { Card } from "../Cards";
import { Me } from "../Me";
import styles from "../casino.module.css";
import { showSpoils } from "../spoils";

const RESULT: Record<BlackjackOutcome, string> = { blackjack: "블랙잭! 이겼어요", win: "이겼어요", push: "비겼어요", lose: "딜러가 이겼어요", bust: "21을 넘었어요" };

export function Blackjack({ start, ...purse }: { start: BlackjackView | null; balance: number }) {
  const [round, setRound] = useState(start);
  const [money, setMoney] = usePurse(purse);
  const [bet, setBet] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const send = async (body: unknown) => {
    setBusy(true);
    setError("");
    try {
      const { view, balance } = await ask<BlackjackView>("blackjack", body);
      setRound(view);
      setMoney({ balance });
    } catch (e) { setError(messageOf(e)); } finally { setBusy(false); }
  };
  const playing = !!round && !round.outcome, felt = useRef<HTMLDivElement>(null);
  useChange(round, (now, before) => {
    if (!now) return;
    if (now.id !== before?.id) fx.clear();
    if (now.id !== before?.id || now.player.length > before.player.length || now.dealer.length > before.dealer.length) { sfx("card"); sfx("card", { wait: 0.12, pitch: 0.9 }); }
    const hands = felt.current?.querySelectorAll("section > div");
    if (now.id === before?.id && now.player.length > before.player.length) fx.burst(hands?.[1]?.lastElementChild, { n: 8, shape: "spark", colors: HUES.gold, speed: 220, life: 0.35 });
    if (!now.outcome || (now.id === before?.id && before.outcome)) return;
    if (now.outcome === "blackjack" || now.outcome === "win") {
      showSpoils(felt.current, { multiplier: now.outcome === "blackjack" ? 2.5 : 2, bet: now.bet, payout: now.payout });
      if (now.outcome === "blackjack") fx.word(pointIn(felt.current, 0.5, 0.16), "블랙잭!", { size: 44, life: 1700 });
    } else if (now.outcome === "bust") { sfx("lose", { wait: 0.15 }); fx.shake(hands?.[1], 9, 340); fx.burst(hands?.[1], { n: 18, colors: HUES.bad, speed: 280, size: 3 }); }
    else if (now.outcome === "lose") { sfx("lose", { wait: 0.2 }); fx.puff(hands?.[1], 9); }
  });
  const move = (name: BlackjackMove) => round && send({ do: "move", id: round.id, move: name, count: round.player.length });
  return (
    <>
      <Purse {...money} />
      <div className={styles.solo} data-playing>
        <Me />
        <div ref={felt} className={styles.felt}>
          <section className={styles.hand} aria-label="딜러의 카드"><h2>딜러{round && <b>{round.dealerTotal}</b>}</h2><div>{round?.dealer.map((c, i) => <Card key={`${round.id}${i}${c}`} card={c} />)}</div></section>
          <section className={styles.hand} aria-label="내 카드"><h2>나{round && <b data-testid="total">{round.total}</b>}</h2><div>{round?.player.map((c, i) => <Card key={`${round.id}${i}`} card={c} />)}</div></section>
        </div>
        <div className={styles.panel}>
          <div className={styles.status} role="status">
            {!round ? <><strong>자리에 앉았어요</strong><p className={styles.note}>포인트를 걸지 않고 연습할 수 있어요.</p></>
              : playing ? <><strong>더 받을까요?</strong><p className={styles.note}>{round.bet ? `${round.bet}포인트를 걸었어요` : "연습 판이에요"}</p></>
              : <><strong data-good={round.outcome === "win" || round.outcome === "blackjack" || undefined}>{RESULT[round.outcome!]}</strong><p className={styles.note}>{!round.bet ? "연습 판이에요" : round.payout ? `${round.payout}포인트를 돌려받았어요` : `${round.bet}포인트를 잃었어요`}</p></>}
          </div>
          {playing ? (
            <div className={styles.moves}>
              <button type="button" className={ui.primary} disabled={busy} onClick={() => move("hit")}>한 장 더</button>
              <button type="button" className={ui.primary} disabled={busy} onClick={() => move("stand")}>멈추기</button>
              {round.canDouble && <button type="button" className={ui.secondary} disabled={busy || round.bet > money.balance} onClick={() => move("double")}>{round.bet ? `${round.bet}포인트 더 걸고 한 장만` : "두 배로 걸고 한 장만"}</button>}
            </div>
          ) : <button type="button" className={ui.primary} disabled={busy || bet > money.balance} onClick={() => send({ do: "start", bet })}>{bet ? `${bet}포인트 걸고 시작` : "연습으로 시작"}</button>}
          {error && <p className={ui.error} role="alert">{error}</p>}
          <Bets value={bet} onChange={setBet} {...money} disabled={playing || busy} />
        </div>
      </div>
    </>
  );
}
