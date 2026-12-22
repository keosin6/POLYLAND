import { eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "@/db/schema";
import { serverEnv } from "@/lib/env";
import { restoreUser, suspendUser, withdrawUser } from "@/modules/auth/lifecycle";

// 운영 화면이 생기기 전까지 쓰는 회원 관리 도구.
const actions = { suspend: suspendUser, restore: restoreUser, withdraw: withdrawUser };
const [action, nickname, ...reason] = process.argv.slice(2);
if (!action || !(action in actions) || !nickname || !reason.length) {
  console.error("사용법: pnpm user <suspend|restore|withdraw> <닉네임> <사유>");
  process.exit(1);
}

const client = postgres(serverEnv().DATABASE_URL, { max: 1 });
try {
  const db = drizzle(client, { schema });
  const [user] = await db.select().from(schema.users).where(eq(sql`lower(${schema.users.nickname})`, nickname.toLowerCase()));
  if (!user) throw new Error(`닉네임을 찾을 수 없습니다: ${nickname}`);
  await actions[action as keyof typeof actions](db, user.id, { actorId: null, reason: reason.join(" ") });
  console.log(`${nickname}: ${action} 완료`);
} catch (error) {
  console.error((error as Error).message);
  process.exitCode = 1;
} finally {
  await client.end();
}
