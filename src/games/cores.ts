import type { GameCore } from "./sdk/types";

/** 게임 id → 규칙. 서버의 점수 검증이 사용한다. 예: "2048": game2048Core */
export const GAME_CORES: Readonly<Record<string, GameCore>> = {};
