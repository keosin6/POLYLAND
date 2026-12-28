import type { Metadata } from "next";
import { getDb } from "@/db";
import { requireUser } from "@/modules/auth/session";
import { getCasinoDay } from "@/modules/casino/bank";
import { getBlackjack } from "@/modules/casino/solo";
import { getBalance } from "@/modules/points/ledger";
import { BackLink, type From } from "@/ui/BackLink";
import { SectionPage } from "@/ui/SectionPage";
import styles from "../casino.module.css";
import { Blackjack } from "./Blackjack";

export const metadata: Metadata = { title: "블랙잭" };

export default async function BlackjackPage({ searchParams }: { searchParams: From }) {
  const user = await requireUser(), db = getDb();
  const [round, balance, day] = await Promise.all([getBlackjack(db, user.id), getBalance(db, user.id), getCasinoDay(db, user.id)]);
  return (
    <SectionPage href="/casino" title="블랙잭" summary="21을 넘지 않으면서 딜러보다 높게" icon="blackjack">
      <BackLink from={searchParams} home="/casino" at="blackjack" title="도박장" className={styles.back} />
      <Blackjack start={round} balance={balance} left={day.left} />
      <details className={styles.rules}>
        <summary>규칙</summary>
        <ul>
          <li>J, Q, K는 10이고 A는 1이나 11 가운데 유리한 쪽으로 세요. 21을 넘으면 바로 져요.</li>
          <li>딜러는 17이 될 때까지 받고 멈춰요. 점수가 같으면 건 포인트를 그대로 돌려받아요.</li>
          <li>이기면 건 만큼 더 받고, 처음 두 장이 21(블랙잭)이면 1.5배를 더 받아요.</li>
          <li>두 배로 걸면 카드를 딱 한 장만 더 받아요. 카드 한 벌을 판마다 새로 섞어요.</li>
        </ul>
      </details>
    </SectionPage>
  );
}
