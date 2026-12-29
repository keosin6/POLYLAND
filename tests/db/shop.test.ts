import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Db } from "@/db";
import { avatarEquips, items, purchases, userItems } from "@/db/schema";
import { BOXES } from "@/modules/avatar/boxes";
import { findItem } from "@/modules/avatar/catalog";
import { getOwnedItems, saveLook } from "@/modules/avatar/wardrobe";
import { auditPoints } from "@/modules/points/audit";
import { getPointHistory } from "@/modules/points/history";
import { applyPoints, getBalance } from "@/modules/points/ledger";
import { getEquippedItems } from "@/modules/profile/profile";
import { dailyOffer, dailyPicks } from "@/modules/shop/rotation";
import { getDailyShop, getShopItems, purchaseItem } from "@/modules/shop/shop";
import { createTestDb, createUser } from "./helpers";

const NOW = new Date("2027-01-10T00:00:00Z");
const DAY = 86_400_000;
let db: Db;
let close: () => Promise<void>;

beforeAll(async () => {
  ({ db, close } = await createTestDb());
  await db.insert(items).values([
    { id: "face.a", slot: "face", name: "얼굴" },
    { id: "hat.a", slot: "hat", name: "모자 가", price: 100 },
    { id: "hat.b", slot: "hat", name: "모자 나", price: 250 },
    { id: "hat.prize", slot: "hat", name: "비매품" },
    { id: "hat.last", slot: "hat", name: "마지막 하나", price: 10, stockLimit: 1 },
    { id: "hat.past", slot: "hat", name: "지난 상품", price: 10, saleEndsAt: NOW },
    { id: "hat.soon", slot: "hat", name: "다음 상품", price: 10, saleStartsAt: new Date(NOW.getTime() + DAY) },
  ]);
});
afterAll(() => close());

async function member(points = 0) {
  const { id } = await createUser(db);
  if (points) await applyPoints(db, { userId: id, amount: points, reason: "admin_adjust", idempotencyKey: `admin:${id}` });
  await db.insert(userItems).values({ userId: id, itemId: "face.a", source: "starter" });
  await db.insert(avatarEquips).values({ userId: id, slot: "face", itemId: "face.a" });
  return id;
}

describe("구매", () => {
  it("값을 치르면 아이템, 내역, 판매 수량이 함께 남는다", async () => {
    const user = await member(300);
    expect(await purchaseItem(db, user, "hat.a", 100, NOW)).toEqual({ ok: true, balance: 200, achievements: [] });
    expect(await getOwnedItems(db, user)).toContain("hat.a");
    expect(await getPointHistory(db, user, 10)).toMatchObject([{ amount: -100, balanceAfter: 200, itemName: "모자 가" }, { amount: 300, itemName: null }]);
    expect((await getShopItems(db, user, NOW)).find((i) => i.id === "hat.a")).toMatchObject({ owned: true, left: null });
  });

  it.each([
    ["가진 아이템", "hat.a", 100, "이미 가지고"],
    ["비싼 아이템", "hat.b", 250, "포인트가 50 부족"],
    ["화면과 가격이 다른 아이템", "hat.b", 1, "250포인트로 바뀌었"],
    ["비매품", "hat.prize", 1, "팔지 않는"],
    ["없는 아이템", "hat.none", 1, "팔지 않는"],
    ["판매가 끝난 아이템", "hat.past", 10, "파는 기간"],
    ["아직 팔지 않는 아이템", "hat.soon", 10, "파는 기간"],
  ])("%s은 사지 못하고 아무것도 바뀌지 않는다", async (_, id, price, message) => {
    const user = await member(300);
    await purchaseItem(db, user, "hat.a", 100, NOW);
    const result = await purchaseItem(db, user, id, price, NOW);
    expect(result).toMatchObject({ ok: false, message: expect.stringContaining(message) });
    expect(await getBalance(db, user)).toBe(200);
    expect(await db.select().from(purchases).where(eq(purchases.userId, user))).toHaveLength(1);
  });

  it("한정 수량이 다 팔리면 품절로 보인다", async () => {
    const [first, second] = [await member(10), await member(10)];
    expect((await purchaseItem(db, first, "hat.last", 10, NOW)).ok).toBe(true);
    expect(await purchaseItem(db, second, "hat.last", 10, NOW)).toMatchObject({ ok: false, message: expect.stringContaining("모두 팔렸") });
    expect((await getShopItems(db, second, NOW)).find((i) => i.id === "hat.last")!.left).toBe(0);
  });

  it("비매품과 판매 기간 밖의 아이템은 진열하지 않는다", async () => {
    expect((await getShopItems(db, await member(), NOW)).map((i) => i.id).sort()).toEqual(["hat.a", "hat.b", "hat.last"]);
  });
});

describe("의상실", () => {
  it("장착, 교체, 해제를 저장한다", async () => {
    const user = await member(400);
    await purchaseItem(db, user, "hat.a", 100, NOW);
    await purchaseItem(db, user, "hat.b", 250, NOW);
    for (const look of [["face.a", "hat.a"], ["face.a", "hat.b"], ["face.a"]]) {
      expect(await saveLook(db, user, look)).toEqual({ ok: true });
      expect((await getEquippedItems(db, user)).sort()).toEqual(look);
    }
  });

  it.each([
    ["갖지 않은 아이템", ["face.a", "hat.b"]],
    ["한 칸에 둘", ["face.a", "hat.a", "hat.last"]],
    ["얼굴 없음", ["hat.a"]],
    ["빈 목록", []],
    ["형식 오류", "hat.a"],
  ])("%s은 거부하고 입던 모습을 지킨다", async (_, look) => {
    const user = await member(110);
    await purchaseItem(db, user, "hat.a", 100, NOW);
    await db.insert(userItems).values({ userId: user, itemId: "hat.last", source: "admin" });
    await saveLook(db, user, ["face.a", "hat.a"]);
    expect((await saveLook(db, user, look)).ok).toBe(false);
    expect((await getEquippedItems(db, user)).sort()).toEqual(["face.a", "hat.a"]);
  });
});

it("원장 검사는 맞을 때 조용하고, 잔액이나 판매 수량이 어긋나면 찾아낸다", async () => {
  const user = await member(500);
  const before = await auditPoints(db);
  expect(before.problems).toEqual([]);
  expect(before.issued - before.spent).toBe(before.held);
  await db.execute(sql`update point_accounts set balance = 777 where user_id = ${user}`);
  await db.execute(sql`update items set stock_sold = stock_sold + 1 where id = 'hat.b'`);
  expect((await auditPoints(db)).problems).toMatchObject([
    { check: "잔액과 원장 합계", subject: user, expected: 500, actual: 777 },
    { check: "판매 수량과 구매 내역", subject: "hat.b" },
  ]);
});

describe("오늘의 진열대", () => {
  const none = new Set<string>();
  /** 오늘 파는 아이템과 팔지 않는 상자 아이템 하나를 DB에 넣는다. */
  async function stock(userId: string) {
    const picks = dailyPicks(userId, NOW, none), other = BOXES[0]!.items.find((id) => !picks.includes(id))!;
    await db.insert(items).values([...picks, other].map((id) => ({ id, slot: findItem(id)!.slot, name: findItem(id)!.name, rarity: findItem(id)!.rarity }))).onConflictDoNothing();
    return { picks, other };
  }

  it("보이는 값으로 사고, 산 뒤에도 그날 목록은 그대로이며 다음 날에는 빠진다", async () => {
    const user = await member(9000), { picks } = await stock(user), shelf = await getDailyShop(db, user, NOW);
    expect(shelf.map((i) => i.id)).toEqual(picks);
    const { id, price } = shelf[0]!;
    expect(await purchaseItem(db, user, id, price, NOW)).toMatchObject({ ok: true, balance: 9000 - price });
    await db.update(userItems).set({ acquiredAt: NOW }).where(eq(userItems.itemId, id));
    const after = await getDailyShop(db, user, NOW);
    expect(after.map((i) => i.id)).toEqual(picks);
    expect(after.filter((i) => i.owned).map((i) => i.id)).toEqual([id]);
    expect(await purchaseItem(db, user, id, price, NOW)).toMatchObject({ ok: false, message: expect.stringContaining("이미 가지고") });
    expect((await getDailyShop(db, user, new Date(NOW.getTime() + DAY))).map((i) => i.id)).not.toContain(id);
    expect((await getShopItems(db, user, NOW)).map((i) => i.id)).not.toContain(id);
    expect((await auditPoints(db)).problems.filter((p) => JSON.stringify(p).includes(id))).toEqual([]);
  });

  it("오늘 진열하지 않은 상자 아이템과, 할인 전후로 값이 다른 구매는 막는다", async () => {
    const user = await member(5000), { picks, other } = await stock(user), offer = dailyOffer(user, NOW, picks[0]!)!;
    expect(await purchaseItem(db, user, other, dailyOffer(user, NOW, other)!.price, NOW)).toMatchObject({ ok: false, message: expect.stringContaining("오늘의 진열대에 없는") });
    expect(await purchaseItem(db, user, offer.id, offer.price - 10, NOW)).toMatchObject({ ok: false, message: expect.stringContaining("바뀌었") });
    expect(await getBalance(db, user)).toBe(5000);
  });
});
