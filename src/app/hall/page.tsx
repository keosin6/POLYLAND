import type { Metadata } from "next";
import Link from "@/ui/Link";
import { getDb } from "@/db";
import { formatScore, GAME_CATALOG, modesOf } from "@/games/catalog";
import { getAchievementRanking } from "@/modules/achievements/achievements";
import { titleOf } from "@/modules/avatar/catalog";
import { requireUser } from "@/modules/auth/session";
import { getBoards, getLooks, overallRanking, type RankingPeriod } from "@/modules/ranking/ranking";
import { AvatarPreview } from "@/ui/AvatarPreview";
import { profileHref } from "@/ui/navigation";
import { SectionPage } from "@/ui/SectionPage";
import styles from "./hall.module.css";

export const metadata: Metadata = { title: "명예의 전당" };

const PERIODS: readonly (readonly [RankingPeriod, string])[] = [["all", "전체"], ["month", "이번 달"], ["week", "이번 주"]];
const LIMIT = 50;

interface Row { userId: string; nickname: string; rank: number; value: string; detail: string }
type Search = { game?: string | string[]; mode?: string | string[]; period?: string | string[] };

export default async function HallPage({ searchParams }: { searchParams: Promise<Search> }) {
  const user = await requireUser();
  const query = await searchParams;
  const live = GAME_CATALOG.filter((g) => g.status === "live");
  const byAchievement = query.game === "achievements";
  const game = live.find((g) => g.id === query.game);
  const modes = game ? modesOf(game) : [];
  const mode = modes.find((m) => m.id === query.mode) ?? modes[0];
  const period = PERIODS.find(([id]) => id === query.period)?.[0] ?? "all";

  const db = getDb();
  const boards = byAchievement ? [] : await getBoards(db, period, { gameId: game?.id });
  const rows: Row[] = byAchievement
    ? (await getAchievementRanking(db)).map((e) => ({ userId: e.userId, nickname: e.nickname, rank: e.rank, value: `${e.count}개`, detail: "달성한 업적" }))
    : game
    ? boards.filter((e) => e.mode === mode!.id).map((e) => ({ userId: e.userId, nickname: e.nickname, rank: e.rank, value: formatScore(game, e.score), detail: new Date(e.achievedAt).toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul", month: "long", day: "numeric" }) }))
    : overallRanking(boards).map((e) => ({ userId: e.userId, nickname: e.nickname, rank: e.rank, value: `${e.points}점`, detail: `${e.games}가지 게임` }));
  const top = rows.slice(0, 3), rest = rows.slice(3, LIMIT);
  const mine = rows.find((r) => r.userId === user.id);
  const outside = mine && mine.rank > LIMIT ? mine : null;
  const looks = await getLooks(db, [...top, ...rest, ...(outside ? [outside] : [])].map((r) => r.userId));

  const href = (next: { game?: string; mode?: string; period?: string }) => {
    const params = new URLSearchParams(Object.entries({ game: game?.id, mode: game?.modes ? mode?.id : undefined, period, ...next }).filter((e): e is [string, string] => !!e[1] && e[1] !== "all"));
    return params.size ? `/hall?${params}` : "/hall";
  };
  const tabs = (label: string, items: readonly { id: string; title: string; to: string; on: boolean }[]) => (
    <nav className={styles.tabs} aria-label={label}>
      {items.map((t) => <Link key={t.id} href={t.to} aria-current={t.on ? "true" : undefined} scroll={false}>{t.title}</Link>)}
    </nav>
  );
  const title = (r: Row) => { const name = titleOf(looks[r.userId] ?? []); return name && <i>{name}</i>; };
  const row = (r: Row) => (
    <li key={r.userId} data-me={r.userId === user.id || undefined}>
      <span className={styles.rank}>{r.rank}</span>
      <span className={styles.head}><AvatarPreview items={looks[r.userId] ?? []} scale={3} /></span>
      <span className={styles.name}><Link href={profileHref(r.nickname)}>{r.nickname}</Link>{title(r)}</span>
      <strong>{r.value}</strong>
      <small>{r.detail}</small>
    </li>
  );

  return (
    <SectionPage href="/hall">
      <div className={styles.filters}>
        {tabs("랭킹 종류", [{ id: "overall", title: "종합", to: href({ game: undefined, mode: undefined }), on: !game && !byAchievement }, ...live.map((g) => ({ id: g.id, title: g.title, to: href({ game: g.id, mode: undefined }), on: g === game })), { id: "achievements", title: "업적", to: "/hall?game=achievements", on: byAchievement }])}
        {game?.modes && tabs("난이도", modes.map((m) => ({ id: m.id, title: m.title, to: href({ mode: m.id }), on: m === mode })))}
        {!byAchievement && tabs("기간", PERIODS.map(([id, title]) => ({ id, title, to: href({ period: id }), on: id === period })))}
      </div>
      {rows.length ? (
        <div className={styles.board}>
          <ol className={styles.podium} aria-label="1위부터 3위">
            {top.map((r) => (
              <li key={r.userId} data-rank={r.rank}>
                <AvatarPreview items={looks[r.userId] ?? []} scale={r.rank === 1 ? 4 : 3} view="wide" animated />
                <div>
                  <b>{r.rank}</b>
                  <Link href={profileHref(r.nickname)}>{r.nickname}</Link>
                  {title(r)}
                  <strong>{r.value}</strong>
                </div>
              </li>
            ))}
          </ol>
          {(rest.length > 0 || outside) && <ol className={styles.list} aria-label="4위부터">{rest.map(row)}{outside && row(outside)}</ol>}
          <p className={styles.mine}>{mine ? `나는 ${rows.length}명 가운데 ${mine.rank}위예요.` : "아직 이 순위에 내 기록이 없어요."}</p>
        </div>
      ) : (
        <p className={styles.empty}>{byAchievement ? "아직 업적을 달성한 사람이 없어요." : period === "all" ? "아직 기록이 없어요." : `${PERIODS.find(([id]) => id === period)![1]}에는 아직 기록이 없어요.`} <Link href={game ? `/arcade/${game.id}` : "/arcade"}>첫 기록 남기러 가기</Link></p>
      )}
      {!game && !byAchievement && <p className={styles.rule}>게임마다 순위에 따라 점수를 받아요. 1위 100점, 2위 90점, 3위 82점, 4위 75점, 5위 70점이고, 그 아래로는 2점씩 줄어 최소 10점이에요. 난이도가 있는 게임은 점수가 가장 높은 난이도 하나만 더하고, 쉬운 난이도는 60%나 80%로 계산해요.</p>}
      {!byAchievement && period !== "all" && <p className={styles.rule}>{period === "week" ? "주간 랭킹은 월요일 0시에 새로 시작해요." : "월간 랭킹은 매달 1일 0시에 새로 시작해요."}</p>}
    </SectionPage>
  );
}
