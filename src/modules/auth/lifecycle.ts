import { and, eq, ne, sql } from "drizzle-orm";
import type { Db } from "@/db";
import { accounts, auditLogs, chatMessages, sessions, suggestions, users } from "@/db/schema";

interface Audit { actorId: string | null; reason: string }

/** 바로 모든 기기에서 로그아웃되고 다시 로그인할 수 없다. */
export async function suspendUser(db: Db, userId: string, { actorId, reason }: Audit) {
  await db.transaction(async (tx) => {
    const changed = await tx.update(users).set({ status: "suspended", updatedAt: sql`now()` }).where(and(eq(users.id, userId), ne(users.status, "deleted"))).returning({ id: users.id });
    if (!changed.length) throw new Error("정지할 회원을 찾을 수 없습니다");
    await tx.delete(sessions).where(eq(sessions.userId, userId));
    await tx.insert(auditLogs).values({ actorId, action: "user.suspend", targetType: "user", targetId: userId, detail: { reason } });
  });
}

export async function restoreUser(db: Db, userId: string, { actorId, reason }: Audit) {
  await db.transaction(async (tx) => {
    const changed = await tx
      .update(users)
      .set({ status: sql`(case when ${users.nickname} is null then 'pending' else 'active' end)::user_status`, updatedAt: sql`now()` })
      .where(and(eq(users.id, userId), eq(users.status, "suspended")))
      .returning({ id: users.id });
    if (!changed.length) throw new Error("정지된 회원이 아닙니다");
    await tx.insert(auditLogs).values({ actorId, action: "user.restore", targetType: "user", targetId: userId, detail: { reason } });
  });
}

/** 역할을 바꾼다. 운영 화면에는 두지 않고 명령으로만 한다. */
export async function setRole(db: Db, userId: string, role: typeof users.$inferSelect["role"], { actorId, reason }: Audit) {
  await db.transaction(async (tx) => {
    const [user] = await tx.select({ role: users.role, status: users.status }).from(users).where(eq(users.id, userId)).for("update");
    if (!user || user.status === "deleted") throw new Error("역할을 바꿀 회원을 찾을 수 없습니다");
    if (user.role === role) throw new Error("이미 그 역할입니다");
    await tx.update(users).set({ role, updatedAt: sql`now()` }).where(eq(users.id, userId));
    await tx.insert(auditLogs).values({ actorId, action: "user.role", targetType: "user", targetId: userId, detail: { reason, from: user.role, to: role } });
  });
}

/** 개인정보와 로그인 정보를 지우고 기록은 익명으로 남긴다. 되돌릴 수 없다. */
export async function withdrawUser(db: Db, userId: string, { actorId, reason }: Audit) {
  await db.transaction(async (tx) => {
    const changed = await tx
      .update(users)
      .set({ status: "deleted", name: "탈퇴한 회원", nickname: null, image: null, email: `${userId}@deleted.invalid`, role: "member", updatedAt: sql`now()` })
      .where(and(eq(users.id, userId), ne(users.status, "deleted")))
      .returning({ id: users.id });
    if (!changed.length) throw new Error("탈퇴할 회원을 찾을 수 없습니다");
    await tx.delete(sessions).where(eq(sessions.userId, userId));
    await tx.delete(accounts).where(eq(accounts.userId, userId));
    await tx.delete(chatMessages).where(eq(chatMessages.userId, userId));
    // 건의에는 스스로 적은 개인정보가 있을 수 있다.
    await tx.delete(suggestions).where(eq(suggestions.userId, userId));
    await tx.insert(auditLogs).values({ actorId, action: "user.withdraw", targetType: "user", targetId: userId, detail: { reason } });
  });
}
