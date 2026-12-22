import { expect, it } from "vitest";
import { isGuess, judge, LEVELS, numberGuessCore as core, type GuessView } from "./core";

it.each([["123", "123", 3, 0], ["123", "312", 0, 3], ["123", "145", 1, 0], ["123", "456", 0, 0], ["0123", "0321", 2, 2]])("정답 %s에 %s은 %i스트라이크 %i볼", (answer, digits, strikes, balls) => {
  expect(judge(answer, digits)).toEqual({ strikes, balls });
});

it("맞히면 시도한 횟수가 기록이고, 다 쓰면 실패하며, 그 전에는 정답을 알리지 않는다", () => {
  const start = core.init("s", "easy");
  expect(start.answer).toMatch(/^\d{3}$/);
  const wrong = ["012", "345", "678"].find((g) => g !== start.answer)!;
  const once = core.apply(start, { digits: wrong });
  expect(JSON.stringify((({ answer, ...v }) => { expect(answer).toBeNull(); return v; })(core.publicView!(once) as GuessView))).not.toContain(start.answer);
  expect(core.result(core.apply(once, { digits: start.answer }))).toEqual({ over: true, score: 2, failed: false });
  let state = start;
  for (let i = 0; i < LEVELS.easy.tries; i++) state = core.apply(state, { digits: wrong });
  expect(core.result(state)).toMatchObject({ over: true, failed: true });
  expect(core.publicView!(state)).toMatchObject({ answer: start.answer });
});

it("겹치거나 길이가 다른 숫자는 거부한다", () => {
  for (const bad of ["112", "12", "1234", "abc", ""]) { expect(isGuess(bad, "easy")).toBe(false); expect(() => core.apply(core.init("s", "easy"), { digits: bad })).toThrow(); }
});
