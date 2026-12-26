import type { GameCore, ReplayLog } from "./types";

export type ReplayResult = { ok: true; score: number; minDurationMs: number } | { ok: false; reason: string } | { ok: false; reason: "no_score"; failed: true };

export interface ReplayLimits {
  maxEvents: number;
  maxTicks: number;
}

/** 클라이언트가 보낸 기록을 처음부터 다시 진행해 점수를 구한다. 클라이언트가 주장한 점수는 받지 않는다. */
export function verifyReplay<S, I>(core: GameCore<S, I>, seed: string, mode: string, log: ReplayLog, limits: ReplayLimits): ReplayResult {
  const reject = (reason: string): ReplayResult => ({ ok: false, reason });
  if (!Number.isSafeInteger(log.endTick) || log.endTick < 0 || log.endTick > limits.maxTicks) return reject("tick_limit");
  if (log.events.length > limits.maxEvents) return reject("event_limit");

  try {
    let state = core.init(seed, mode);
    let now = 0;
    const advanceTo = (tick: number) => {
      for (; now < tick; now++) if (core.tick && !core.result(state).over) state = core.tick(state);
    };
    for (const event of log.events) {
      if (!Number.isSafeInteger(event.tick) || event.tick < now || event.tick > log.endTick) return reject("bad_order");
      advanceTo(event.tick);
      if (core.result(state).over) return reject("input_after_end");
      state = core.apply(state, core.parseInput(event.input));
    }
    advanceTo(log.endTick);
    const { over, score, failed } = core.result(state);
    if (!over) return reject("not_finished");
    if (failed) return { ok: false, reason: "no_score", failed: true };
    return Number.isSafeInteger(score) ? { ok: true, score, minDurationMs: core.minDurationMs?.(state) ?? 0 } : reject("bad_score");
  } catch {
    return reject("illegal_input");
  }
}
