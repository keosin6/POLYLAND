import { describe, expect, it } from "vitest";
import { verifyReplay } from "../sdk/replay";
import { core2048, slide, type Direction, type State2048 } from "./core";

const row = (...values: number[]) => [...values, ...Array<number>(12).fill(0)];
const slideRow = (values: number[], direction: Direction) => slide(row(...values), direction).board.slice(0, 4);

describe("2048 규칙", () => {
  it.each([
    [[2, 2, 2, 2], "left", [4, 4, 0, 0]],
    [[2, 2, 4, 0], "left", [4, 4, 0, 0]],
    [[2, 0, 2, 2], "right", [0, 0, 2, 4]],
    [[4, 2, 0, 2], "left", [4, 4, 0, 0]],
  ] as const)("%j을 %s로 밀면 %j", (from, direction, to) => {
    expect(slideRow([...from], direction)).toEqual(to);
  });

  it("합친 값만큼 점수를 얻고 새 타일이 하나 생긴다", () => {
    const state: State2048 = { board: row(8, 8, 0, 0), rng: 1, score: 10, moves: 0, ended: false };
    const next = core2048.apply(state, "left");
    expect(next.score).toBe(26);
    expect(next.board.filter(Boolean)).toHaveLength(2);
  });

  it("움직이지 않는 방향과 시작하자마자 끝내기는 거부한다", () => {
    const state: State2048 = { board: row(2, 4, 8, 16), rng: 1, score: 0, moves: 0, ended: false };
    expect(() => core2048.apply(state, "left")).toThrow();
    expect(() => core2048.apply(state, "end")).toThrow();
  });

  it("끝까지 둔 판을 서버가 같은 점수로 재현한다", () => {
    let state = core2048.init("replay", "default");
    const events = [];
    while (!core2048.result(state).over) {
      const input = (["left", "down", "right", "up"] as const).find((d) => slide(state.board, d).moved)!;
      state = core2048.apply(state, input);
      events.push({ tick: 0, input });
    }
    expect(state.score).toBeGreaterThan(100);
    const limits = { maxEvents: 20_000, maxTicks: 0 };
    expect(verifyReplay(core2048, "replay", "default", { events, endTick: 0 }, limits)).toMatchObject({ ok: true, score: state.score });
    expect(verifyReplay(core2048, "other", "default", { events, endTick: 0 }, limits)).not.toMatchObject({ ok: true, score: state.score });
  });
});
