import { expect, it } from "vitest";
import { countSolutions, LEVELS, PEERS, sudokuCore as core, type Level } from "./core";

it.each(Object.keys(LEVELS) as Level[])("%s 문제는 답이 하나이고 그 답이 규칙에 맞는다", (level) => {
  for (let i = 0; i < 5; i++) {
    const { puzzle, solution } = core.init(`seed${i}`, level);
    expect(countSolutions([...puzzle].map(Number))).toBe(1);
    for (let cell = 0; cell < 81; cell++) for (const p of PEERS[cell]!) expect(solution[cell]).not.toBe(solution[p]);
    const given = [...puzzle].filter((c) => c !== "0").length;
    expect(given).toBeGreaterThanOrEqual(LEVELS[level]);
    expect(given).toBeLessThanOrEqual(LEVELS[level] + 4);
  }
});

it("시작하기 전에는 문제를 보여 주지 않고, 답은 어디가 틀렸는지 알리지 않는다", () => {
  const start = core.init("s", "easy");
  expect(core.publicView!(start)).toEqual({ level: "easy", puzzle: null, misses: 0, solved: false });
  expect(() => core.apply(start, { grid: start.solution })).toThrow();
  const playing = core.apply(start, { start: true });
  expect(() => core.apply(playing, { start: true })).toThrow();
  const blank = start.puzzle.indexOf("0");
  const wrong = start.solution.slice(0, blank) + ((Number(start.solution[blank]) % 9) + 1) + start.solution.slice(blank + 1);
  const missed = core.apply(playing, { grid: wrong });
  expect(core.publicView!(missed)).toEqual({ level: "easy", puzzle: start.puzzle, misses: 1, solved: false });
  expect(core.result(core.apply(missed, { grid: start.solution })).over).toBe(true);
  // 주어진 숫자를 바꾼 답은 받지 않는다.
  const given = [...start.puzzle].findIndex((c) => c !== "0");
  expect(() => core.apply(playing, { grid: start.solution.slice(0, given) + ((Number(start.solution[given]) % 9) + 1) + start.solution.slice(given + 1) })).toThrow();
});
