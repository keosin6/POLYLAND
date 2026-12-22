import { expect, it } from "vitest";
import { FASTEST, reactionCore as core, ROUNDS, SLOWEST } from "./core";

it("다섯 번의 평균을 기록하고, 기다린 시간까지 최소 시간으로 친다", () => {
  let state = core.init("seed", "default");
  expect(state.delays).toHaveLength(ROUNDS);
  for (const time of [200, 210, 220, 230, 241]) {
    expect(core.result(state).over).toBe(false);
    state = core.apply(state, core.parseInput(time));
  }
  expect(core.result(state)).toEqual({ over: true, score: 220 });
  expect(core.minDurationMs!(state)).toBe(state.delays.reduce((a, b) => a + b) + 1101);
});

it.each([FASTEST - 1, SLOWEST + 1, 200.5, "200", null, NaN])("사람이 낼 수 없는 값 %s을 거부한다", (raw) => {
  expect(() => core.parseInput(raw)).toThrow();
});
