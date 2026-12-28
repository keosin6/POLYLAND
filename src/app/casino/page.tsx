import type { Metadata } from "next";
import Link from "@/ui/Link";
import { getDb } from "@/db";
import { requireUser } from "@/modules/auth/session";
import { getCasinoDay, isCasinoOpen } from "@/modules/casino/bank";
import { BUY_IN, CASINO_GAMES, DAILY_LOSS_LIMIT, DAILY_TABLE_WIN_STOP, SEATS, TABLE_GROUPS, TABLES } from "@/modules/casino/config";
import { getTables } from "@/modules/casino/tables";
import { getBalance } from "@/modules/points/ledger";
import { PixelIcon } from "@/ui/PixelIcon";
import { SectionPage } from "@/ui/SectionPage";
import { getEquippedItems } from "@/modules/profile/profile";
import { FINE, RAID_CHANCE, RAID_LENGTH, RAID_MS } from "@/modules/casino/raid";
import { Purse } from "./Bets";
import { RaidPractice } from "./raid/RaidGuard";
import styles from "./casino.module.css";

export const metadata: Metadata = { title: "도박장" };

export default async function CasinoPage() {
  const user = await requireUser(), db = getDb();
  // 탁자를 먼저 정리해야 자리를 비운 사이에 돌아온 칩이 잔액에 들어 있다.
  const tables = await getTables(db, user.id);
  const [balance, day, open, items] = await Promise.all([getBalance(db, user.id), getCasinoDay(db, user.id), isCasinoOpen(db), getEquippedItems(db, user.id)]);
  return (
    <SectionPage href="/casino" title="도박장" summary="배짱과 셈으로 겨루는 곳. 모든 판은 연습으로도 할 수 있어요" icon="casino">
      {!open && <p className={styles.note}>도박장은 지금 쉬는 중이에요. 이미 시작한 판은 끝까지 할 수 있어요.</p>}
      <p className={styles.enter}><Link href="/casino/inside">도박장 안으로 들어가기</Link></p>
      <Purse balance={balance} left={day.left} />
      <ul className={styles.games}>
        {[...CASINO_GAMES.filter((g) => g.kind !== "table"), ...TABLE_GROUPS.map((g) => ({ ...g, href: `/casino#${g.id}` }))].map((g) => <li key={g.id}><Link href={g.href}><PixelIcon name={g.id} size={60} /><div><h2>{g.title}</h2><p>{g.tagline}</p></div></Link></li>)}
      </ul>
      {TABLE_GROUPS.map((game) => (
        <section key={game.id} id={game.id} className={styles.tables} aria-labelledby={`${game.id}-title`}>
          <h2 id={`${game.id}-title`}>{game.title} 탁자</h2>
          <ul>
            {TABLES.filter((t) => t.group === game.id).map((t) => {
              const now = tables.find((x) => x.id === t.id)!;
              return (
                <li key={t.id}>
                  <Link href={`/casino/table/${t.id}`}>
                    <strong>{t.title}</strong>
                    <span>{now.people.length ? now.people.join(", ") : "비어 있어요"} · {t.real ? `${BUY_IN}포인트로 앉아요` : "포인트 없이, 혼자여도 컴퓨터와"}</span>
                    <b>{now.mine ? "내 자리로 돌아가기" : `${now.people.length} / ${SEATS}`}</b>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      <section className={styles.raid} aria-labelledby="raid-about">
        <div>
          <h2 id="raid-about">경찰이 출동할 수 있어요</h2>
          <p>혼자 하는 놀이에 포인트를 걸면 판이 끝날 때 {RAID_CHANCE}% 확률로 경찰이 와요. {RAID_MS / 1000}초 안에 화살표 {RAID_LENGTH}개를 누르면 도망치고, 잡히면 가진 포인트의 {100 / FINE.share}%({FINE.least}~{FINE.most}포인트)를 벌금으로 내요.</p>
        </div>
        <RaidPractice items={items} balance={balance} />
      </section>
      <details className={styles.rules} open>
        <summary>도박장 약속</summary>
        <ul>
          <li>하루에 <b>{DAILY_LOSS_LIMIT}포인트</b>까지만 걸어서 잃을 수 있어요. 1대1 대결에서 잃은 것도 함께 세요. 밤 12시에 다시 시작해요. 연습은 끝없이 할 수 있어요.</li>
          <li>경찰에게 낸 벌금은 이 한도와 따로 세요. 대신 하루에 한 번 잡히면 그날은 더 오지 않아요.</li>
          <li>포인트를 거는 탁자와 1대1 대결에서 하루에 {DAILY_TABLE_WIN_STOP.toLocaleString("ko-KR")}포인트를 따면 그날은 새로 앉을 수 없어요.</li>
          <li>모든 패와 결과는 서버가 정해요. 일부러 잃어 주는 판은 운영실에 표시돼요.</li>
          <li>포인트는 폴리랜드 안에서만 쓰고, 현금이나 다른 재화로 바꾸거나 사고팔 수 없어요.</li>
          <li>여기서 딴 포인트와 승패는 순위, 미션, 업적에 들어가지 않아요.</li>
        </ul>
      </details>
    </SectionPage>
  );
}
