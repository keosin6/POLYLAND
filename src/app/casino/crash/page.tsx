import type { Metadata } from "next";
import { getDb } from "@/db";
import { requireUser } from "@/modules/auth/session";
import { getCasinoDay } from "@/modules/casino/bank";
import { getCrash } from "@/modules/casino/solo";
import { getBalance } from "@/modules/points/ledger";
import { BackLink, type From } from "@/ui/BackLink";
import { SectionPage } from "@/ui/SectionPage";
import styles from "../casino.module.css";
import { Crash } from "./Crash";

export const metadata: Metadata = { title: "크래시" };

export default async function CrashPage({ searchParams }: { searchParams: From }) {
  const user = await requireUser(), db = getDb();
  const crash = await getCrash(db, user.id);
  const [balance, day] = await Promise.all([getBalance(db, user.id), getCasinoDay(db, user.id)]);
  return (
    <SectionPage href="/casino" title="크래시" summary="풍등이 높이 오를수록 배수가 커져요. 불이 꺼지기 전에 받으세요" icon="crash">
      <BackLink from={searchParams} home="/casino" at="yard" title="도박장" className={styles.back} />
      <Crash start={crash} balance={balance} left={day.left} />
      <details className={styles.rules}>
        <summary>규칙</summary>
        <ul>
          <li>받은 배수만큼 건 포인트를 돌려받아요. 불이 먼저 꺼지면 건 포인트를 잃어요.</li>
          <li>꺼질 배수는 띄우는 순간 서버가 정해요. 2배까지 갈 확률은 약 48%, 10배는 약 10%이고 20배에 닿으면 저절로 받아요.</li>
          <li>어느 배수를 노려도 평균으로 97%를 돌려받아요.</li>
          <li>누른 때가 아니라 서버에 닿은 때의 배수로 받아요. 정확한 배수를 원하면 자동으로 받기를 켜 두세요.</li>
        </ul>
      </details>
    </SectionPage>
  );
}
