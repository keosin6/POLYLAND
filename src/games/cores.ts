import { core2048 } from "./2048/core";
import { minesweeperCore } from "./minesweeper/core";
import { numberGuessCore } from "./number-guess/core";
import { memoryCore } from "./memory-cards/core";
import { ticTacToeCore } from "./tic-tac-toe/core";
import { gomokuCore } from "./gomoku/core";
import { sudokuCore } from "./sudoku/core";
import { solitaireCore } from "./solitaire/core";
import { snakeCore } from "./snake/core";
import { blockStackCore } from "./block-stack/core";
import { endlessRunCore } from "./endless-run/core";
import { bubbleCore } from "./bubble-shooter/core";
import { whackCore } from "./whack-a-mole/core";
import { typingCore } from "./typing/core";
import { fishingCore } from "./fishing/core";
import { reactionCore } from "./reaction/core";
import type { GameCore } from "./sdk/types";

/** 게임 id → 규칙. 서버의 점수 검증이 사용한다. */
export const GAME_CORES: Readonly<Record<string, GameCore>> = {
  "2048": core2048,
  minesweeper: minesweeperCore,
  reaction: reactionCore,
  "number-guess": numberGuessCore,
  "memory-cards": memoryCore,
  "tic-tac-toe": ticTacToeCore,
  gomoku: gomokuCore,
  sudoku: sudokuCore,
  solitaire: solitaireCore,
  snake: snakeCore,
  "block-stack": blockStackCore,
  "endless-run": endlessRunCore,
  "bubble-shooter": bubbleCore,
  "whack-a-mole": whackCore,
  typing: typingCore,
  fishing: fishingCore,
};
