import { eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import { connect } from "@/db/connect";
import * as schema from "@/db/schema";
import { serverEnv } from "@/lib/env";
import { restoreUser, setRole, suspendUser, withdrawUser } from "@/modules/auth/lifecycle";

// 회원 관리 도구. 정지와 복구는 운영 화면에서도 할 수 있고, 역할과 탈퇴는 여기서만 한다.
const ROLES = schema.userRole.enumValues;
const actions = { suspend: suspendUser, restore: restoreUser, withdraw: withdrawUser };
const [action, nickname, ...rest] = process.argv.slice(2);
const role = action === "role" ? ROLES.find((r) => r === rest[0]) : undefined;
const reason = (role ? rest.slice(1) : rest).join(" ");
if (!action || !(action in actions || role) || !nickname || !reason) {
  console.error(`사용법: pnpm user <suspend|restore|withdraw> <닉네임> <사유>\n        pnpm user role <닉네임> <${ROLES.join("|")}> <사유>`);
  process.exit(1);
}

const client = connect(serverEnv().DATABASE_URL, { max: 1 });
try {
  const db = drizzle(client, { schema });
  const [user] = await db.select().from(schema.users).where(eq(sql`lower(${schema.users.nickname})`, nickname.toLowerCase()));
  if (!user) throw new Error(`닉네임을 찾을 수 없습니다: ${nickname}`);
  const audit = { actorId: null, reason };
  await (role ? setRole(db, user.id, role, audit) : actions[action as keyof typeof actions](db, user.id, audit));
  console.log(`${nickname}: ${action} 완료`);
} catch (error) {
  console.error((error as Error).message);
  process.exitCode = 1;
} finally {
  await client.end();
}
