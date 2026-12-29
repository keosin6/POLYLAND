import type { Metadata } from "next";
import Link from "@/ui/Link";
import { getDb } from "@/db";
import { findGame } from "@/games/catalog";
import { formatKst } from "@/lib/time";
import { requireUser } from "@/modules/auth/session";
import { casinoGame } from "@/modules/casino/config";
import { findEvent } from "@/modules/events/catalog";
import { WELCOME_ID } from "@/modules/events/welcome";
import { getPointHistory, type PointEntry } from "@/modules/points/history";
import { getBalance } from "@/modules/points/ledger";
import { SectionPage } from "@/ui/SectionPage";
import styles from "../shop.module.css";

export const metadata: Metadata = { title: "포인트 내역" };
const PAGE = 30;

const REASONS: Record<PointEntry["reason"], string> = {
  game_reward: "게임 보상", mission_reward: "미션 보상", achievement_reward: "업적 보상", purchase: "아이템 구매", refund: "환불", admin_adjust: "운영자 조정", box: "랜덤 상자", attendance: "출석 보상", bet: "도박장에서 걸기", payout: "도박장에서 받기", fine: "경찰 출동 벌금", errand: "주민 심부름", gift: "주민에게 선물", event: "이벤트 보상",
};

const titleOf = (entry: PointEntry) => {
  if (entry.missionTitle) return `미션: ${entry.missionTitle}`;
  if (entry.achievementTitle) return `업적: ${entry.achievementTitle}`;
  if (entry.grantMessage) return `운영실에서 받음: ${entry.grantMessage}`;
  if (entry.eventId === WELCOME_ID) return "첫 접속 선물";
  if (entry.eventId) return `이벤트: ${findEvent(entry.eventId)?.title ?? "지난 이벤트"}`;
  if (entry.reason === "box") return `랜덤 상자: ${entry.itemName}`;
  if (entry.casinoGame) return `${entry.casinoGame === "duel" ? "1대1 대결" : (casinoGame(entry.casinoGame)?.title ?? "도박장")} ${entry.reason === "bet" ? "걸기" : "받기"}`;
  const subject = entry.itemName ?? (entry.gameId && findGame(entry.gameId)?.title);
  return subject ? `${subject} ${entry.reason === "purchase" ? "구매" : "보상"}` : REASONS[entry.reason];
};

export default async function HistoryPage({ searchParams }: { searchParams: Promise<{ before?: string | string[] }> }) {
  const user = await requireUser();
  const before = Number((await searchParams).before);
  const cursor = Number.isSafeInteger(before) && before > 0 ? before : undefined;
  const [balance, rows] = await Promise.all([getBalance(getDb(), user.id), getPointHistory(getDb(), user.id, PAGE + 1, cursor)]);
  const entries = rows.slice(0, PAGE);
  return (
    <SectionPage href="/shop" title="포인트 내역" summary="언제 무엇으로 얻고 썼는지 보는 곳">
      <div className={styles.history}>
        <p className={styles.wallet}><strong>{balance.toLocaleString("ko-KR")}포인트</strong></p>
        {entries.length ? (
          <ol>
            {entries.map((entry) => (
              <li key={entry.id}>
                <strong>{titleOf(entry)}</strong>
                <b data-gain={entry.amount > 0}>{entry.amount > 0 ? "+" : "−"}{Math.abs(entry.amount).toLocaleString("ko-KR")}</b>
                <small>{formatKst(entry.createdAt)}</small>
                <small>남은 포인트 {entry.balanceAfter.toLocaleString("ko-KR")}</small>
              </li>
            ))}
          </ol>
        ) : (
          <p>아직 내역이 없어요. <Link href="/arcade">오락실</Link>에서 첫 포인트를 모아 보세요.</p>
        )}
        <p className={styles.links}>
          <Link href="/shop">상점으로</Link>
          <Link href="/notices">공지와 받은 선물</Link>
          {rows.length > PAGE && <Link href={`/shop/history?before=${entries.at(-1)!.id}`}>이전 내역 보기</Link>}
        </p>
      </div>
    </SectionPage>
  );
}
