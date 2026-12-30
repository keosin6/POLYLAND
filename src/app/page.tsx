import Link from "@/ui/Link";
import { getDb } from "@/db";
import { hasRole, requireUser } from "@/modules/auth/session";
import { getBalance } from "@/modules/points/ledger";
import { findGame, formatScore } from "@/games/catalog";
import { getRecentRuns, getSuggestedGame } from "@/modules/runs/runs";
import { getEquippedItems } from "@/modules/profile/profile";
import { getAttendance } from "@/modules/attendance/attendance";
import { getNews } from "@/modules/notices/notices";
import { getSuggestionNews } from "@/modules/suggestions/suggestions";
import { getEvents } from "@/modules/events/events";
import { hasWelcomeGift, WELCOME_POINTS } from "@/modules/events/welcome";
import { countActive, GRANT_MAX } from "@/modules/admin/admin";
import { Sprinkle } from "./Sprinkle";
import { WelcomeGift } from "./WelcomeGift";
import { daysUntil } from "./events/labels";
import { getMissions } from "@/modules/missions/missions";
import { getFolk } from "@/modules/folk/folk";
import { getDuels } from "@/modules/duel/duels";
import { getGathering } from "@/modules/yut/rooms";
import { profileHref } from "@/ui/navigation";
import { Dock } from "@/ui/Dock";
import { SignOutButton } from "@/ui/SignOutButton";
import { PlazaWorld } from "@/world/PlazaWorld";
import { Coach } from "./Coach";
import styles from "./page.module.css";

export default async function PlazaPage() {
  const user = await requireUser();
  const db = getDb();
  const [items, balance, suggested, [recent], missions, attendance, gathering, duels, folk, events, news, letters, gifted, people] = await Promise.all([
    getEquippedItems(db, user.id),
    getBalance(db, user.id),
    getSuggestedGame(db, user.id),
    getRecentRuns(db, user.id, 1),
    getMissions(db, user.id),
    getAttendance(db, user.id),
    getGathering(db, user.id),
    getDuels(db, user.id),
    getFolk(db, user.id),
    getEvents(db, user.id),
    getNews(db, user.id),
    getSuggestionNews(db, user.id, hasRole(user, "moderator")),
    hasWelcomeGift(db, user.id),
    hasRole(user, "admin") ? countActive(db) : 0,
  ]);
  const challenge = duels.find((d) => !d.playing && !d.mine);
  // 받을 보상이 있는 것, 진행 중인 것, 이레 안에 시작하는 것 순서로 하나만 알린다.
  const now = new Date(), shown = events.filter((e) => !e.paused), event = shown.find((e) => e.ready) ?? shown.find((e) => e.phase === "live") ?? shown.find((e) => e.phase === "upcoming" && e.start.getTime() - now.getTime() < 7 * 86_400_000);
  const daily = missions.filter((m) => m.period === "daily");
  const recentGame = recent && findGame(recent.gameId);
  return (
    <main className={styles.plaza}>
      <PlazaWorld items={items} folk={folk} />
      <header className={styles.top}>
        <div>
          <h1 className={styles.wordmark}>폴리랜드</h1>
          <ul className={styles.today}>
            <WelcomeGift waiting={!gifted} points={WELCOME_POINTS} />
            {news.received > 0 && <li data-call>선물 <Link href="/notices">{news.received.toLocaleString("ko-KR")}포인트가 왔어요</Link></li>}
            {letters.replies > 0 && <li data-call>건의함 <Link href="/suggestions">답장이 왔어요</Link></li>}
            {news.notice && <li data-call={news.notice.unread || undefined}>공지 <Link href="/notices">{news.notice.title}</Link></li>}
            <li data-call={!attendance.done || undefined} data-guide="attendance">출석 <Link href="/attendance">{attendance.done ? `${attendance.streak}일째 완료` : `오늘 ${attendance.reward}포인트 받기`}</Link></li>
            {event && <li data-call={!!event.ready || undefined}>{event.title} <Link href="/events">{event.ready ? `보상 ${event.ready}개 받기` : event.phase === "live" ? `${event.missions.filter((m) => m.done).length} / ${event.missions.length} 완료` : daysUntil(event.start, now)}</Link></li>}
            {challenge && <li data-call>대결 <Link href={`/duel/${challenge.id}`}>{challenge.names[0]}님이 {challenge.title} 상대를 기다려요{challenge.stake ? ` (${challenge.stake}포인트)` : ""}</Link></li>}
            {gathering && <li data-call>윷놀이 <Link href={`/yut/${gathering.id}`}>{gathering.people}명이 모였어요</Link></li>}
            {suggested && <li>추천 게임 <Link href={`/arcade/${suggested.id}`}>{suggested.title}</Link></li>}
            {recentGame && <li>최근 기록 <Link href={`/arcade/${recentGame.id}`}>{recentGame.title} {formatScore(recentGame, recent.score)}</Link></li>}
            {daily.length > 0 && <li>오늘의 미션 <Link href="/missions">{daily.filter((m) => m.done).length} / {daily.length} 완료</Link></li>}
            {hasRole(user, "moderator") && <li data-call={letters.waiting > 0 || undefined}><Link href="/admin">운영실</Link>{letters.waiting > 0 && <Link href="/admin?tab=suggestions">새 건의 {letters.waiting}개</Link>}</li>}
            {people > 0 && <Sprinkle people={people} each={GRANT_MAX.everyone} total={GRANT_MAX.total} />}
            <li><Link href="/guide">처음 안내</Link><Link href="/suggestions">건의함</Link></li>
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
        {!user.guidedAt && <Coach />}
        <p className={styles.hint}>
          <span className={styles.keys}>방향키나 WASD로 걷고, 간판이나 주민 앞에서 Enter를 눌러요</span>
          <span className={styles.touch}>바닥을 누르고 있으면 걸어가고, 간판이나 주민을 누르면 돼요</span>
        </p>
        <div className={styles.menu} data-guide="menu"><Dock current="/" /></div>
      </div>
    </main>
  );
}
