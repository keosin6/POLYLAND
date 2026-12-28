import type { Sql } from "postgres";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { IDLE_MS, reviving, STUCK_MS } from "./revive";

beforeEach(() => { vi.useFakeTimers(); vi.spyOn(console, "error").mockImplementation(() => undefined); });
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

/** hang이면 닫힐 때까지 답하지 않는 연결. */
function fakes() {
  const made: { sql: Sql; hang: boolean; ended: number | null }[] = [];
  const open = () => {
    const waiting: ((e: Error) => void)[] = [], one = { hang: false, ended: null as number | null, sql: null as unknown as Sql }, n = made.length;
    const run = () => (one.hang ? new Promise((_, no) => waiting.push(no)) : Promise.resolve([n]));
    one.sql = { options: { n }, unsafe: run, begin: run, end: async ({ timeout }: { timeout: number }) => { one.ended = timeout; for (const no of waiting) no(new Error("닫힘")); } } as unknown as Sql;
    made.push(one);
    return one.sql;
  };
  return { made, client: reviving(open) };
}

it("쉬지 않고 쓰면 같은 연결을 쓰고, 오래 쉬었으면 묻기 전에 새로 맺는다", async () => {
  const { made, client } = fakes();
  for (let i = 0; i < 5; i++) { expect(await client.unsafe("select 1")).toEqual([0]); vi.advanceTimersByTime(IDLE_MS - 1); }
  // 서버가 멈춘 동안에는 타이머가 돌지 않고 시계만 간다.
  vi.setSystemTime(Date.now() + 600_000);
  expect(await Promise.all([client.unsafe("select 1"), client.begin(async () => 1)])).toEqual([[1], [1]]);
  expect(made).toHaveLength(2);
  expect(made[0]!.ended).toBe(30);
  expect(client.options).toEqual({ n: 1 });
});

it("답이 없으면 기다리던 요청을 오류로 끝내고, 다음 요청은 새 연결로 답한다", async () => {
  const { made, client } = fakes();
  made[0]!.hang = true;
  const stuck = Promise.allSettled([client.unsafe("select 1"), client.begin(async () => 1)]);
  await vi.advanceTimersByTimeAsync(STUCK_MS);
  expect((await stuck).map((r) => r.status)).toEqual(["rejected", "rejected"]);
  expect(await client.unsafe("select 1")).toEqual([1]);
  // 함께 멈춘 요청이 여럿이어도 한 번만 새로 맺는다.
  expect(made).toHaveLength(2);
});
