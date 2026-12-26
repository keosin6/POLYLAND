/**
 * runs: 보상 기준을 넘긴 기록 수, games: 서로 다른 게임 수, days: 기록을 남긴 날 수,
 * missions: 채운 미션 수, items: 상점에서 사거나 상자에서 얻은 아이템 수,
 * errands: 전해 준 심부름 수, friends: 친한 사이가 된 주민 수,
 * score: 높을수록 좋은 게임의 최고 점수, within: 낮을수록 좋은 게임에서 filter.within 이내의 기록(target은 1)
 */
export type AchievementMetric = "runs" | "games" | "days" | "missions" | "items" | "errands" | "friends" | "score" | "within";
export interface AchievementFilter { gameId?: string; mode?: string; within?: number }

export interface AchievementSeed {
  id: string;
  gameId?: string;
  title: string;
  description: string;
  metric: AchievementMetric;
  filter?: AchievementFilter;
  target: number;
  rewardPoints: number;
  rewardItemId?: string;
  hidden?: boolean;
}

const score = (gameId: string, target: number, title: string, rewardPoints: number, rewardItemId?: string): AchievementSeed =>
  ({ id: `${gameId}.score-${target}`, gameId, title, description: `한 판에 ${target.toLocaleString("ko-KR")}점 얻기`, metric: "score", filter: { gameId, mode: "default" }, target, rewardPoints, rewardItemId });

/** 업적의 원본. `pnpm db:seed`가 DB에 맞춘다. id에는 쌍점(:)을 쓰지 않으며, 공개한 뒤에는 바꾸지 않는다. */
export const ACHIEVEMENTS: readonly AchievementSeed[] = [
  { id: "runs-1", title: "첫 발자국", description: "첫 기록 남기기", metric: "runs", target: 1, rewardPoints: 10, rewardItemId: "title.rookie" },
  { id: "runs-50", title: "몸이 풀렸다", description: "기록 50번 남기기", metric: "runs", target: 50, rewardPoints: 60 },
  { id: "runs-300", title: "불이 꺼지지 않는 오락실", description: "기록 300번 남기기", metric: "runs", target: 300, rewardPoints: 200, rewardItemId: "title.regular" },
  { id: "games-3", title: "골고루", description: "세 가지 게임에서 기록 남기기", metric: "games", target: 3, rewardPoints: 30 },
  { id: "days-7", title: "이레의 순찰", description: "7일 동안 기록 남기기", metric: "days", target: 7, rewardPoints: 60, rewardItemId: "title.steady" },
  { id: "days-30", title: "시계탑지기", description: "30일 동안 기록 남기기", metric: "days", target: 30, rewardPoints: 200, rewardItemId: "background.clock-tower" },
  { id: "missions-10", title: "맡은 일은 끝까지", description: "미션 10개 채우기", metric: "missions", target: 10, rewardPoints: 60 },
  { id: "missions-50", title: "믿고 맡기는 사람", description: "미션 50개 채우기", metric: "missions", target: 50, rewardPoints: 200, rewardItemId: "title.trusted" },
  { id: "items-5", title: "옷장이 생겼다", description: "상점이나 상자에서 아이템 5개 얻기", metric: "items", target: 5, rewardPoints: 40 },
  { id: "items-20", title: "옷장이 모자라다", description: "상점이나 상자에서 아이템 20개 얻기", metric: "items", target: 20, rewardPoints: 200, rewardItemId: "title.stylish" },
  { id: "errands-10", title: "발이 빠른 이웃", description: "주민 심부름 10번 해내기", metric: "errands", target: 10, rewardPoints: 60 },
  { id: "errands-50", title: "마을의 우체부", description: "주민 심부름 50번 해내기", metric: "errands", target: 50, rewardPoints: 200, rewardItemId: "title.courier" },
  { id: "friends-1", title: "첫 친구", description: "주민 한 명과 친한 사이 되기", metric: "friends", target: 1, rewardPoints: 30 },
  { id: "friends-10", title: "모두의 이웃", description: "주민 10명과 친한 사이 되기", metric: "friends", target: 10, rewardPoints: 200, rewardItemId: "title.neighbor" },
  score("2048", 5000, "차곡차곡", 30),
  score("2048", 10_000, "손끝의 계산", 60),
  score("2048", 20_000, "합치기의 달인", 150, "title.merger"),
  { id: "minesweeper.easy", gameId: "minesweeper", title: "앞마당 청소", description: "초급 이기기", metric: "within", filter: { gameId: "minesweeper", mode: "easy" }, target: 1, rewardPoints: 20 },
  { id: "minesweeper.normal", gameId: "minesweeper", title: "들판 청소", description: "중급 이기기", metric: "within", filter: { gameId: "minesweeper", mode: "normal" }, target: 1, rewardPoints: 60 },
  { id: "minesweeper.hard", gameId: "minesweeper", title: "온 마을 청소", description: "고급 이기기", metric: "within", filter: { gameId: "minesweeper", mode: "hard" }, target: 1, rewardPoints: 150, rewardItemId: "title.sweeper" },
  { id: "minesweeper.hard-240", gameId: "minesweeper", title: "바람처럼 쓸고 간 자리", description: "고급을 240초 안에 이기기", metric: "within", filter: { gameId: "minesweeper", mode: "hard", within: 240_000 }, target: 1, rewardPoints: 200, rewardItemId: "hat.laurel", hidden: true },
  { id: "reaction.300", gameId: "reaction", title: "잠이 깼다", description: "평균 300ms 안에 누르기", metric: "within", filter: { gameId: "reaction", mode: "default", within: 300 }, target: 1, rewardPoints: 20 },
  { id: "reaction.250", gameId: "reaction", title: "등불보다 먼저", description: "평균 250ms 안에 누르기", metric: "within", filter: { gameId: "reaction", mode: "default", within: 250 }, target: 1, rewardPoints: 40 },
  { id: "reaction.220", gameId: "reaction", title: "번개 손", description: "평균 220ms 안에 누르기", metric: "within", filter: { gameId: "reaction", mode: "default", within: 220 }, target: 1, rewardPoints: 60, rewardItemId: "title.lightning" },
];
