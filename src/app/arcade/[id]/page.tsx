import type { Metadata } from "next";
import Link from "@/ui/Link";
import { notFound } from "next/navigation";
import { getDb } from "@/db";
import { findGame, formatScore, modesOf, modeTitle } from "@/games/catalog";
import { GameShell } from "@/games/GameShell";
import type { GameManifest } from "@/games/sdk/types";
import { formatKst } from "@/lib/time";
import { requireUser } from "@/modules/auth/session";
import { getEquippedItems } from "@/modules/profile/profile";
import { titleOf } from "@/modules/avatar/catalog";
import { getBoards } from "@/modules/ranking/ranking";
import { getBests, getRecentRuns, getRewardToday } from "@/modules/runs/runs";
import { AvatarPreview } from "@/ui/AvatarPreview";
import { profileHref } from "@/ui/navigation";
import { SectionPage } from "@/ui/SectionPage";
import styles from "./game.module.css";

type Props = { params: Promise<{ id: string }> };

const HOW_TO: Record<string, readonly string[]> = {
  "2048": ["방향키나 WASD로 밀고, 휴대폰에서는 판 위를 쓸어 넘겨요.", "같은 숫자가 만나면 합쳐지고 그만큼 점수를 얻어요.", "더 움직일 수 없으면 끝나요. 원할 때 끝내도 점수가 남아요."],
  minesweeper: ["누르면 칸이 열려요. 첫 칸은 언제나 안전해요.", "마우스 오른쪽 단추, 길게 누르기, F 키로 깃발을 꽂아요.", "둘레에 깃발을 다 꽂은 숫자를 누르면 나머지가 한 번에 열려요.", "안전한 칸을 모두 열면 첫 칸부터 걸린 시간이 기록돼요."],
  reaction: ["등불이 켜지는 순간 화면이나 스페이스 키를 눌러요.", "다섯 번의 평균이 기록이에요. 미리 누르면 그 차례를 다시 해요."],
  "block-stack": ["좌우로 옮기고 위쪽 키로 돌려 가로줄을 빈틈없이 채워요.", "스페이스로 바로 놓고, C로 조각을 보관해요. 휴대폰에서는 아래 단추를 써요.", "여러 줄을 한 번에 지우고 단계가 높을수록 점수가 커요."],
  snake: ["방향키나 WASD로 돌고, 휴대폰에서는 판 위를 쓸어 넘겨요.", "사과를 먹으면 길어지고 빨라져요. 벽이나 몸에 닿으면 끝나요."],
  "bubble-shooter": ["겨눈 곳으로 방울을 쏴요. 키보드는 좌우 키와 스페이스를 써요.", "같은 색 셋이 모이면 터지고, 매달릴 곳을 잃은 방울은 떨어져 두 배 점수를 줘요.", "다섯 번 못 터뜨리면 한 줄이 내려와요. 방울이 점선을 넘으면 끝나요."],
  "endless-run": ["스페이스나 화면을 눌러 뛰고, 아래쪽 키로 숙여요.", "상자와 기둥은 뛰어넘고, 매달린 간판은 숙여서 지나요. 갈수록 빨라져요."],
  solitaire: ["카드를 누르고 옮길 곳을 눌러요. 같은 카드를 한 번 더 누르면 완성 칸으로 올라가요.", "색을 번갈아 하나씩 작아지게 쌓고, 빈 줄에는 K만 놓아요.", "완성 칸의 카드 한 장에 10점이에요. 모두 올리면 적게 움직일수록 덤이 커요."],
  sudoku: ["가로줄, 세로줄, 굵은 상자마다 1부터 9까지 한 번씩 넣어요.", "칸을 고르고 숫자를 눌러요. N 키나 메모 단추로 후보를 적어 둬요.", "겹치는 숫자는 밑줄로 알려 줘요. 모두 채우면 걸린 시간이 기록돼요."],
  gomoku: ["내가 검은 돌로 먼저 둬요. 가로, 세로, 대각선으로 다섯 알을 먼저 이으면 이겨요.", "금지된 자리는 없고, 여섯 알 이상도 이긴 것으로 쳐요. 적은 수로 이길수록 좋은 기록이에요.", "휴대폰에서는 자리를 고르고 한 번 더 눌러 둬요."],
  "tic-tac-toe": ["가로, 세로, 대각선으로 세 칸을 먼저 이으면 이겨요.", "다섯 판을 두고 이기면 3점, 비기면 1점이에요. 짝수 판은 상대가 먼저 둬요."],
  "memory-cards": ["카드를 두 장씩 뒤집어 같은 그림을 찾아요.", "적게 뒤집을수록 좋은 기록이에요."],
  "number-guess": ["서로 다른 숫자로 된 비밀 번호를 맞혀요.", "숫자와 자리가 모두 맞으면 스트라이크, 숫자만 맞으면 볼이에요.", "적은 횟수로 맞힐수록 좋은 기록이에요."],
  fishing: ["화면이나 스페이스를 눌러 던지고, 찌가 잠기면 바로 눌러요.", "누르면 칸이 올라가고 떼면 내려가요. 물고기가 칸 안에 있으면 칸이 초록으로 바뀌고 끌려와요.", "다섯 번 던져 낚은 길이를 모두 더해요. 미리 당기면 한 번을 놓쳐요."],
  "whack-a-mole": ["30초 동안 튀어나온 두더지를 눌러요. 숫자 키 1~9도 쓸 수 있어요.", "두더지 10점, 금빛 두더지 30점이에요. 고양이는 20점, 빈 구멍은 5점을 잃어요."],
  typing: ["떨어지는 낱말을 그대로 치고 Enter를 눌러 지워요.", "낱말 다섯 개를 놓치면 끝나요. 지운 낱말의 타수가 점수예요."],
};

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
              </dl>
            </>
          )}
          <Link href="/arcade">다른 게임 보기</Link>
        </aside>
      </div>
    </SectionPage>
  );
}
