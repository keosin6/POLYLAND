import { lt } from "drizzle-orm";
import type { Db } from "@/db";
import { auditLogs, rateLimits, sessions, verifications } from "@/db/schema";
import { settleRaids } from "@/modules/casino/raids";
import { settleCrashes } from "@/modules/casino/solo";
import { sweepTables } from "@/modules/casino/tables";
import { sweepRooms } from "@/modules/yut/rooms";
import { sweepChat } from "@/modules/chat/chat";
import { sweepDuels } from "@/modules/duel/duels";
import { settleEvents } from "@/modules/events/events";
import { auditPoints } from "@/modules/points/audit";

const DAY = 86_400_000;

/** 하루 한 번 하는 일: 기한이 지난 로그인 정보를 지우고, 포인트가 서로 맞는지 검사한다. 어긋나면 운영실에 남긴다. */
export async function runDaily(db: Db, now = new Date()) {
  await db.delete(sessions).where(lt(sessions.expiresAt, now));
  await db.delete(verifications).where(lt(verifications.expiresAt, now));
  await db.delete(rateLimits).where(lt(rateLimits.lastRequest, now.getTime() - DAY));
  // 화면을 닫고 나간 판과 탁자를 정리해, 돌려줄 포인트가 묶여 있지 않게 한다.
  await settleCrashes(db, now);
  await settleRaids(db, now);
  await sweepTables(db, now.getTime());
  await sweepRooms(db, now.getTime());
  await sweepDuels(db, now.getTime());
  await sweepChat(db, now);
  await settleEvents(db, now);
  const { problems } = await auditPoints(db);
  if (problems.length) {
    const checks = [...new Set(problems.map((p) => p.check))].join(", ");
    await db.insert(auditLogs).values({ actorId: null, action: "points.mismatch", targetType: "system", targetId: "points", detail: { reason: `${problems.length}건이 어긋났어요: ${checks}. pnpm points:check로 확인하세요.` } });
  }
  return problems.length;
}
