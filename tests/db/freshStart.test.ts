import { randomUUID } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, expect, it } from "vitest";
import type { Db } from "@/db";
import { queryRows } from "@/db/rows";
import { auditLogs, avatarEquips, duelResults, gameRuns, games, items, suggestions, userItems, users } from "@/db/schema";
import { AdminError, grantPoints } from "@/modules/admin/admin";
import { KEPT, previewReset, RESET_PHRASE, resetForOpening, resetWindow, WIPED } from "@/modules/admin/freshStart";
import { checkIn, getAttendance } from "@/modules/attendance/attendance";
import { ITEMS } from "@/modules/avatar/catalog";
import { DEFAULT_OPENING } from "@/modules/events/catalog";
import { getEventSettings } from "@/modules/events/events";
import { auditPoints } from "@/modules/points/audit";
import { applyPoints, getBalance } from "@/modules/points/ledger";
import { completeWelcome, getEquippedItems } from "@/modules/profile/profile";
import { purchaseItem } from "@/modules/shop/shop";
import { createTestDb, createUser, pgErrorCode } from "./helpers";

let db: Db, close: () => Promise<void>;
beforeAll(async () => {
  ({ db, close } = await createTestDb());
  await db.insert(items).values(ITEMS.map(({ id, slot, name, rarity, price }) => ({ id, slot, name, rarity, price })));
  await db.insert(games).values({ id: "2048", title: "2048", scoreOrder: "desc" });
});
afterAll(() => close());

const YES = { phrase: RESET_PHRASE, backup: "yes" }, before = new Date(`${DEFAULT_OPENING}T00:00:00+09:00`);
const eve = new Date(before.getTime() - 3_600_000);

it("모든 표를 지울지 남길지 정해 두었다", async () => {
  const tables = await queryRows<{ name: string }>(db, sql`select tablename as name from pg_tables where schemaname = 'public'`);
  expect(tables.map((t) => t.name).sort()).toEqual([...WIPED, ...KEPT].sort());
});

it("시험 기간에 모은 것만 지우고, 회원은 처음 받은 차림으로 0포인트에서 다시 시작한다", async () => {
  const { id } = await createUser(db), admin = { id: (await createUser(db)).id, role: "admin" as const };
  await completeWelcome(db, id, { hair: "hair.short-chestnut", outfit: "outfit.town", hat: true, hairColor: "#336699" });
  const starter = (await db.select().from(userItems).where(eq(userItems.userId, id))).map((i) => i.itemId).sort(), dressed = (await getEquippedItems(db, id)).sort();

  await grantPoints(db, admin, randomUUID(), id, 3000, "시험용");
  await checkIn(db, id, eve);
  const goods = ITEMS.filter((i) => i.price && i.price <= 600 && !starter.includes(i.id)), outfit = goods.find((i) => i.slot === "outfit")!, hat = goods.find((i) => i.slot === "hat")!;
  for (const item of [outfit, hat]) {
    expect(await purchaseItem(db, id, item.id, item.price!)).toMatchObject({ ok: true });
    await db.update(avatarEquips).set({ itemId: item.id }).where(sql`${avatarEquips.userId} = ${id} and ${avatarEquips.slot} = ${item.slot}`);
  }
  await db.insert(gameRuns).values({ userId: id, gameId: "2048", mode: "classic", rulesetVersion: 1, seed: "1", expiresAt: before });
  await db.insert(duelResults).values({ gameId: "gomoku", firstId: id, secondId: admin.id, winnerId: id, reason: "win", moves: 9 });
  await db.insert(suggestions).values({ id: randomUUID(), userId: id, kind: "idea", body: "남아 있어야 해요" });

  // 권한, 확인, 날짜가 하나라도 맞지 않으면 아무것도 지우지 않는다.
  await expect(resetForOpening(db, { ...admin, role: "moderator" }, YES, eve)).rejects.toThrow("관리자만");
  await expect(resetForOpening(db, admin, { ...YES, backup: null }, eve)).rejects.toThrow("백업");
  await expect(resetForOpening(db, admin, { ...YES, phrase: "초기화" }, eve)).rejects.toThrow(AdminError);
  const late = new Date(before.getTime() + 3 * 86_400_000);
  expect([await resetWindow(db, eve), await resetWindow(db, before), await resetWindow(db, new Date(late.getTime() - 1)), await resetWindow(db, late)]).toEqual(["before", "after", "after", null]);
  await expect(resetForOpening(db, admin, YES, late)).rejects.toThrow("사흘 안에 한 번만");
  expect(await getBalance(db, id)).toBeGreaterThan(0);

  expect(await resetForOpening(db, admin, YES, eve)).toMatchObject({ people: 1, runs: 1, items: 2 });
  expect(await previewReset(db)).toEqual({ people: 1, points: 0, runs: 0, items: 0 });
  expect(await getBalance(db, id)).toBe(0);
  expect((await db.select().from(userItems).where(eq(userItems.userId, id))).map((i) => i.itemId).sort()).toEqual(starter);
  // 산 옷은 처음 고른 옷으로 돌아오고, 산 모자는 벗겨진다.
  const worn = (await getEquippedItems(db, id)).sort();
  expect(worn).toEqual(dressed.filter((i) => !i.startsWith("hat.")));
  expect(await db.select().from(suggestions)).toHaveLength(1);
  expect((await db.select({ n: users.nickname }).from(users).where(eq(users.id, id)))[0]!.n).toBeTruthy();
  expect((await db.select().from(auditLogs)).map((l) => l.action)).toEqual(expect.arrayContaining(["points.grant", "system.reset"]));
  expect((await auditPoints(db)).problems).toEqual([]);

  // 지운 뒤에도 평소처럼 놀 수 있고, 원장은 다시 지울 수 없다.
  expect((await getAttendance(db, id, eve)).done).toBe(false);
  await checkIn(db, id, eve);
  await applyPoints(db, { userId: id, amount: 1000, reason: "admin_adjust", idempotencyKey: "after" });
  expect(await purchaseItem(db, id, hat.id, hat.price!)).toMatchObject({ ok: true });
  expect(await pgErrorCode(db.execute(sql`delete from point_transactions`))).toBe("23001");
  expect(await pgErrorCode(db.execute(sql`truncate point_transactions cascade`))).toBe("23001");
});

it("초기화를 잊고 개장했으면 사흘 안에 한 번 지울 수 있고, 개장일이 오늘로 옮겨져 축제를 처음부터 한다", async () => {
  const { id } = await createUser(db), admin = { id: (await createUser(db)).id, role: "admin" as const }, next = new Date(before.getTime() + 86_400_000 + 600_000);
  await completeWelcome(db, id, { hair: "hair.short-chestnut", outfit: "outfit.town", hat: true });
  await grantPoints(db, admin, randomUUID(), id, 500, "시험용");
  // 두 번 눌러도 한 번만 지운다.
  const results = await Promise.allSettled([resetForOpening(db, admin, YES, next), resetForOpening(db, admin, YES, next)]);
  expect(results.map((r) => r.status).sort()).toEqual(["fulfilled", "rejected"]);
  expect(await getBalance(db, id)).toBe(0);
  expect((await getEventSettings(db)).opening).toBe(new Date(Date.parse(DEFAULT_OPENING) + 86_400_000).toISOString().slice(0, 10));
  // 이제 회원이 모은 것은 지울 수 없다.
  await grantPoints(db, admin, randomUUID(), id, 700, "개장 뒤");
  expect(await resetWindow(db, new Date(next.getTime() + 3_600_000))).toBeNull();
  await expect(resetForOpening(db, admin, YES, new Date(next.getTime() + 3_600_000))).rejects.toThrow("한 번만");
  expect(await getBalance(db, id)).toBe(700);
  expect((await auditPoints(db)).problems).toEqual([]);
});
