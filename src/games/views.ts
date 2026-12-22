import type { ComponentType } from "react";

export interface GameViewProps {
  runId: string;
  mode: string;
  /** replay 방식일 때만 전달된다. server 방식에서는 시드를 알리지 않는다. */
  seed?: string;
}

/** 게임 id → 화면. 필요할 때만 내려받도록 동적 import로 등록한다. 예: "2048": () => import("./2048/View") */
export const GAME_VIEWS: Readonly<Record<string, () => Promise<{ default: ComponentType<GameViewProps> }>>> = {};
