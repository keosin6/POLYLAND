import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb } from "@/db";
import { findGame, formatScore, modeTitle } from "@/games/catalog";
import { requireUser } from "@/modules/auth/session";
import { titleOf } from "@/modules/avatar/catalog";
import { getPublicProfile } from "@/modules/profile/public";
import { AvatarPreview } from "@/ui/AvatarPreview";
import { SectionPage } from "@/ui/SectionPage";
import styles from "./profile.module.css";

type Props = { params: Promise<{ nickname: string }> };

/** 주소의 닉네임. 깨진 주소면 없는 회원으로 처리한다. */
async function load(raw: string) {
  let nickname: string;
  try {
    nickname = decodeURIComponent(raw);
  } catch {
    return null;
  }
  return getPublicProfile(getDb(), nickname);
}

export const metadata: Metadata = { title: "프로필" };

export default async function ProfilePage({ params }: Props) {
  const user = await requireUser();
  const profile = await load((await params).nickname);
  if (!profile) notFound();
  const joined = profile.joinedAt.toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul", year: "numeric", month: "long", day: "numeric" });
  const title = titleOf(profile.items);
  return (
    <SectionPage href="/hall" title={profile.nickname} summary={`${joined}에 폴리랜드에 왔어요`} icon="avatar">
      <div className={styles.layout}>
        <div className={styles.portrait}>
          <AvatarPreview items={profile.items} scale={6} animated scenery />
          {profile.userId === user.id && <Link href="/avatar">의상실에서 갈아입기</Link>}
        </div>
        <div>
          {title && <p className={styles.title}>{title}</p>}
          <dl className={styles.summary}>
            <div><dt>종합 순위</dt><dd>{profile.overall ? `${profile.overall.rank}위` : "없음"}</dd></div>
            <div><dt>종합 점수</dt><dd>{profile.overall ? `${profile.overall.points}점` : "없음"}</dd></div>
            <div><dt>남긴 기록</dt><dd>{profile.runs.toLocaleString("ko-KR")}번</dd></div>
            <div><dt>업적</dt><dd>{profile.achievements.length}개</dd></div>
          </dl>
          <h2 className={styles.heading}>최고 기록</h2>
          {profile.bests.length ? (
            <ul className={styles.bests}>
              {profile.bests.map((b) => {
                const game = findGame(b.gameId)!, mode = modeTitle(game, b.mode);
                return (
                  <li key={`${b.gameId}.${b.mode}`}>
                    <Link href={`/hall?game=${b.gameId}${mode ? `&mode=${b.mode}` : ""}`}>{game.title}{mode && ` ${mode}`}</Link>
                    <strong>{formatScore(game, b.score)}</strong>
                    <span>{b.rank}위</span>
                  </li>
                );
              })}
            </ul>
          ) : <p>아직 남긴 기록이 없어요.</p>}
          {profile.achievements.length > 0 && (
            <>
              <h2 className={styles.heading}>최근에 달성한 업적</h2>
              <ul className={styles.recent}>{profile.achievements.slice(0, 5).map((a) => <li key={a.title}>{a.title}</li>)}</ul>
            </>
          )}
        </div>
      </div>
    </SectionPage>
  );
}
