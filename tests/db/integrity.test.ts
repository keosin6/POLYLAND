import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Db } from "@/db";
import { avatarEquips, gameRuns, games, items, pointAccounts, pointTransactions, userItems } from "@/db/schema";
import { queryRows } from "@/db/rows";
import { applyPoints, InsufficientPointsError } from "@/modules/points/ledger";
import { createTestDb, createUser, pgErrorCode } from "./helpers";

const FK = "23503", UNIQUE = "23505", CHECK = "23514", RESTRICTED = "23001";

let db: Db;
let close: () => Promise<void>;

beforeAll(async () => {
  ({ db, close } = await createTestDb());
  await db.insert(games).values({ id: "g", title: "게임", scoreOrder: "desc" });
  await db.insert(items).values([
    { id: "hat-a", slot: "hat", name: "모자", price: 100 },
    { id: "hair-a", slot: "hair", name: "머리" },
  ]);
});
afterAll(() => close());

describe("포인트 원장", () => {
  it("지급과 차감이 잔액과 원장에 함께 남는다", async () => {
    const { id: userId } = await createUser(db);
    await applyPoints(db, { userId, amount: 300, reason: "game_reward", idempotencyKey: `a:${userId}` });
    const { transaction } = await applyPoints(db, { userId, amount: -120, reason: "purchase", idempotencyKey: `b:${userId}` });
    expect(transaction.balanceAfter).toBe(180);
    const [account] = await db.select().from(pointAccounts).where(eq(pointAccounts.userId, userId));
    expect(account!.balance).toBe(180);
  });

  it("같은 멱등 키는 한 번만 지급한다", async () => {
    const { id: userId } = await createUser(db);
    const change = { userId, amount: 50, reason: "mission_reward", idempotencyKey: `m:${userId}` } as const;
    expect((await applyPoints(db, change)).duplicate).toBe(false);
    expect((await applyPoints(db, change)).duplicate).toBe(true);
    const rows = await db.select().from(pointTransactions).where(eq(pointTransactions.userId, userId));
    expect(rows).toHaveLength(1);
    await expect(applyPoints(db, { ...change, amount: 5000 })).rejects.toThrow("이미 쓰였습니다");
  });

  it("잔액보다 많이 쓰면 아무것도 바뀌지 않는다", async () => {
    const { id: userId } = await createUser(db);
    await applyPoints(db, { userId, amount: 10, reason: "game_reward", idempotencyKey: `c:${userId}` });
    await expect(applyPoints(db, { userId, amount: -11, reason: "purchase", idempotencyKey: `d:${userId}` })).rejects.toThrow(InsufficientPointsError);
    const rows = await db.select().from(pointTransactions).where(eq(pointTransactions.userId, userId));
    expect(rows).toHaveLength(1);
  });

  it("원장은 수정하거나 지울 수 없다", async () => {
    expect(await pgErrorCode(db.update(pointTransactions).set({ amount: 999 }))).toBe(RESTRICTED);
    expect(await pgErrorCode(db.delete(pointTransactions))).toBe(RESTRICTED);
  });
});

describe("게임 기록", () => {
  const run = (userId: string) => ({ userId, gameId: "g", rulesetVersion: 1, seed: "s", expiresAt: new Date(Date.now() + 60_000) });

  it("진행 중인 판은 게임마다 하나뿐이다", async () => {
    const { id } = await createUser(db);
    await db.insert(gameRuns).values(run(id));
    expect(await pgErrorCode(db.insert(gameRuns).values(run(id)))).toBe(UNIQUE);
  });

  it("검증된 기록은 점수를 바꿀 수 없고 취소만 가능하다", async () => {
    const { id } = await createUser(db);
    const [row] = await db.insert(gameRuns).values(run(id)).returning();
    const mine = eq(gameRuns.id, row!.id);
    expect(await pgErrorCode(db.update(gameRuns).set({ status: "verified" }).where(mine))).toBe(CHECK);
    expect(await pgErrorCode(db.update(gameRuns).set({ seed: "other" }).where(mine))).toBe(RESTRICTED);
    await db.update(gameRuns).set({ status: "verified", score: 10, durationMs: 1000, endedAt: new Date() }).where(mine);
    expect(await pgErrorCode(db.update(gameRuns).set({ score: 9999 }).where(mine))).toBe(RESTRICTED);
    expect(await pgErrorCode(db.update(gameRuns).set({ status: "revoked", score: 9999 }).where(mine))).toBe(RESTRICTED);
    await db.update(gameRuns).set({ status: "revoked", rejectReason: "운영자 취소" }).where(mine);
  });
});

describe("아바타 장착", () => {
  it("보유한 아이템을 맞는 칸에만 장착할 수 있다", async () => {
    const { id: userId } = await createUser(db);
    expect(await pgErrorCode(db.insert(avatarEquips).values({ userId, slot: "hat", itemId: "hat-a" }))).toBe(FK);
    await db.insert(userItems).values([
      { userId, itemId: "hat-a", source: "starter" },
      { userId, itemId: "hair-a", source: "starter" },
    ]);
    expect(await pgErrorCode(db.insert(avatarEquips).values({ userId, slot: "hat", itemId: "hair-a" }))).toBe(FK);
    await db.insert(avatarEquips).values({ userId, slot: "hat", itemId: "hat-a" });
  });
});

describe("행 보안", () => {
  it("모든 테이블에 켜져 있어 Supabase의 웹 API로는 읽을 수 없다", async () => {
    expect(await queryRows(db, sql`select tablename from pg_tables where schemaname = 'public' and not rowsecurity`)).toEqual([]);
    await db.execute(sql`create role web_visitor`);
    await db.execute(sql`grant select on all tables in schema public to web_visitor`);
    await db.execute(sql`set role web_visitor`);
    const seen = await queryRows(db, sql`select id from items`);
    await db.execute(sql`reset role`);
    expect(seen).toEqual([]);
  });
});
