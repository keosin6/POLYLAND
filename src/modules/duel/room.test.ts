import { expect, it } from "vitest";
import { ABSENT_MS, act, advance, emptyDuel, FIRST_MS, type Context, type DuelState } from "./room";

const c: Context = { now: 1000, coin: () => 1 };
const ready = (): DuelState => { const s = emptyDuel({ id: "a", setup: "" }, 1000); act(s, "omok", "b", { kind: "sit", setup: "" }, c); return s; };
const put = (s: DuelState, who: string, cell: number) => act(s, "omok", who, { kind: "move", moves: s.moves, move: { cell } }, c);

it("두 사람이 앉으면 시작하고, 차례와 규칙을 지켜야 둘 수 있다", () => {
  const s = ready();
  expect(s).toMatchObject({ phase: "play", first: 1, moves: 0 });
  expect(() => put(s, "a", 0)).toThrow("차례가 지났어요");
  put(s, "b", 0);
  expect(() => put(s, "a", 0)).toThrow("둘 수 없는");
  expect(() => act(s, "omok", "a", { kind: "move", moves: 0, move: { cell: 9 } }, c)).toThrow("차례가 지났어요");
  expect(() => act(s, "omok", "c", { kind: "sit", setup: "" }, c)).toThrow("이미 두 사람이");
  expect(() => act(s, "omok", "c", { kind: "resign" }, c)).toThrow("앉아 있지 않아요");
  for (const [i, who] of ["a", "b", "a", "b", "a", "b", "a"].entries()) put(s, who, i % 2 ? (i + 1) / 2 : 30 + i * 3);
  expect(put(s, "b", 4)).toEqual({ firstId: "b", secondId: "a", winnerId: "b", reason: "다섯 알을 이음", moves: 9 });
  expect(s).toMatchObject({ phase: "over", result: { winner: 1 } });
});

it("비기자는 말은 상대도 해야 이뤄지고, 상대가 두면 거절이다", () => {
  const s = ready();
  act(s, "omok", "a", { kind: "draw" }, c);
  put(s, "b", 0);
  expect(s.offer).toBeNull();
  act(s, "omok", "a", { kind: "draw" }, c);
  put(s, "a", 1);
  expect(s.offer).toBe(0);
  expect(act(s, "omok", "b", { kind: "draw" }, c)).toMatchObject({ winnerId: null });
});

it("시간을 넘기면 지고, 한 판 더 하면 순서가 바뀐다", () => {
  const s = ready();
  put(s, "b", 0); put(s, "a", 1);
  expect(advance(s, [1000, 1000], s.until - 1)).toBeNull();
  expect(advance(s, [s.until, 1000], s.until)).toMatchObject({ winnerId: "a", reason: "시간 초과" });
  act(s, "omok", "a", { kind: "again", setup: "" }, c);
  expect(s.phase).toBe("over");
  act(s, "omok", "b", { kind: "again", setup: "" }, c);
  expect(s).toMatchObject({ phase: "play", first: 0, result: null, moves: 0 });
});

it("첫 수도 두지 않고 떠난 사람은 자리를 비우고, 전적에 남기지 않는다", () => {
  const s = ready();
  expect(advance(s, [1000, 1000], 1000 + FIRST_MS)).toBeNull();
  expect(s).toMatchObject({ phase: "wait", seats: [{ id: "a" }, null], game: null });
});

it("나가면 지고 결과가 남으며, 남은 사람은 새 상대를 기다릴 수 있다", () => {
  const s = ready();
  expect(act(s, "omok", "b", { kind: "leave" }, c)).toMatchObject({ winnerId: "a" });
  expect(s).toMatchObject({ phase: "over", seats: [{ id: "a" }, null], result: { winner: 0, reason: "상대가 나감" } });
  act(s, "omok", "a", { kind: "again", setup: "" }, c);
  expect(s).toMatchObject({ phase: "wait", result: null });
  advance(s, [1000, 0], 1000 + ABSENT_MS);
  expect(s.seats).toEqual([null, null]);
});

it("결과를 보는 중에 상대가 나가도, 스스로 고르기 전에는 새 대결을 시작하지 않는다", () => {
  const s = ready();
  act(s, "omok", "b", { kind: "resign" }, c);
  act(s, "omok", "a", { kind: "again", setup: "" }, c);
  act(s, "omok", "b", { kind: "leave" }, c);
  expect(s).toMatchObject({ phase: "over", seats: [{ id: "a" }, null], again: [false, false], result: { winner: 0 } });
  act(s, "omok", "a", { kind: "again", setup: "" }, c);
  expect(s).toMatchObject({ phase: "wait", seats: [{ id: "a" }, null] });

  const late = ready();
  act(late, "omok", "b", { kind: "resign" }, c);
  act(late, "omok", "a", { kind: "again", setup: "" }, c);
  advance(late, [ABSENT_MS * 2, 0], ABSENT_MS * 2);
  expect(late).toMatchObject({ phase: "over", seats: [{ id: "a" }, null], again: [false, false] });
});
