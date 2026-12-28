import type { Db } from "@/db";
import { formatScore, GAME_CATALOG, modesOf } from "@/games/catalog";
import { getAchievementRanking } from "@/modules/achievements/achievements";
import { getBoards, getLooks, overallRanking } from "./ranking";

interface Line { userId: string; nickname: string; rank: number; value: string }
export interface HallBoard {
  id: string;
  title: string;
  /** 무엇을 겨루는지 한 줄 */
  about: string;
  top: { nickname: string; rank: number; value: string }[];
  mine: { rank: number; value: string } | null;
  /** 순위 전체를 보는 화면과, 기록을 세우러 가는 게임 */
  href: string;
  play?: string;
}
export interface Hall { boards: HallBoard[]; podium: string[][]; champions: Record<string, string[]> }
const TOP = 5;

/** 전당 안에 전시하는 모든 순위. 종합 1위부터 3위와 순위마다의 1위는 모습도 함께 가져온다. */
export async function getHall(db: Db, userId: string): Promise<Hall> {
  const [all, week, achievements] = await Promise.all([getBoards(db, "all"), getBoards(db, "week"), getAchievementRanking(db)]);
  const firsts: Record<string, string> = {};
  const board = (id: string, title: string, about: string, lines: readonly Line[], href: string, play?: string): HallBoard => {
    const mine = lines.find((l) => l.userId === userId);
    if (lines[0]) firsts[id] = lines[0].userId;
    return { id, title, about, href, play, mine: mine ? { rank: mine.rank, value: mine.value } : null, top: lines.slice(0, TOP).map(({ nickname, rank, value }) => ({ nickname, rank, value })) };
  };
  const points = (entries: ReturnType<typeof overallRanking>) => entries.map((e) => ({ ...e, value: `${e.points}점` }));
  const overall = overallRanking(all);
  const boards = [
    board("overall", "종합 순위", "모든 게임의 순위 점수를 더했어요", points(overall), "/hall"),
    board("achievements", "업적 순위", "지금까지 달성한 업적의 수예요", achievements.map((e) => ({ ...e, value: `${e.count}개` })), "/hall?game=achievements"),
    board("week", "이번 주 종합", "월요일 0시에 새로 시작해요", points(overallRanking(week)), "/hall?period=week"),
    ...GAME_CATALOG.filter((g) => g.status === "live").map((game) => {
      // 난이도가 있으면 기록이 있는 것 가운데 가장 어려운 난이도를 건다.
      const entries = all.filter((e) => e.gameId === game.id), modes = [...modesOf(game)].sort((a, b) => (b.weight ?? 1) - (a.weight ?? 1));
      const mode = modes.find((m) => entries.some((e) => e.mode === m.id)) ?? modes[0]!;
      return board(game.id, game.title, game.modes ? `${mode.title} 기록이에요` : game.tagline, entries.filter((e) => e.mode === mode.id).map((e) => ({ ...e, value: formatScore(game, e.score) })), `/hall?game=${game.id}${game.modes ? `&mode=${mode.id}` : ""}`, `/arcade/${game.id}`);
    }),
  ];
  const best = overall.slice(0, 3).map((e) => e.userId), looks = await getLooks(db, [...new Set([...best, ...Object.values(firsts)])]);
  return { boards, podium: best.map((id) => looks[id] ?? []), champions: Object.fromEntries(Object.entries(firsts).filter(([id]) => id !== "overall").map(([id, user]) => [id, looks[user] ?? []])) };
}
