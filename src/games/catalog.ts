import type { GameManifest, GameMode } from "./sdk/types";

/** 폴리랜드의 모든 게임. 오락실 화면, 랭킹, DB 시드가 이 목록에서 나온다. */
export const GAME_CATALOG: readonly GameManifest[] = [
  { id: "2048", title: "2048", tagline: "같은 숫자를 밀어 합치기", genre: "퍼즐", verification: "replay", scoreOrder: "desc", scoreLabel: "점", reward: { dailyCap: 150, tiers: { default: [[20_000, 60], [10_000, 40], [5000, 25], [2000, 12], [500, 5]] } }, status: "live" },
  { id: "minesweeper", title: "지뢰찾기", tagline: "숫자를 읽고 안전한 칸만 열기", genre: "퍼즐", verification: "server", scoreOrder: "asc", scoreLabel: "초", timed: true, modes: [{ id: "easy", title: "초급", weight: 0.6 }, { id: "normal", title: "중급", weight: 0.8 }, { id: "hard", title: "고급" }], reward: { dailyCap: 200, tiers: { easy: [[60_000, 15], [null, 10]], normal: [[240_000, 45], [null, 35]], hard: [[480_000, 100], [null, 80]] } }, status: "live" },
  { id: "reaction", title: "반응속도 테스트", tagline: "신호가 바뀌는 순간 누르기", genre: "액션", verification: "bounded", scoreOrder: "asc", scoreLabel: "ms", reward: { dailyCap: 30, tiers: { default: [[250, 6], [350, 4], [null, 2]] } }, status: "live" },
  { id: "block-stack", title: "블록 쌓기", tagline: "빈틈없이 쌓아 줄 지우기", genre: "퍼즐", verification: "replay", scoreOrder: "desc", scoreLabel: "점", reward: { dailyCap: 150, tiers: { default: [[30_000, 60], [12_000, 35], [5000, 20], [1500, 8]] } }, status: "live" },
  { id: "snake", title: "스네이크", tagline: "부딪히지 않고 길어지기", genre: "액션", verification: "replay", scoreOrder: "desc", scoreLabel: "점", reward: { dailyCap: 120, tiers: { default: [[600, 50], [350, 30], [180, 15], [60, 5]] } }, status: "live" },
  { id: "bubble-shooter", title: "버블 슈터", tagline: "같은 색 셋을 모아 터뜨리기", genre: "액션", verification: "replay", scoreOrder: "desc", scoreLabel: "점", reward: { dailyCap: 120, tiers: { default: [[6000, 50], [3000, 30], [1200, 15], [400, 5]] } }, status: "live" },
  { id: "endless-run", title: "무한 달리기", tagline: "뛰어넘고 숙이며 멀리멀리", genre: "액션", verification: "replay", scoreOrder: "desc", scoreLabel: "m", reward: { dailyCap: 100, tiers: { default: [[1500, 40], [800, 25], [400, 12], [150, 5]] } }, status: "live" },
  { id: "solitaire", title: "솔리테어", tagline: "혼자 정리하는 카드 한 벌", genre: "카드", verification: "server", scoreOrder: "desc", scoreLabel: "점", reward: { dailyCap: 130, tiers: { default: [[520, 60], [300, 25], [150, 12], [70, 5]] } }, status: "live" },
  { id: "sudoku", title: "스도쿠", tagline: "겹치지 않게 1부터 9까지", genre: "두뇌", verification: "server", scoreOrder: "asc", scoreLabel: "초", timed: true, modes: [{ id: "easy", title: "초급", weight: 0.6 }, { id: "normal", title: "중급", weight: 0.8 }, { id: "hard", title: "고급" }], reward: { dailyCap: 160, tiers: { easy: [[240_000, 20], [null, 15]], normal: [[480_000, 45], [null, 35]], hard: [[900_000, 80], [null, 65]] } }, status: "live" },
  { id: "gomoku", title: "오목", tagline: "다섯 알을 먼저 잇기", genre: "보드", verification: "server", scoreOrder: "asc", scoreLabel: "수", modes: [{ id: "easy", title: "초급", weight: 0.6 }, { id: "hard", title: "고급" }], reward: { dailyCap: 100, tiers: { easy: [[null, 8]], hard: [[20, 30], [null, 25]] } }, status: "live" },
  { id: "tic-tac-toe", title: "틱택토", tagline: "세 칸으로 끝나는 짧은 승부", genre: "보드", verification: "server", scoreOrder: "desc", scoreLabel: "점", reward: { dailyCap: 40, tiers: { default: [[13, 10], [9, 7], [5, 4], [2, 2]] } }, status: "live" },
  { id: "memory-cards", title: "기억력 카드", tagline: "뒤집어 짝 맞추기", genre: "두뇌", verification: "server", scoreOrder: "asc", scoreLabel: "번", modes: [{ id: "easy", title: "초급", weight: 0.6 }, { id: "hard", title: "고급" }], reward: { dailyCap: 100, tiers: { easy: [[12, 12], [18, 8], [null, 5]], hard: [[32, 30], [45, 22], [null, 14]] } }, status: "live" },
  { id: "number-guess", title: "숫자 맞히기", tagline: "힌트로 좁혀 가는 추리", genre: "두뇌", verification: "server", scoreOrder: "asc", scoreLabel: "번", modes: [{ id: "easy", title: "세 자리", weight: 0.6 }, { id: "hard", title: "네 자리" }], reward: { dailyCap: 80, tiers: { easy: [[4, 8], [null, 4]], hard: [[5, 20], [7, 14], [null, 8]] } }, status: "live" },
  { id: "fishing", title: "낚시", tagline: "물가에서 기다리는 한 마리", genre: "힐링", verification: "replay", scoreOrder: "desc", scoreLabel: "cm", reward: { dailyCap: 60, tiers: { default: [[220, 20], [140, 13], [70, 7], [10, 3]] } }, status: "live" },
  { id: "whack-a-mole", title: "두더지 잡기", tagline: "튀어나온 두더지만 톡톡", genre: "액션", verification: "bounded", scoreOrder: "desc", scoreLabel: "점", reward: { dailyCap: 40, tiers: { default: [[450, 10], [300, 7], [150, 4], [50, 2]] } }, status: "live" },
  { id: "typing", title: "타자 게임", tagline: "떨어지는 낱말 따라 치기", genre: "액션", verification: "bounded", scoreOrder: "desc", scoreLabel: "타", reward: { dailyCap: 40, tiers: { default: [[600, 12], [300, 8], [120, 4], [30, 2]] } }, status: "live" },
];

export const DEFAULT_MODES: readonly GameMode[] = [{ id: "default", title: "기본" }];
export const findGame = (id: string) => GAME_CATALOG.find((g) => g.id === id);
export const modesOf = (game: GameManifest) => game.modes ?? DEFAULT_MODES;

/** 상한을 적용하기 전의 보상. */
export function rewardFor(game: GameManifest, mode: string, score: number): number {
  const reached = (bound: number | null) => bound === null || (game.scoreOrder === "desc" ? score >= bound : score <= bound);
  return game.reward?.tiers[mode]?.find(([bound]) => reached(bound))?.[1] ?? 0;
}

/** 난이도가 하나뿐이면 이름을 붙이지 않는다. */
export const modeTitle = (game: GameManifest, id: string) => (game.modes ? game.modes.find((m) => m.id === id)?.title : undefined);

export function formatScore(game: GameManifest, score: number): string {
  if (game.scoreLabel === "초") return `${(score / 1000).toFixed(2)}초`;
  return `${score.toLocaleString("ko-KR")}${game.scoreLabel}`;
}
