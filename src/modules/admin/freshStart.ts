import { and, desc, eq, sql } from "drizzle-orm";
import type { Db } from "@/db";
import { queryRows } from "@/db/rows";
import { auditLogs } from "@/db/schema";
import { hasRole, type User } from "@/modules/auth/roles";
import { schedule } from "@/modules/events/catalog";
import { getEventSettings, saveEventSettings } from "@/modules/events/events";
import { kstDate } from "@/lib/time";
import { AdminError } from "./admin";

/** 공개할 때 비우는 표. 새 표를 만들면 여기나 KEPT에 넣는다. 빠뜨리면 테스트에서 걸린다. */
export const WIPED = [
  "point_accounts", "point_transactions", "point_grants", "purchases", "box_opens", "game_runs", "game_bests", "mission_progress", "user_achievements",
  "attendance", "event_rewards", "folk_bonds", "folk_errands", "casino_rounds", "casino_tables", "casino_transfers", "casino_raids",
  "duels", "duel_seats", "duel_results", "yut_rooms", "yut_members", "yut_throws", "chat_messages",
] as const;
/** 그대로 두는 표. user_items와 avatar_equips는 첫 입장 때 받은 것만 남기고, items는 판매 수량만 되돌린다. */
export const KEPT = [
  "users", "accounts", "sessions", "verifications", "rate_limits", "settings", "audit_logs", "games", "items", "missions", "achievements",
  "user_items", "avatar_equips", "notices", "notice_seen", "suggestions", "plaza_presence", "plaza_usage",
] as const;

export const RESET_PHRASE = "모두 초기화";
/** 벗겨 두지 않는 칸. 사라질 것을 입고 있었으면 처음 받은 것으로 갈아입힌다. */
const DRESSED = sql`('face', 'outfit', 'shoes', 'hair')`;

export interface ResetPreview { people: number; points: number; runs: number; items: number }

/** 개장한 뒤에도 초기화할 수 있는 기간 */
const GRACE_MS = 3 * 86_400_000;
export type ResetWindow = "before" | "after" | null;

/**
 * 초기화할 수 있는 때. 개장 축제가 시작하기 전에는 몇 번이든 할 수 있다(before).
 * 초기화를 잊고 문을 열었을 때를 위해 개장하고 사흘 안에도 한 번은 할 수 있다(after). 그 뒤에는 회원이 모은 것을 지울 수 없다.
 */
export async function resetWindow(db: Db, now = new Date()): Promise<ResetWindow> {
  const { opening } = await getEventSettings(db), { phase, start } = schedule(opening, now).find((s) => s.event.id === "opening")!;
  if (phase === "upcoming") return "before";
  if (now.getTime() >= start.getTime() + GRACE_MS) return null;
  const last = await lastReset(db);
  return last?.late ? null : "after"; // 개장 전에 지운 것은 세지 않는다.
}

/** 마지막으로 초기화한 때 */
export async function lastReset(db: Db): Promise<{ at: Date; /** 개장한 뒤에 지웠다 */ late: boolean } | null> {
  const [row] = await db.select({ at: auditLogs.createdAt, detail: auditLogs.detail }).from(auditLogs)
    .where(and(eq(auditLogs.targetType, "system"), eq(auditLogs.targetId, "opening"), eq(auditLogs.action, "system.reset"))).orderBy(desc(auditLogs.id)).limit(1);
  return row ? { at: row.at, late: !!(row.detail as { late?: boolean }).late } : null;
}

export async function previewReset(db: Db): Promise<ResetPreview> {
  const [row] = await queryRows<ResetPreview>(db, sql`select
    (select count(*) from users where status in ('active', 'suspended'))::int as people,
    (select coalesce(sum(balance), 0) from point_accounts)::float8 as points,
    (select count(*) from game_runs)::int as runs,
    (select count(*) from user_items where source <> 'starter')::int as items`);
  return row!;
}

/** 시험 기간에 모은 것을 모두 지우고 같은 출발선에 세운다. 되돌릴 수 없다. 개장한 뒤에 지우면 개장일도 오늘로 옮긴다. 중간에 실패하면 아무것도 지우지 않는다. */
export async function resetForOpening(db: Db, actor: Pick<User, "id" | "role">, confirm: { phrase: unknown; backup: unknown }, now = new Date()): Promise<ResetPreview> {
  if (!hasRole(actor, "admin")) throw new AdminError("관리자만 초기화할 수 있어요.");
  if (confirm.backup !== "yes") throw new AdminError("먼저 백업이 끝났는지 확인해 주세요.");
  if (typeof confirm.phrase !== "string" || confirm.phrase.normalize("NFC").trim() !== RESET_PHRASE) throw new AdminError(`확인 칸에 "${RESET_PHRASE}"라고 적어 주세요.`);
  try {
    return await db.transaction(async (tx) => {
      // 누가 놀고 있으면 그 일이 끝나기를 잠깐만 기다린다.
      await tx.execute(sql`set local lock_timeout = '10s'`);
      await tx.execute(sql.raw(`lock table ${WIPED.join(", ")}, user_items, avatar_equips in access exclusive mode`));
      // 잠근 뒤에 본다. 두 번 눌러도 둘째는 이미 초기화한 것을 알고 멈춘다.
      const when = await resetWindow(tx, now);
      if (!when) throw new AdminError("개장한 뒤에는 사흘 안에 한 번만 초기화할 수 있어요.");
      const before = await previewReset(tx);
      // 원장은 지울 수 없게 막혀 있다. 이 트랜잭션 안에서만 잠깐 풀었다가 다시 막는다.
      await tx.execute(sql`alter table point_transactions disable trigger point_transactions_append_only`);
      await tx.execute(sql.raw(`truncate table ${WIPED.join(", ")}`));
      await tx.execute(sql`alter table point_transactions enable trigger point_transactions_append_only`);

      await tx.execute(sql`
        update avatar_equips e set item_id = s.item_id, equipped_at = now()
        from (select distinct on (u.user_id, i.slot) u.user_id, i.slot, u.item_id from user_items u join items i on i.id = u.item_id
              where u.source = 'starter' and i.slot in ${DRESSED} order by u.user_id, i.slot, u.item_id) s
        where s.user_id = e.user_id and s.slot = e.slot
          and exists (select 1 from user_items o where o.user_id = e.user_id and o.item_id = e.item_id and o.source <> 'starter')`);
      await tx.execute(sql`delete from user_items where source <> 'starter'`);
      await tx.execute(sql`update items set stock_sold = 0 where stock_sold <> 0`);
      let moved = "";
      if (when === "after") {
        const settings = await getEventSettings(tx), today = kstDate(now);
        if (settings.opening !== today) { await saveEventSettings(tx, { ...settings, opening: today }); moved = ` 개장일을 ${settings.opening}에서 ${today}(으)로 옮겼어요.`; }
      }
      await tx.insert(auditLogs).values({ createdAt: now, actorId: actor.id, action: "system.reset", targetType: "system", targetId: "opening", detail: { late: when === "after", reason: `회원 ${before.people}명의 포인트 ${before.points.toLocaleString("ko-KR")}, 게임 기록 ${before.runs}개, 아이템 ${before.items}개를 지웠어요.${moved}` } });
      return before;
    });
  } catch (error) {
    const code = ((error as Error).cause as { code?: string } | undefined)?.code;
    if (code === "55P03" || code === "40P01") throw new AdminError("지금 놀고 있는 사람이 있어 초기화하지 못했어요. 지워진 것은 없어요. 잠시 뒤 다시 해 주세요.");
    throw error;
  }
}
