import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { eq } from "drizzle-orm";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Db } from "@/db";
import * as schema from "@/db/schema";
import { applyPoints } from "@/modules/points/ledger";
import { createUser } from "./helpers";

// PGlite는 연결이 하나라 경쟁 상황을 만들 수 없다. 실제 PostgreSQL 주소가 있을 때만 실행한다.
const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)("동시 요청 (실제 PostgreSQL)", () => {
  let client: postgres.Sql;
  let db: Db;
  beforeAll(async () => {
    client = postgres(url!, { max: 10, onnotice: () => {} });
    const instance = drizzle(client, { schema });
    await migrate(instance, { migrationsFolder: "drizzle" });
    db = instance;
  });
  afterAll(() => client.end());

  it("같은 보상을 동시에 20번 요청해도 한 번만 지급된다", async () => {
    const { id: userId } = await createUser(db);
    const change = { userId, amount: 100, reason: "game_reward", idempotencyKey: `run:${userId}` } as const;
    const results = await Promise.all(Array.from({ length: 20 }, () => applyPoints(db, change)));
    expect(results.filter((r) => !r.duplicate)).toHaveLength(1);
  });

  it("잔액 100으로 30짜리 차감을 동시에 10번 하면 3번만 성공한다", async () => {
    const { id: userId } = await createUser(db);
    await applyPoints(db, { userId, amount: 100, reason: "game_reward", idempotencyKey: `init:${userId}` });
    const results = await Promise.allSettled(
      Array.from({ length: 10 }, (_, i) => applyPoints(db, { userId, amount: -30, reason: "purchase", idempotencyKey: `buy:${userId}:${i}` })),
    );
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(3);
    const [account] = await db.select().from(schema.pointAccounts).where(eq(schema.pointAccounts.userId, userId));
    expect(account!.balance).toBe(10);
  });
});
