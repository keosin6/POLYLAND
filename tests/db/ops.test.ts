import { eq } from "drizzle-orm";
import { expect, it } from "vitest";
import { auditLogs, pointAccounts, rateLimits, sessions } from "@/db/schema";
import { runDaily } from "@/modules/ops/daily";
import { applyPoints } from "@/modules/points/ledger";
import { createTestDb, createUser } from "./helpers";

it("매일 점검은 기한이 지난 로그인만 지우고, 포인트가 어긋날 때만 경고를 남긴다", async () => {
  const { db, close } = await createTestDb();
  const { id: userId } = await createUser(db), now = new Date(), hour = 3_600_000;
  await db.insert(sessions).values([{ userId, token: "old", expiresAt: new Date(now.getTime() - hour) }, { userId, token: "live", expiresAt: new Date(now.getTime() + hour) }]);
  await db.insert(rateLimits).values([{ key: "old", count: 1, lastRequest: now.getTime() - 48 * hour }, { key: "live", count: 1, lastRequest: now.getTime() }]);
  await applyPoints(db, { userId, amount: 100, reason: "admin_adjust", idempotencyKey: "admin:1" });
  expect(await runDaily(db, now)).toBe(0);
  expect((await db.select().from(sessions)).map((s) => s.token)).toEqual(["live"]);
  expect((await db.select().from(rateLimits)).map((r) => r.key)).toEqual(["live"]);
  expect(await db.select().from(auditLogs)).toEqual([]);

  await db.update(pointAccounts).set({ balance: 70 }).where(eq(pointAccounts.userId, userId));
  expect(await runDaily(db, now)).toBeGreaterThan(0);
  expect(await db.select().from(auditLogs)).toMatchObject([{ action: "points.mismatch", targetType: "system" }]);
  await close();
});
