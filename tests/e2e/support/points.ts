import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../../../src/db/schema";
import { applyPoints } from "../../../src/modules/points/ledger";
import { DATABASE_URL } from "./env";

/** 운영자 조정으로 포인트를 넣는다. 게임으로 모으는 길은 games.spec.ts에서 확인한다. */
export async function grant(discordId: string, amount: number) {
  const sql = postgres(DATABASE_URL, { max: 1 });
  try {
    const [account] = await sql`select user_id from accounts where account_id = ${discordId}`;
    await applyPoints(drizzle(sql, { schema }), { userId: account!.user_id, amount, reason: "admin_adjust", idempotencyKey: `admin:e2e-${discordId}` });
  } finally {
    await sql.end();
  }
}
