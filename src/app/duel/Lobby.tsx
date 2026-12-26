"use client";

import { useState } from "react";
import type { DuelSummary, Tally } from "@/modules/duel/duels";
import { DUEL_GAMES, type DuelGameId } from "@/modules/duel/games";
import { STAKES, stakeText } from "@/modules/duel/room";
import Link from "@/ui/Link";
import { Pixels } from "@/ui/Pixels";
import { GAME_ART } from "./art";
import styles from "./duel.module.css";
import { Match } from "./Match";

interface Props { rooms: DuelSummary[]; tallies: Partial<Record<DuelGameId, Tally>>; balance: number; left: number }
/** 걸 포인트를 고르고 놀이를 고른다. 같은 놀이, 같은 포인트를 고른 사람끼리 짝이 된다. */
export function Lobby({ rooms, tallies, balance, left }: Props) {
  const [stake, setStake] = useState(0), waiting = rooms.filter((r) => !r.playing && !r.mine);
  return (
    <>
      {waiting.length > 0 && <section className={styles.waiting}><h2>상대를 기다리는 조직원</h2><ul>{waiting.map((r) => <li key={r.id}><Link href={`/duel/${r.id}`}>{r.names[0]}, {r.title}, {stakeText(r.stake)}</Link></li>)}</ul></section>}
      <div className={styles.stakes}>
        <p>얼마를 걸고 둘까요? <span>보유 {balance.toLocaleString("ko-KR")}포인트, 오늘 {left}포인트까지 더 걸 수 있어요</span></p>
        <div role="group" aria-label="걸 포인트">{STAKES.map((n) => <button key={n} type="button" aria-pressed={stake === n} disabled={n > Math.min(balance, left)} onClick={() => setStake(n)}>{n || "안 걸기"}</button>)}</div>
        {stake > 0 && <p className={styles.note}>시작할 때 두 사람이 {stake}포인트씩 내고, 이긴 사람이 {stake * 2}포인트를 받아요. 비기면 그대로 돌려받아요.</p>}
      </div>
      <ul className={styles.games}>
        {DUEL_GAMES.map((g) => {
          const t = tallies[g.id];
          return (
            <li key={g.id} data-game={g.id} aria-label={g.title}>
              <Pixels rows={GAME_ART[g.id]} size={72} />
              <div><h2>{g.title}</h2><p>{g.tagline}</p><p className={styles.tally}>{t ? `내 전적 ${t.win}승 ${t.draw}무 ${t.lose}패` : "아직 둔 적이 없어요"}</p></div>
              <Match game={g.id} title={g.title} stake={stake} waiting={waiting.find((r) => r.gameId === g.id && r.stake === stake)?.names[0] ?? null} />
            </li>
          );
        })}
      </ul>
    </>
  );
}
