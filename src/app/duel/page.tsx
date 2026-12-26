import type { Metadata } from "next";
import { getDb } from "@/db";
import { requireUser } from "@/modules/auth/session";
import { getDuels, getRecentDuels, getTallies, isDuelOpen } from "@/modules/duel/duels";
import { DUEL_GAMES } from "@/modules/duel/games";
import Link from "@/ui/Link";
import { Pixels } from "@/ui/Pixels";
import { SectionPage } from "@/ui/SectionPage";
import { GAME_ART } from "./art";
import styles from "./duel.module.css";
import { Match } from "./Match";

export const metadata: Metadata = { title: "대결장" };

export default async function DuelPage() {
  const user = await requireUser(), db = getDb();
  const [rooms, tallies, recent, open] = await Promise.all([getDuels(db, user.id), getTallies(db, user.id), getRecentDuels(db, user.id), isDuelOpen(db)]);
  const mine = rooms.find((r) => r.mine), playing = rooms.filter((r) => r.playing && !r.mine);
  return (
    <SectionPage href="/duel" title="대결장" summary="조직원과 한 판, 아니면 AI와 한 판" icon="duel">
      {!open && <p className={styles.note}>조직원과의 대결은 지금 쉬는 중이에요. AI와는 둘 수 있어요.</p>}
      {mine && <p className={styles.mine}><Link href={`/duel/${mine.id}`}>{mine.playing ? "두던" : "기다리던"} {mine.title} 방으로 돌아가기</Link></p>}
      <ul className={styles.games}>
        {DUEL_GAMES.map((g) => {
          const t = tallies[g.id], waiting = rooms.find((r) => r.gameId === g.id && !r.playing && !r.mine);
          return (
            <li key={g.id} data-game={g.id} aria-label={g.title}>
              <Pixels rows={GAME_ART[g.id]} size={72} />
              <div><h2>{g.title}</h2><p>{g.tagline}</p><p className={styles.tally}>{t ? `내 전적 ${t.win}승 ${t.draw}무 ${t.lose}패` : "아직 둔 적이 없어요"}</p></div>
              <Match game={g.id} title={g.title} waiting={waiting?.names[0] ?? null} />
            </li>
          );
        })}
      </ul>
      {playing.length > 0 && <section className={styles.list}><h2>지금 구경할 수 있는 대결</h2><ul>{playing.map((r) => <li key={r.id}><Link href={`/duel/${r.id}`}>{r.title}, {r.names.join(" 대 ")}</Link></li>)}</ul></section>}
      {recent.length > 0 && <section className={styles.list}><h2>내 최근 대결</h2><ul>{recent.map((r) => <li key={r.id}><b data-outcome={r.outcome}>{r.outcome}</b> {r.title}, {r.rival} <span>{r.reason}</span></li>)}</ul></section>}
      <p className={styles.note}>포인트를 걸지 않는 대결이에요. AI와 둔 판은 전적에 들어가지 않아요.</p>
    </SectionPage>
  );
}
