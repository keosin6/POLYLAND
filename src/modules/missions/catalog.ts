export type MissionPeriod = "daily" | "weekly";
/** runs: 기록 수, games: 서로 다른 게임 수, points: 게임으로 받은 포인트, days: 기록을 남긴 날 수 */
export type MissionMetric = "runs" | "games" | "points" | "days";

export interface MissionSeed { id: string; period: MissionPeriod; title: string; metric: MissionMetric; filter?: { gameId: string }; target: number; rewardPoints: number }

/** 미션의 원본. `pnpm db:seed`가 DB에 맞춘다. 잠시 끄려면 DB의 active를 바꾼다. id에는 쌍점(:)을 쓰지 않는다. */
export const MISSIONS: readonly MissionSeed[] = [
  { id: "daily.runs-3", period: "daily", title: "기록 세 번 남기기", metric: "runs", target: 3, rewardPoints: 20 },
  { id: "daily.games-2", period: "daily", title: "두 가지 게임에서 기록 남기기", metric: "games", target: 2, rewardPoints: 20 },
  { id: "daily.points-50", period: "daily", title: "게임으로 50포인트 모으기", metric: "points", target: 50, rewardPoints: 20 },
  { id: "weekly.runs-20", period: "weekly", title: "기록 스무 번 남기기", metric: "runs", target: 20, rewardPoints: 120 },
  { id: "weekly.games-3", period: "weekly", title: "세 가지 게임에서 기록 남기기", metric: "games", target: 3, rewardPoints: 80 },
  { id: "weekly.days-4", period: "weekly", title: "나흘 동안 기록 남기기", metric: "days", target: 4, rewardPoints: 100 },
];
