import type { ComponentType } from "react";
import type { ReplayLog } from "./sdk/types";

export interface GameViewProps {
  mode: string;
  /** 내 캐릭터가 입은 아이템. 게임 안에 내 모습을 그릴 때 쓴다. */
  avatar: readonly string[];
  /** replay와 bounded 방식에서만 전달된다. server 방식에서는 시드를 알리지 않는다. */
  seed: string | null;
  /** server 방식의 첫 공개 상태. */
  initial: unknown;
  /** server 방식: 입력 하나를 보내고 새 공개 상태를 받는다. 실패하면 null이며, 이유는 게임 틀이 보여 준다. */
  send(input: unknown): Promise<unknown>;
  /** replay와 bounded 방식: 끝난 판의 입력 기록을 낸다. */
  finish(log: ReplayLog): void;
}

/** 게임 id → 화면. 필요할 때만 내려받도록 동적 import로 등록한다. */
export const GAME_VIEWS: Readonly<Record<string, () => Promise<{ default: ComponentType<GameViewProps> }>>> = {
  "2048": () => import("./2048/View"),
  minesweeper: () => import("./minesweeper/View"),
  reaction: () => import("./reaction/View"),
  "number-guess": () => import("./number-guess/View"),
  "memory-cards": () => import("./memory-cards/View"),
  "tic-tac-toe": () => import("./tic-tac-toe/View"),
  gomoku: () => import("./gomoku/View"),
  sudoku: () => import("./sudoku/View"),
  solitaire: () => import("./solitaire/View"),
  snake: () => import("./snake/View"),
  "block-stack": () => import("./block-stack/View"),
  "endless-run": () => import("./endless-run/View"),
  "bubble-shooter": () => import("./bubble-shooter/View"),
  "whack-a-mole": () => import("./whack-a-mole/View"),
  typing: () => import("./typing/View"),
  fishing: () => import("./fishing/View"),
};
