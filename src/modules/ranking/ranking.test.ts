import { expect, it } from "vitest";
import { overallRanking, placementPoints, type BoardEntry } from "./ranking";

const entry = (userId: string, gameId: string, rank: number, mode = "default", achievedAt = 0): BoardEntry => ({ userId, nickname: userId, gameId, mode, rank, achievedAt, score: 1 });

it("순위 점수는 내려갈수록 줄고 10점 아래로 가지 않는다", () => {
  expect([1, 2, 3, 4, 5, 6, 7, 34, 35, 36, 900].map(placementPoints)).toEqual([100, 90, 82, 75, 70, 68, 66, 12, 10, 10, 10]);
});

it("게임마다 가장 좋은 난이도만 더하고 쉬운 난이도는 덜 쳐준다", () => {
  const boards = [entry("a", "minesweeper", 1, "easy"), entry("a", "minesweeper", 2, "hard"), entry("b", "minesweeper", 1, "normal"), entry("a", "2048", 3), entry("b", "reaction", 1)];
  expect(overallRanking(boards)).toEqual([
    { userId: "b", nickname: "b", points: 180, games: 2, rank: 1 },
    { userId: "a", nickname: "a", points: 172, games: 2, rank: 2 },
  ]);
});

it("동점이면 먼저 달성한 사람이 위다", () => {
  const ranks = overallRanking([entry("late", "2048", 1, "default", 20), entry("early", "reaction", 1, "default", 10)]);
  expect(ranks.map((r) => r.userId)).toEqual(["early", "late"]);
});
