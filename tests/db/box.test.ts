import { randomUUID } from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, expect, it } from "vitest";
import type { Db } from "@/db";
import { avatarEquips, boxOpens, items, userItems, users } from "@/db/schema";
import { BOXES } from "@/modules/avatar/boxes";
import { ITEMS, STARTER_HAIR } from "@/modules/avatar/catalog";
import { grantStarterHair, saveLook } from "@/modules/avatar/wardrobe";
import { getDex } from "@/modules/collection/collection";
import { auditPoints } from "@/modules/points/audit";
import { getPointHistory } from "@/modules/points/history";
import { applyPoints, getBalance } from "@/modules/points/ledger";
import { completeWelcome, getEquippedItems } from "@/modules/profile/profile";
import { getLooks } from "@/modules/ranking/ranking";
import { getBoxes, openBox } from "@/modules/shop/box";
import { createTestDb, createUser, pgErrorCode } from "./helpers";

const boxOfPart = (id: string) => BOXES.find((b) => b.id === id)!;
const HAIR = boxOfPart("hair"), OUTFIT = boxOfPart("outfit"), SMALL = boxOfPart("effect");
let db: Db;
let close: () => Promise<void>;

beforeAll(async () => {
  ({ db, close } = await createTestDb());
  await db.insert(items).values(ITEMS.map(({ id, slot, name, rarity, price }) => ({ id, slot, name, rarity, price })));
});
afterAll(() => close());

async function member(points = 0) {
  const { id } = await createUser(db);
  await completeWelcome(db, id, { hair: "hair.crop", outfit: "outfit.patrol", hat: true });
  if (points) await applyPoints(db, { userId: id, amount: points, reason: "admin_adjust", idempotencyKey: `admin:${id}` });
  return id;
}

it("상자를 열면 차감, 아이템, 내역이 함께 남는다", async () => {
  const user = await member(1000);
  const result = await openBox(db, user, HAIR.id, randomUUID(), HAIR.price, () => 0);
  expect(result).toMatchObject({ ok: true, itemId: HAIR.items[0] });
  expect(await getBalance(db, user)).toBe(1000 - HAIR.price);
  const name = ITEMS.find((i) => i.id === HAIR.items[0])!.name;
  expect((await getPointHistory(db, user, 1))[0]).toMatchObject({ amount: -HAIR.price, reason: "box", itemName: name });
  expect((await getBoxes(db, user))[0]!.odds.map((o) => o.id)).toEqual(HAIR.items.slice(1));
  const dex = await getDex(db, user);
  expect(dex.find((e) => e.id === HAIR.items[1])).toMatchObject({ acquiredAt: null, source: "머리 상자에서 나와요", gone: false });
  expect((await auditPoints(db)).problems).toEqual([]);
});

it("같은 요청이 다시 와도 한 번만 열리고 같은 아이템을 돌려준다", async () => {
  const user = await member(1000), id = randomUUID();
  const first = await openBox(db, user, OUTFIT.id, id, OUTFIT.price);
  expect(await openBox(db, user, OUTFIT.id, id, OUTFIT.price)).toEqual({ ...first, achievements: [] });
  expect(await getBalance(db, user)).toBe(1000 - OUTFIT.price);
  expect((await openBox(db, await member(1000), OUTFIT.id, id, OUTFIT.price)).ok).toBe(false);
  expect(await db.select().from(boxOpens).where(eq(boxOpens.id, id))).toHaveLength(1);
});

it("아이템 수만큼 열면 겹치지 않고 모두 모이며, 그 뒤에는 열리지 않는다", async () => {
  const n = SMALL.items.length, user = await member(SMALL.price * (n + 1));
  const got: string[] = [];
  for (let i = 0; i < n; i++) {
    const r = await openBox(db, user, SMALL.id, randomUUID(), SMALL.price);
    if (r.ok) got.push(r.itemId);
  }
  expect(got.sort()).toEqual([...SMALL.items].sort());
  expect(await openBox(db, user, SMALL.id, randomUUID(), SMALL.price)).toMatchObject({ ok: false, message: expect.stringContaining("모두 모았") });
  expect(await getBalance(db, user)).toBe(SMALL.price);
});

it("포인트가 모자라거나 가격이 다르거나 없는 상자면 아무것도 바뀌지 않는다", async () => {
  const user = await member(100);
  expect(await openBox(db, user, HAIR.id, randomUUID(), HAIR.price)).toMatchObject({ ok: false, message: expect.stringContaining("200 부족") });
  expect(await openBox(db, user, HAIR.id, randomUUID(), 1)).toMatchObject({ ok: false, message: expect.stringContaining("바뀌었어요") });
  expect((await openBox(db, user, "none", randomUUID(), 1)).ok).toBe(false);
  expect(await getBalance(db, user)).toBe(100);
  expect(await db.select().from(boxOpens).where(eq(boxOpens.userId, user))).toEqual([]);
});

it("머리색을 저장하고, 빼면 원래 색으로 돌아가며, 잘못된 값은 거부한다", async () => {
  const user = await member(), look = ["face.calm", "hair.bowl"];
  expect(await saveLook(db, user, [...look, "#12ab34"])).toEqual({ ok: true });
  expect((await getEquippedItems(db, user)).sort()).toEqual(["#12ab34", ...look]);
  expect((await getLooks(db, [user]))[user]!.sort()).toEqual(["#12ab34", ...look]);
  for (const bad of ["#12AB34", "#12ab3", "red", "#12ab34;"]) expect((await saveLook(db, user, [...look, bad])).ok).toBe(false);
  expect((await saveLook(db, user, [...look, "#111111", "#222222"])).ok).toBe(false);
  expect(await getEquippedItems(db, user)).toContain("#12ab34");
  expect(await saveLook(db, user, look)).toEqual({ ok: true });
  expect((await getEquippedItems(db, user)).sort()).toEqual(look);
  expect(await pgErrorCode(db.update(users).set({ hairColor: "javascript" }).where(eq(users.id, user)))).toBe("23514");
});

it("시드는 기존 회원에게 없는 기본 머리만 채우고, 첫 입장 전인 회원은 건드리지 않는다", async () => {
  const user = await member(), { id: pending } = await createUser(db);
  await db.delete(userItems).where(and(eq(userItems.userId, user), eq(userItems.itemId, "hair.bowl")));
  await db.update(userItems).set({ source: "purchase" }).where(and(eq(userItems.userId, user), eq(userItems.itemId, "hair.bob-ink")));
  await grantStarterHair(db);
  await grantStarterHair(db);
  const owned = await db.select().from(userItems).where(eq(userItems.userId, user));
  for (const { id } of STARTER_HAIR) expect(owned.filter((i) => i.itemId === id)).toHaveLength(1);
  expect(owned.find((i) => i.itemId === "hair.bob-ink")!.source).toBe("purchase");
  expect(await db.select().from(userItems).where(eq(userItems.userId, pending))).toEqual([]);
});

it("아이템의 칸이 바뀌면 이미 입은 회원의 칸도 함께 옮겨지고, 날개와 무기와 친구를 한꺼번에 낄 수 있다", async () => {
  const user = await member(), cape = "accessory.star-cape", more = ["accessory.scarf", "hand.holy-sword", "pet.puppy"];
  await db.insert(userItems).values([cape, ...more].map((itemId) => ({ userId: user, itemId, source: "event" as const })));
  // 별밤 망토는 예전에 소품 칸이었다.
  await db.update(items).set({ slot: "accessory" }).where(eq(items.id, cape));
  await db.insert(avatarEquips).values({ userId: user, slot: "accessory", itemId: cape });
  await db.update(items).set({ slot: sql`'back'` }).where(eq(items.id, cape));
  expect(await db.select({ slot: avatarEquips.slot }).from(avatarEquips).where(and(eq(avatarEquips.userId, user), eq(avatarEquips.itemId, cape)))).toEqual([{ slot: "back" }]);
  const look = [...(await getEquippedItems(db, user)), ...more];
  expect(await saveLook(db, user, look)).toEqual({ ok: true });
  expect([...(await getEquippedItems(db, user))].sort()).toEqual([...look].sort());
});
