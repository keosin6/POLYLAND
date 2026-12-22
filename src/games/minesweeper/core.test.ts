import { describe, expect, it } from "vitest";
import { LEVELS, minesweeperCore as core, type Level, type MineView } from "./core";

const view = (state: ReturnType<typeof core.apply>) => core.publicView!(state) as MineView;

describe("지뢰찾기 규칙", () => {
  it.each(Object.keys(LEVELS) as Level[])("%s: 어디를 먼저 열어도 안전하고 지뢰 수가 맞다", (level) => {
    const total = LEVELS[level].width * LEVELS[level].height;
    for (let first = 0; first < total; first += 7) {
      const state = core.apply(core.init(`s${first}`, level), { cells: [first] });
      expect(view(state).cells[first]).toBe("0");
      expect(new Set(state.mines).size).toBe(LEVELS[level].mines);
    }
  });

  it("진행 중에는 지뢰 위치를 알려 주지 않는다", () => {
    const state = core.apply(core.init("secret", "easy"), { cells: [0] });
    expect(Object.keys(view(state)).sort()).toEqual(["cells", "level", "over", "won"]);
    expect(view(state).cells).not.toMatch(/[*!]/);
  });

  it("안전한 칸을 모두 열면 이긴다", () => {
    let state = core.apply(core.init("win", "easy"), { cells: [40] });
    for (let i = 0; i < 81; i++) if (!state.mines!.includes(i)) state = core.apply(state, { cells: [i] });
    expect(core.result(state)).toMatchObject({ over: true, failed: false });
    expect(view(state).won).toBe(true);
  });

  it("지뢰를 열면 기록 없이 끝나고 지뢰가 모두 보인다", () => {
    let state = core.apply(core.init("lose", "easy"), { cells: [40] });
    state = core.apply(state, { cells: [state.mines![3]!] });
    expect(core.result(state)).toMatchObject({ over: true, failed: true });
    expect(view(state).cells.match(/[*!]/g)).toHaveLength(10);
  });

  it.each([null, {}, { cells: [] }, { cells: [-1] }, { cells: ["0"] }, { cells: Array(9).fill(0) }])("잘못된 입력 %j을 거부한다", (raw) => {
    expect(() => core.parseInput(raw)).toThrow();
  });
});
