import type { Metadata } from "next";
import Link from "@/ui/Link";
import { notFound } from "next/navigation";
import { getDb } from "@/db";
import { findGame, formatScore, modesOf, modeTitle } from "@/games/catalog";
import { GameShell } from "@/games/GameShell";
import { HOW_TO } from "@/games/howTo";
import type { GameManifest } from "@/games/sdk/types";
import { formatKst } from "@/lib/time";
import { requireUser } from "@/modules/auth/session";
import { getEquippedItems } from "@/modules/profile/profile";
import { titleOf } from "@/modules/avatar/catalog";
import { lookPerk } from "@/modules/avatar/perks";
import { getBoards } from "@/modules/ranking/ranking";
import { getBests, getRecentRuns, getRewardToday } from "@/modules/runs/runs";
import { AvatarPreview } from "@/ui/AvatarPreview";
import { profileHref } from "@/ui/navigation";
import { SectionPage } from "@/ui/SectionPage";
import styles from "./game.module.css";

type Props = { params: Promise<{ id: string }> };

const formatBound = (game: GameManifest, bound: number) => (game.scoreLabel === "초" ? `${bound / 1000}초` : formatScore(game, bound));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: findGame((await params).id)?.title ?? "게임" };
}

export default async function GamePage({ params }: Props) {
  const user = await requireUser();
  const game = findGame((await params).id);
  if (!game || game.status !== "live") notFound();
  const [allBests, recent, rewardToday, boards, equipped] = await Promise.all([getBests(getDb(), user.id), getRecentRuns(getDb(), user.id, 5, game.id), getRewardToday(getDb(), user.id, game.id), getBoards(getDb(), "week", { gameId: game.id }), getEquippedItems(getDb(), user.id)]);
  const modes = modesOf(game);
  const leaders = modes.map((m) => ({ mode: m, first: boards.find((b) => b.mode === m.id && b.rank === 1) })).filter((l) => l.first);

  return (
    <SectionPage href="/arcade" title={game.title} summary={game.tagline} icon={game.id}>
      <div className={styles.layout}>
        <section className={styles.me} aria-label="내 캐릭터">
          {/* 반응속도는 재는 동안 화면이 조용해야 해서 멈춘 모습을 보인다. */}
          <AvatarPreview items={equipped} scale={3} scenery animated={game.id !== "reaction"} />
          <p><strong>{user.nickname}</strong>{titleOf(equipped)}</p>
        </section>
        <GameShell gameId={game.id} howTo={HOW_TO[game.id] ?? []} avatar={equipped} />
        <aside className={styles.records} aria-label="내 기록">
          <h2>내 최고 기록</h2>
          <dl>
            {modes.map((m) => {
              const best = allBests.find((b) => b.gameId === game.id && b.mode === m.id);
              return (
                <div key={m.id}>
                  <dt>{modes.length > 1 ? m.title : "전체"}</dt>
                  <dd>{best ? formatScore(game, best.score) : "아직 없음"}</dd>
                </div>
              );
            })}
          </dl>
          {recent.length > 0 && (
            <>
              <h2>최근 기록</h2>
              <ol>
                {recent.map((r) => (
                  <li key={r.id}>
                    <span>{formatScore(game, r.score)}</span>
                    <small>{[modeTitle(game, r.mode), formatKst(r.endedAt)].filter(Boolean).join(", ")}</small>
                  </li>
                ))}
              </ol>
            </>
          )}
          <h2>이번 주 1위</h2>
          <dl>
            {leaders.map(({ mode, first }) => (
              <div key={mode.id}>
                <dt>{modeTitle(game, mode.id)} <Link href={profileHref(first!.nickname)}>{first!.nickname}</Link></dt>
                <dd>{formatScore(game, first!.score)}</dd>
              </div>
            ))}
            <div><dt><Link href={`/hall?game=${game.id}&period=week`}>{leaders.length ? "순위 모두 보기" : "아직 비어 있어요"}</Link></dt></div>
          </dl>
          {game.reward && (
            <>
              <h2>포인트 보상</h2>
              <dl>
                {modes.flatMap((m) => game.reward!.tiers[m.id]!.map(([bound, points]) => (
                  <div key={`${m.id}${points}`}>
                    <dt>{[modeTitle(game, m.id), bound === null ? "기록을 남기면" : `${formatBound(game, bound)} ${game.scoreOrder === "desc" ? "이상" : "이내"}`].filter(Boolean).join(" ")}</dt>
                    <dd>{points}</dd>
                  </div>
                )))}
                <div><dt>오늘 받은 포인트</dt><dd>{rewardToday} / {game.reward.dailyCap}</dd></div>
                <div><dt>코디 덤 (하루 상한과 따로)</dt><dd>+{lookPerk(equipped)}%</dd></div>
              </dl>
            </>
          )}
          <Link href="/arcade">다른 게임 보기</Link>
        </aside>
      </div>
    </SectionPage>
  );
}
