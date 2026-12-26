import { eq } from "drizzle-orm";
import { afterAll, beforeAll, expect, it } from "vitest";
import type { Db } from "@/db";
import { duelResults, duels, duelSeats, games } from "@/db/schema";
import { findMatch, getDuels, getRecentDuels, getTallies, playDuel, sweepDuels, type DuelRequest } from "@/modules/duel/duels";
import { DUEL_ID } from "@/modules/duel/games";
import { createTestDb, createUser } from "./helpers";

let db: Db;
let close: () => Promise<void>;
beforeAll(async () => { ({ db, close } = await createTestDb()); await db.insert(games).values({ id: DUEL_ID, title: "대결", scoreOrder: "desc" }); });
afterAll(() => close());
const person = async () => (await createUser(db)).id;
let now = 1_800_000_000_000;
const send = (who: string, id: string, r: object) => playDuel(db, who, id, { step: -1, ...r } as DuelRequest, now);

it("상대를 찾아 체스를 두고, 전적이 남는다", async () => {
  const [a, b, guest] = await Promise.all([person(), person(), person()]) as [string, string, string];
  const id = await findMatch(db, a, "chess", "", now);
  expect(await getDuels(db, b, now)).toMatchObject([{ id, title: "체스", playing: false, mine: false }]);
  // 다른 놀이를 찾으면 새 방이 생기고, 같은 놀이를 찾으면 기다리던 방에 앉는다.
  const other = await findMatch(db, guest, "omok", "", now);
  expect(other).not.toBe(id);
  expect(await findMatch(db, b, "chess", "", now)).toBe(id);
  const start = await send(a, id, { kind: "look" });
  expect(start.view).toMatchObject({ phase: "play", moves: 0, gameId: "chess" });
  expect((await playDuel(db, guest, id, { kind: "look", step: start.step }, now)).view).toBeUndefined();
  // 두고 있을 때 다시 찾으면 두던 방으로 돌아온다.
  expect(await findMatch(db, a, "janggi", "", now)).toBe(id);
  await expect(send(a, other, { kind: "sit", setup: "" })).rejects.toThrow("두고 있는 대결");
  const white = start.view!.seats[start.view!.first]!.id, black = white === a ? b : a;
  const moves = [[53, 45], [12, 28], [54, 38], [3, 39]] as const;
  for (const [i, [from, to]] of moves.entries()) { now += 1000; await send(i % 2 ? black : white, id, { kind: "move", moves: i, move: { from, to } }); }
  const end = await send(guest, id, { kind: "look" });
  expect(end.view).toMatchObject({ phase: "over", result: { reason: "체크메이트" } });
  expect(await getTallies(db, black)).toEqual({ chess: { win: 1, draw: 0, lose: 0 } });
  expect(await getTallies(db, white)).toEqual({ chess: { win: 0, draw: 0, lose: 1 } });
  expect(await getRecentDuels(db, white)).toMatchObject([{ title: "체스", outcome: "짐", reason: "체크메이트" }]);
  // 모두 나가면 방은 사라지고 결과는 남는다.
  await send(a, id, { kind: "leave" }); await send(b, id, { kind: "leave" });
  await expect(send(a, id, { kind: "look" })).rejects.toThrow("방이 닫혔어요");
  expect(await db.select().from(duelResults)).toHaveLength(1);
});

it("두다가 떠난 방은 시간 초과로 끝나고 정리된다", async () => {
  const [a, b] = await Promise.all([person(), person()]) as [string, string];
  const id = await findMatch(db, a, "alkkagi", "", now);
  await findMatch(db, b, "alkkagi", "", now);
  const { view } = await send(a, id, { kind: "look" }), one = view!.first, order = [view!.seats[one]!.id, view!.seats[one ? 0 : 1]!.id] as const;
  await send(order[0], id, { kind: "move", moves: 0, move: { stone: 0, dx: 0, dy: -100 } });
  await send(order[1], id, { kind: "move", moves: 1, move: { stone: 6, dx: 0, dy: 100 } });
  now += 200_000;
  await sweepDuels(db, now);
  expect(await db.select().from(duels).where(eq(duels.id, id))).toEqual([]);
  expect(await db.select().from(duelSeats)).toEqual([]);
  expect((await db.select().from(duelResults)).at(-1)).toMatchObject({ gameId: "alkkagi", reason: "시간 초과", moves: 2, winnerId: order[1] });
  await db.update(games).set({ enabled: false });
  await expect(findMatch(db, a, "omok", "", now)).rejects.toThrow("쉬는 중");
  await db.update(games).set({ enabled: true });
});
