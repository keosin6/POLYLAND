import { chooseMove, type AnyState, type DuelGameId } from "@/modules/duel/games";
import type { Level } from "@/modules/duel/types";

export interface Question { id: number; game: DuelGameId; state: AnyState; level: Level }
/** 생각하는 동안 화면이 멈추지 않도록 따로 돈다. */
self.onmessage = ({ data }: MessageEvent<Question>) => self.postMessage({ id: data.id, move: chooseMove(data.game, data.state, { level: data.level, random: Math.random, clock: () => performance.now() }) });
