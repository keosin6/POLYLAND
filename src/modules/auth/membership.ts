import { and, eq, isNull, lt, or } from "drizzle-orm";
import type { Db } from "@/db";
import { sessions, users } from "@/db/schema";
import type { Membership } from "./discord";

const HOUR = 3_600_000;
/** 이 시간이 지나면 디스코드에 다시 묻는다. */
export const RECHECK_AFTER = 24 * HOUR;
/** 디스코드 장애로 확인하지 못해도 이 시간까지는 입장을 허용한다. */
export const GRACE = 72 * HOUR;
const RETRY_AFTER = 10 * 60_000;

type Subject = Pick<typeof users.$inferSelect, "id" | "membershipVerifiedAt">;

/** 아직 조직원으로 볼 수 있으면 true. 조직을 떠났으면 모든 기기에서 로그아웃시킨다. */
export async function ensureMembership(db: Db, user: Subject, check: () => Promise<Membership>, now = new Date()): Promise<boolean> {
  const age = now.getTime() - (user.membershipVerifiedAt?.getTime() ?? 0);
  if (age < RECHECK_AFTER) return true;

  // 동시에 들어온 요청 중 하나만 확인한다. 디스코드의 갱신 토큰은 한 번만 쓸 수 있다.
  const claimed = await db
    .update(users)
    .set({ membershipAttemptedAt: now })
    .where(and(eq(users.id, user.id), or(isNull(users.membershipAttemptedAt), lt(users.membershipAttemptedAt, new Date(now.getTime() - RETRY_AFTER)))))
    .returning({ id: users.id });

  if (claimed.length) {
    const result = await check();
    if (result === "member") {
      await db.update(users).set({ membershipVerifiedAt: now, membershipAttemptedAt: null }).where(eq(users.id, user.id));
      return true;
    }
    if (result !== "unavailable") {
      await db.delete(sessions).where(eq(sessions.userId, user.id));
      return false;
    }
  }
  return age < GRACE;
}
