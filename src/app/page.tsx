import Link from "@/ui/Link";
import { getDb } from "@/db";
import { hasRole, requireUser } from "@/modules/auth/session";
import { getBalance } from "@/modules/points/ledger";
import { findGame, formatScore } from "@/games/catalog";
import { getRecentRuns, getSuggestedGame } from "@/modules/runs/runs";
import { getEquippedItems } from "@/modules/profile/profile";
import { getAttendance } from "@/modules/attendance/attendance";
import { getMissions } from "@/modules/missions/missions";
import { getFolk } from "@/modules/folk/folk";
import { getDuels } from "@/modules/duel/duels";
import { getGathering } from "@/modules/yut/rooms";
import { profileHref } from "@/ui/navigation";
import { Dock } from "@/ui/Dock";
import { SignOutButton } from "@/ui/SignOutButton";
import { PlazaWorld } from "@/world/PlazaWorld";
import styles from "./page.module.css";

export default async function PlazaPage() {
  const user = await requireUser();
  const db = getDb();
  const [items, balance, suggested, [recent], missions, attendance, gathering, duels, folk] = await Promise.all([
    getEquippedItems(db, user.id),
    getBalance(db, user.id),
    getSuggestedGame(db, user.id),
    getRecentRuns(db, user.id, 1),
    getMissions(db, user.id),
    getAttendance(db, user.id),
    getGathering(db, user.id),
    getDuels(db, user.id),
    getFolk(db, user.id),
  ]);
  const challenge = duels.find((d) => !d.playing && !d.mine);
  const daily = missions.filter((m) => m.period === "daily");
  const recentGame = recent && findGame(recent.gameId);
  return (
    <main className={styles.plaza}>
      <PlazaWorld items={items} folk={folk} />
      <header className={styles.top}>
        <div>
          <h1 className={styles.wordmark}>폴리랜드</h1>
          <ul className={styles.today}>
            <li data-call={!attendance.done || undefined}>출석 <Link href="/attendance">{attendance.done ? `${attendance.streak}일째 완료` : `오늘 ${attendance.reward}포인트 받기`}</Link></li>
            {challenge && <li data-call>대결 <Link href={`/duel/${challenge.id}`}>{challenge.names[0]}님이 {challenge.title} 상대를 기다려요{challenge.stake ? ` (${challenge.stake}포인트)` : ""}</Link></li>}
            {gathering && <li data-call>윷놀이 <Link href={`/yut/${gathering.id}`}>{gathering.people}명이 모였어요</Link></li>}
            {suggested && <li>추천 게임 <Link href={`/arcade/${suggested.id}`}>{suggested.title}</Link></li>}
            {recentGame && <li>최근 기록 <Link href={`/arcade/${recentGame.id}`}>{recentGame.title} {formatScore(recentGame, recent.score)}</Link></li>}
            {daily.length > 0 && <li>오늘의 미션 <Link href="/missions">{daily.filter((m) => m.done).length} / {daily.length} 완료</Link></li>}
            {hasRole(user, "moderator") && <li><Link href="/admin">운영실</Link></li>}
          </ul>
        </div>
        <div className={styles.player}>
          <div>
            <strong><Link href={profileHref(user.nickname)}>{user.nickname}</Link></strong>
            <Link href="/shop/history">{balance.toLocaleString("ko-KR")} 포인트</Link>
          </div>
          <SignOutButton />
        </div>
      </header>
      <div className={styles.bottom}>
        <p className={styles.hint}>
          <span className={styles.keys}>방향키나 WASD로 걷고, 간판이나 주민 앞에서 Enter를 눌러요</span>
          <span className={styles.touch}>바닥을 누르고 있으면 걸어가고, 간판이나 주민을 누르면 돼요</span>
        </p>
        <Dock current="/" />
      </div>
    </main>
  );
}
