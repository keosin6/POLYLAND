import { randomUUID } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import type { Db } from "@/db";
import * as schema from "@/db/schema";

/** 실제 마이그레이션을 적용한 메모리 PostgreSQL. 외부 DB 없이 제약 조건까지 검증한다. */
export async function createTestDb() {
  const client = new PGlite();
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: "drizzle" });
  return { db: db as Db, close: () => client.close() };
}

export async function createUser(db: Db) {
  const [user] = await db
    .insert(schema.users)
    .values({ name: "테스트", email: `${randomUUID()}@example.test`, status: "active" })
    .returning();
  return user!;
}

/** Drizzle이 감싼 오류에서 PostgreSQL 오류 코드를 꺼낸다. */
export async function pgErrorCode(query: PromiseLike<unknown>): Promise<string | undefined> {
  try {
    await query;
  } catch (error) {
    return ((error as Error).cause as { code?: string } | undefined)?.code ?? String(error);
  }
}
