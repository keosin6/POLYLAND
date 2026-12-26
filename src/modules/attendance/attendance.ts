import { and, desc, eq, gte } from "drizzle-orm";
import type { Db } from "@/db";
import { attendance } from "@/db/schema";
import { kstDate } from "@/lib/time";
import { applyPoints, lockAccount } from "@/modules/points/ledger";

const DAY = 86_400_000;
/** 이어서 출석한 날마다 받는 포인트. 이레를 채우면 다시 첫날 보상부터 시작한다. */
export const ATTENDANCE_REWARDS = [20, 20, 30, 30, 40, 40, 100] as const;
export const rewardOf = (streak: number) => ATTENDANCE_REWARDS[(streak - 1) % ATTENDANCE_REWARDS.length]!;

export interface AttendanceStatus {
  /** 오늘 날짜(한국 시간). 예: "2027-01-04" */
  today: string;
  /** 오늘 이미 출석했는지 */
  done: boolean;
  /** 오늘까지 이어서 출석한 날 수. 아직 출석하지 않았으면 지금 출석했을 때의 값이다. */
  streak: number;
  /** 오늘 받은 포인트. 아직이면 받을 포인트다. */
  reward: number;
  /** 이번 달에 출석한 날짜 */
  month: string[];
}

export async function getAttendance(db: Db, userId: string, now = new Date()): Promise<AttendanceStatus> {
  const today = kstDate(now), yesterday = kstDate(new Date(now.getTime() - DAY)), monthStart = `${today.slice(0, 8)}01`;
  const rows = await db
    .select({ day: attendance.day, streak: attendance.streak, reward: attendance.reward })
    .from(attendance)
    .where(and(eq(attendance.userId, userId), gte(attendance.day, yesterday < monthStart ? yesterday : monthStart)))
    .orderBy(desc(attendance.day));
  const mine = rows.find((r) => r.day === today);
  const streak = mine?.streak ?? (rows.find((r) => r.day === yesterday)?.streak ?? 0) + 1;
  return { today, done: !!mine, streak, reward: mine?.reward ?? rewardOf(streak), month: rows.map((r) => r.day).filter((d) => d >= monthStart) };
}

/** 오늘 출석하고 포인트를 받는다. 이미 출석했으면 아무것도 바꾸지 않고 granted가 false다. */
export async function checkIn(db: Db, userId: string, now = new Date()): Promise<AttendanceStatus & { granted: boolean }> {
  return db.transaction(async (tx) => {
    // 여러 창에서 동시에 눌러도 차례대로 처리한다.
    await lockAccount(tx, userId);
    const status = await getAttendance(tx, userId, now);
    if (status.done) return { ...status, granted: false };
    const { today, streak, reward } = status;
    const { transaction } = await applyPoints(tx, { userId, amount: reward, reason: "attendance", idempotencyKey: `attendance:${userId}:${today}` });
    await tx.insert(attendance).values({ userId, day: today, streak, reward, transactionId: transaction.id });
    return { ...status, done: true, month: [today, ...status.month], granted: true };
  });
}
