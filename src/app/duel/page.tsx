import type { Metadata } from "next";
import { getDb } from "@/db";
import { requireUser } from "@/modules/auth/session";
import { getCasinoDay } from "@/modules/casino/bank";
import { DAILY_LOSS_LIMIT, DAILY_TABLE_WIN_STOP } from "@/modules/casino/config";
import { getDuels, getRecentDuels, getTallies, isDuelOpen, settleDuels } from "@/modules/duel/duels";
import { stakeText } from "@/modules/duel/room";
import { getBalance } from "@/modules/points/ledger";
import Link from "@/ui/Link";
import { SectionPage } from "@/ui/SectionPage";
import styles from "./duel.module.css";
import { Lobby } from "./Lobby";

export const metadata: Metadata = { title: "대결장" };

export default async function DuelPage() {
  const user = await requireUser(), db = getDb();
  // 두 사람이 모두 나간 대결의 포인트가 잔액에 들어오게 먼저 정리한다.
  await settleDuels(db);
  const [rooms, tallies, recent, open, balance, day] = await Promise.all([getDuels(db, user.id), getTallies(db, user.id), getRecentDuels(db, user.id), isDuelOpen(db), getBalance(db, user.id), getCasinoDay(db, user.id)]);
  const mine = rooms.find((r) => r.mine), playing = rooms.filter((r) => r.playing && !r.mine);
  return (
    <SectionPage href="/duel" title="대결장" summary="조직원과 한 판, 아니면 AI와 한 판" icon="duel">
      {!open && <p className={styles.note}>조직원과의 대결은 지금 쉬는 중이에요. AI와는 둘 수 있어요.</p>}
      <p className={styles.enter}><Link href="/duel/inside">대결장 안으로 들어가기</Link></p>
      {mine && <p className={styles.mine}><Link href={`/duel/${mine.id}`}>{mine.playing ? "두던" : "기다리던"} {mine.title} 방으로 돌아가기</Link></p>}
      <Lobby rooms={rooms} tallies={tallies} balance={balance} left={day.left} />
      {playing.length > 0 && <section className={styles.list}><h2>지금 구경할 수 있는 대결</h2><ul>{playing.map((r) => <li key={r.id}><Link href={`/duel/${r.id}`}>{r.title}, {r.names.join(" 대 ")}{r.stake ? `, ${stakeText(r.stake)}` : ""}</Link></li>)}</ul></section>}
      {recent.length > 0 && <section className={styles.list}><h2>내 최근 대결</h2><ul>{recent.map((r) => <li key={r.id}><b data-outcome={r.outcome}>{r.outcome}</b> {r.title}, {r.rival} <span>{r.reason}{r.stake && r.outcome !== "비김" ? `, ${r.outcome === "이김" ? "+" : "-"}${r.stake}포인트` : ""}</span></li>)}</ul></section>}
      <details className={styles.rules}>
        <summary>포인트를 걸 때의 약속</summary>
        <ul>
          <li>하루에 잃을 수 있는 포인트는 도박장과 합쳐서 {DAILY_LOSS_LIMIT}포인트예요. 밤 12시에 다시 시작해요.</li>
          <li>도박장 탁자와 대결에서 하루에 {DAILY_TABLE_WIN_STOP.toLocaleString("ko-KR")}포인트를 따면 그날은 걸고 둘 수 없어요.</li>
          <li>두다가 나가거나 시간을 넘기면 건 포인트를 잃어요. 두 사람이 첫 수를 두기 전에 시간이 지나면 돌려받아요.</li>
          <li>일부러 져서 포인트를 넘겨주는 판은 운영실에 표시돼요. AI나 프로그램의 도움을 받아 두지 말아 주세요.</li>
          <li>포인트는 폴리랜드 안에서만 쓰고, 현금이나 다른 재화로 바꾸거나 사고팔 수 없어요.</li>
        </ul>
      </details>
      <p className={styles.note}>AI와 둔 판은 전적에 들어가지 않고, 포인트를 걸 수 없어요.</p>
    </SectionPage>
  );
}
