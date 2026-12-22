import { core2048 } from "./2048/core";
import { minesweeperCore } from "./minesweeper/core";
import { reactionCore } from "./reaction/core";
import type { GameCore } from "./sdk/types";

/** 게임 id → 규칙. 서버의 점수 검증이 사용한다. */
export const GAME_CORES: Readonly<Record<string, GameCore>> = {
  "2048": core2048,
  minesweeper: minesweeperCore,
  reaction: reactionCore,
};
