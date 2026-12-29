import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import type { Db } from "@/db";
import { items, plazaPresence, plazaUsage, users } from "@/db/schema";
import { ITEMS } from "@/modules/avatar/catalog";
import { saveLook } from "@/modules/avatar/wardrobe";
import { plazaInput, syncPlaza, waitFor } from "@/modules/plaza/plaza";
import { MONTHLY_REQUESTS, todayLimit } from "@/modules/plaza/usage";
import { completeWelcome, getEquippedItems } from "@/modules/profile/profile";
import { createTestDb, createUser, pgErrorCode } from "./helpers";

let db: Db;
let close: () => Promise<void>;
beforeAll(async () => {
  ({ db, close } = await createTestDb());
  await db.insert(items).values(ITEMS.map(({ id, slot, name, rarity, price }) => ({ id, slot, name, rarity, price })));
});
afterAll(() => close());
beforeEach(async () => { await db.delete(plazaPresence); await db.delete(plazaUsage); });

async function member() {
  const { id } = await createUser(db);
  await completeWelcome(db, id, { hair: "hair.crop", outfit: "outfit.patrol", hat: true });
  const [user] = await db.select().from(users).where(eq(users.id, id));
  return { id, nickname: user!.nickname!, role: "member" as const };
}
const at = (x: number, enter = true) => ({ room: "plaza" as const, trail: [[1000, x, 3] as [number, number, number]], enter, idle: 0 });

it("함께 있는 사람의 닉네임, 모습, 걸은 길만 서로 보인다", async () => {
  const [a, b] = [await member(), await member()];
  expect((await syncPlaza(db, a, at(1))).people).toEqual([]);
  const seen = await syncPlaza(db, b, at(2));
  expect(seen.people).toEqual([{ nickname: a.nickname, look: await getEquippedItems(db, a.id), trail: [[1000, 1, 3]] }]);
  expect((await syncPlaza(db, a, at(1, false))).people.map((p) => p.nickname)).toEqual([b.nickname]);
});

it("같은 방에 있는 사람끼리만 보이고, 떠난 방의 늦은 소식이 새 방의 자리를 지우지 않는다", async () => {
  const [a, b] = [await member(), await member()], hall = (x: number) => ({ ...at(x), room: "hall" as const });
  await syncPlaza(db, a, at(0));
  expect((await syncPlaza(db, b, hall(0))).people).toEqual([]);
  expect((await syncPlaza(db, a, hall(1))).people.map((p) => p.nickname)).toEqual([b.nickname]);
  await syncPlaza(db, a, { leave: true, room: "plaza" });
  expect((await syncPlaza(db, b, hall(0))).people.map((p) => p.nickname)).toEqual([a.nickname]);
  await syncPlaza(db, a, { leave: true, room: "hall" });
  expect((await syncPlaza(db, b, hall(0))).people).toEqual([]);
  // 방 밖의 자리는 받지 않고, 방을 말하지 않는 예전 화면은 광장으로 본다.
  expect(plazaInput.safeParse({ room: "hall", trail: [[1, 40, 0]], enter: true, idle: 0 }).success).toBe(false);
  expect(plazaInput.parse({ trail: [[1, 40, 0]], enter: true, idle: 0 })).toMatchObject({ room: "plaza" });
});

it("나가거나, 소식이 끊기거나, 정지된 사람은 보이지 않는다", async () => {
  const [me, left, silent, banned] = [await member(), await member(), await member(), await member()];
  for (const u of [left, silent, banned]) await syncPlaza(db, u, at(0));
  expect((await syncPlaza(db, me, at(0))).people).toHaveLength(3);
  await syncPlaza(db, left, { leave: true, room: "plaza" });
  await db.update(plazaPresence).set({ activeUntil: sql`now() - interval '1 second'` }).where(eq(plazaPresence.userId, silent.id));
  await db.update(users).set({ status: "suspended" }).where(eq(users.id, banned.id));
  expect((await syncPlaza(db, me, at(0, false))).people).toEqual([]);
});

it("옷을 갈아입고 다시 들어오면 새 모습으로 보인다", async () => {
  const [a, b] = [await member(), await member()];
  await syncPlaza(db, a, at(0));
  const look = [...(await getEquippedItems(db, a.id)), "main:#336699"];
  expect(await saveLook(db, a.id, look)).toEqual({ ok: true });
  await syncPlaza(db, a, at(0));
  expect((await syncPlaza(db, b, at(0))).people[0]!.look).toContain("main:#336699");
});

it("하루 한도를 넘으면 멈추고 자리도 비운다", async () => {
  const [a, b] = [await member(), await member()];
  await syncPlaza(db, a, at(0));
  await db.update(plazaUsage).set({ requests: MONTHLY_REQUESTS });
  expect(await syncPlaza(db, a, at(0, false))).toEqual({ wait: null, people: [] });
  expect(await db.select().from(plazaPresence)).toEqual([]);
  expect((await syncPlaza(db, b, at(0))).wait).toBeNull();
});

it("붐비거나 한도에 가까울수록 뜸하게 묻는다", () => {
  const L = 60_000;
  expect(waitFor(1, L, 1, 0)).toBeLessThan(waitFor(1, L, 0, 0)!);
  expect(waitFor(1, L, 1, 0)).toBeLessThan(waitFor(1, L, 20, 0)!);
  expect(waitFor(1, L, 20, 0)).toBeLessThan(waitFor(1, L, 50, 0)!);
  expect(waitFor(L * 0.9, L, 1, 0)).toBeGreaterThan(waitFor(L * 0.7, L, 1, 0)!);
  expect(waitFor(1, L, 1, 2)).toBeGreaterThan(waitFor(1, L, 1, 1)!);
  expect(waitFor(L + 1, L, 1, 0)).toBeNull();
});

it("날마다 쓸 수 있는 만큼 다 써도 한 달 한도를 넘지 않는다", () => {
  let used = 0;
  for (let left = 30; left > 0; left--) used += todayLimit(used, left);
  expect(used).toBeLessThanOrEqual(MONTHLY_REQUESTS);
  expect(todayLimit(MONTHLY_REQUESTS, 3)).toBe(0);
});

it("50명이 쉬지 않고 두 시간을 걸어도 하루 몫 안에 든다", () => {
  const limit = todayLimit(0, 30);
  let requests = 0, seconds = 0;
  for (let wait = waitFor(requests, limit, 49, 0); wait !== null && seconds < 7200; wait = waitFor(requests, limit, 49, 0)) { requests += 50; seconds += wait / 1000; }
  expect(seconds).toBeGreaterThanOrEqual(7200);
});

it("이번 달에 앞서 쓴 만큼 오늘 몫이 줄어든다", async () => {
  const a = await member();
  await syncPlaza(db, a, at(0));
  const [today] = await db.select().from(plazaUsage);
  if (today!.day.endsWith("-01")) return; // 첫날에는 앞선 날이 없다.
  await db.insert(plazaUsage).values({ day: `${today!.day.slice(0, 8)}01`, requests: MONTHLY_REQUESTS });
  expect((await syncPlaza(db, a, at(0, false))).wait).toBeNull();
});

it("세계 밖이거나 너무 긴 길은 받지 않는다", () => {
  const ok = { trail: [[1, 0, 0]], enter: true, idle: 0 };
  expect(plazaInput.safeParse(ok).success).toBe(true);
  for (const trail of [[], [[1, 900, 0]], [[1, 0, NaN]], [[-1, 0, 0]], Array.from({ length: 41 }, (_, i) => [i, 0, 0]), "x"]) expect(plazaInput.safeParse({ ...ok, trail }).success).toBe(false);
});

it("옷 색은 주 색상과 부 색상을 하나씩 저장하고, 옷을 벗으면 지운다", async () => {
  const { id } = await member(), base = await getEquippedItems(db, id);
  expect(await saveLook(db, id, [...base, "main:#112233", "sub:#445566"])).toEqual({ ok: true });
  expect(await getEquippedItems(db, id)).toEqual(expect.arrayContaining(["main:#112233", "sub:#445566"]));
  expect(await saveLook(db, id, [...base, "main:#112233", "main:#445566"])).toMatchObject({ ok: false });
  expect(await saveLook(db, id, [...base, "main:red"])).toMatchObject({ ok: false });
  expect(await saveLook(db, id, [...base.filter((i) => !i.startsWith("outfit.")), "main:#112233"])).toEqual({ ok: true });
  expect((await getEquippedItems(db, id)).filter((e) => e.includes("#"))).toEqual([]);
  expect(await pgErrorCode(db.update(users).set({ outfitSub: "red" }).where(eq(users.id, id)))).toBe("23514");
});
