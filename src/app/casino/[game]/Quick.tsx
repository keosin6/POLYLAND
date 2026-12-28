"use client";

import { useEffect, useRef, useState } from "react";
import { QUICK, type QuickId } from "@/modules/casino/quick";
import type { QuickView } from "@/modules/casino/solo";
import ui from "@/ui/controls.module.css";
import { fx } from "@/ui/fx";
import { useChange } from "@/ui/useChange";
import { ask, messageOf } from "../api";
import { Bets, Purse, usePurse } from "../Bets";
import { Me } from "../Me";
import styles from "../casino.module.css";
import { showSpoils } from "../spoils";
import { DiceStage, PlinkoStage, RaceStage, RouletteStage, SlotsStage, type StageProps } from "./stages";
import own from "./games.module.css";

const GAMES: Record<QuickId, { Stage: (p: StageProps) => React.ReactNode; ms: number; go: string; ready: string }> = {
  slots: { Stage: SlotsStage, ms: 1900, go: "돌리기", ready: "레버를 당겨 보세요" },
  roulette: { Stage: RouletteStage, ms: 3600, go: "구슬 굴리기", ready: "걸 곳을 골라 주세요" },
  dice: { Stage: DiceStage, ms: 1300, go: "굴리기", ready: "홀일까요, 짝일까요?" },
  race: { Stage: RaceStage, ms: 5200, go: "출발", ready: "누가 1등일까요?" },
  plinko: { Stage: PlinkoStage, ms: 2600, go: "떨구기", ready: "구슬을 떨궈 보세요" },
};
const CALM_MS = 250;

export function Quick({ game, ...start }: { game: QuickId; balance: number; left: number }) {
  const { Stage, ms, go, ready } = GAMES[game], picks = QUICK[game].picks;
  const [money, setMoney] = usePurse(start);
  const [bet, setBet] = useState(0);
  const [pick, setPick] = useState(picks[0]!.id as string);
  /** run은 몇 번째 판인지. 같은 결과가 이어져도 다시 움직이게 한다. */
  const [round, setRound] = useState<{ view: QuickView; run: number; moving: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const play = async () => {
    setBusy(true);
    setError("");
    try {
      const { view, balance, left } = await ask<QuickView>(game, { bet, pick });
      const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
      setRound((old) => ({ view, run: (old?.run ?? 0) + 1, moving: true }));
      setMoney((m) => ({ balance: m.balance - bet, left: m.left }));
      timer.current = setTimeout(() => { setRound((r) => r && { ...r, moving: false }); setMoney({ balance, left }); setBusy(false); }, calm ? CALM_MS : ms);
    } catch (e) { setError(messageOf(e)); setBusy(false); }
  };
  const stage = useRef<HTMLDivElement>(null);
  useChange(round, (now) => { if (now?.moving) fx.clear(); else if (now) showSpoils(stage.current, now.view); });
  const view = round?.view, done = view && !round.moving;
  return (
    <>
      <Purse {...money} />
      <div className={styles.solo} data-playing>
        <Me />
        <div ref={stage} className={own.stage} data-animating={round?.moving || undefined}><Stage view={view ?? null} run={round?.run ?? 0} ms={ms} moving={round?.moving ?? false} /></div>
        <div className={styles.panel}>
          <div className={styles.status} role="status">
            {!view ? <><strong>{ready}</strong><p className={styles.note}>포인트를 걸지 않고 연습할 수 있어요.</p></>
              : !done ? <><strong>두근두근</strong><p className={styles.note}>{view.bet ? `${view.bet}포인트를 걸었어요` : "연습 판이에요"}</p></>
              : <><strong data-good={view.multiplier > 1 || undefined}>{view.multiplier > 1 ? `${view.multiplier}배! 땄어요` : view.multiplier === 1 ? "본전이에요" : view.multiplier ? `${view.multiplier}배, 조금 돌려받았어요` : "아쉽게 빗나갔어요"}</strong>
                <p className={styles.note}>{!view.bet ? "연습 판이에요" : view.payout ? `${view.payout}포인트를 돌려받았어요` : `${view.bet}포인트를 잃었어요`}</p></>}
          </div>
          {picks.length > 1 && (
            <fieldset className={own.picks} data-game={game} disabled={busy}>
              <legend>걸 곳</legend>
              {picks.filter((p) => !/^n\d/.test(p.id)).map((p) => <label key={p.id} data-pick={p.id}><input type="radio" name="pick" checked={pick === p.id} onChange={() => setPick(p.id)} /><span>{p.title}<small>{p.pays}배</small></span></label>)}
              {game === "roulette" && (
                <label className={own.number} data-on={pick.startsWith("n") && /\d/.test(pick) ? true : undefined}>숫자 하나 (36배)
                  <select value={/^n\d/.test(pick) ? pick : ""} onChange={(e) => setPick(e.target.value || "red")}><option value="">고르지 않음</option>{picks.filter((p) => /^n\d/.test(p.id)).map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select>
                </label>
              )}
            </fieldset>
          )}
          <button type="button" className={ui.primary} disabled={busy || bet > Math.min(money.balance, money.left)} onClick={play}>{bet ? `${bet}포인트 걸고 ${go}` : `연습으로 ${go}`}</button>
          {error && <p className={ui.error} role="alert">{error}</p>}
          <Bets value={bet} onChange={setBet} {...money} disabled={busy} />
        </div>
      </div>
    </>
  );
}
