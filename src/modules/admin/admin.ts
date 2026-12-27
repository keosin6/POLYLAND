import { and, asc, count, desc, eq, inArray, ne, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import type { Db } from "@/db";
import { queryRows } from "@/db/rows";
import { auditLogs, gameRuns, games, users } from "@/db/schema";
import { findEvent, schedule } from "@/modules/events/catalog";
import { getEventSettings, saveEventSettings } from "@/modules/events/events";
import { kstDate } from "@/lib/time";
import { restoreUser, suspendUser } from "@/modules/auth/lifecycle";
import { hasRole, ROLE_RANK, type User } from "@/modules/auth/roles";
import { revokeRun } from "@/modules/runs/revoke";

/** 화면에 그대로 보여 줄 수 있는 거절 사유. */
export class AdminError extends Error {}
type Actor = Pick<User, "id" | "role">;

/** 운영자는 자신보다 낮은 역할의 회원만 다룰 수 있다. 자기 자신은 다룰 수 없다. */
export const canManage = (actor: Actor, target: Pick<User, "id" | "role">) => actor.id !== target.id && hasRole(actor, "moderator") && ROLE_RANK[actor.role] > ROLE_RANK[target.role];

function cleanReason(raw: unknown): string {
  const reason = typeof raw === "string" ? raw.normalize("NFC").trim().replace(/\s+/g, " ") : "";
  if (reason.length < 2 || reason.length > 200) throw new AdminError("사유를 2자에서 200자 사이로 적어 주세요.");
  return reason;
}

async function target(db: Db, actor: Actor, userId: string) {
  const [user] = await db.select({ id: users.id, role: users.role, status: users.status }).from(users).where(eq(users.id, userId));
  if (!user || user.status === "deleted") throw new AdminError("회원을 찾을 수 없어요.");
  if (!canManage(actor, user)) throw new AdminError("내 역할보다 낮은 회원만 다룰 수 있어요.");
  return user;
}

export async function changeSuspension(db: Db, actor: Actor, userId: string, suspend: boolean, rawReason: unknown) {
  const reason = cleanReason(rawReason), user = await target(db, actor, userId);
  if ((user.status === "suspended") === suspend) throw new AdminError(suspend ? "이미 정지된 회원이에요." : "정지된 회원이 아니에요.");
  await (suspend ? suspendUser : restoreUser)(db, userId, { actorId: actor.id, reason });
}

export async function revokeRecord(db: Db, actor: Actor, runId: string, rawReason: unknown) {
  const reason = cleanReason(rawReason);
  const [run] = await db.select({ userId: gameRuns.userId, status: gameRuns.status }).from(gameRuns).where(eq(gameRuns.id, runId));
  if (!run || run.status !== "verified") throw new AdminError("취소할 수 있는 기록이 아니에요.");
  await target(db, actor, run.userId);
  return revokeRun(db, runId, { actorId: actor.id, reason });
}

/** 게임을 열거나 닫는다. 닫아도 이미 시작한 판은 끝까지 할 수 있고, 새 판만 막힌다. */
export async function setGameEnabled(db: Db, actor: Actor, gameId: string, enabled: boolean, rawReason: unknown) {
  if (!hasRole(actor, "admin")) throw new AdminError("관리자만 게임을 열고 닫을 수 있어요.");
  const reason = cleanReason(rawReason);
  await db.transaction(async (tx) => {
    const changed = await tx.update(games).set({ enabled }).where(and(eq(games.id, gameId), ne(games.enabled, enabled))).returning({ id: games.id });
    if (!changed.length) throw new AdminError("이미 바뀌었거나 없는 게임이에요.");
    await tx.insert(auditLogs).values({ actorId: actor.id, action: enabled ? "game.open" : "game.close", targetType: "game", targetId: gameId, detail: { reason } });
  });
}

export interface UnusualRun { runId: string; userId: string; nickname: string; role: User["role"]; gameId: string; mode: string; score: number; previous: number | null; runs: number; endedAt: number }

/**
 * 사람이 살펴볼 만한 기록. 부정행위라는 뜻은 아니다.
 * 평소와 다름: 다섯 판 넘게 한 사람이 자기 최고 기록을 두 배 이상으로 뛰어넘었다.
 * 갑작스러운 1위: 다섯 판도 안 한 사람이 다섯 명 이상 겨룬 순위의 맨 위에 있다.
 */
export async function getUnusualRuns(db: Db, since: Date, limit = 50): Promise<UnusualRun[]> {
  return queryRows<UnusualRun>(db, sql`
    with history as (
      select r.id, r.user_id, r.game_id, r.mode, r.score, r.ended_at, g.score_order,
        count(*) over earlier as runs,
        case when g.score_order = 'desc' then max(r.score) over earlier else min(r.score) over earlier end as previous
      from game_runs r join games g on g.id = r.game_id
      where r.status = 'verified'
      window earlier as (partition by r.user_id, r.game_id, r.mode order by r.ended_at, r.id rows between unbounded preceding and 1 preceding)
    ), leaders as (
      select * from (
        select b.run_id, row_number() over (partition by b.game_id, b.mode order by case when g.score_order = 'desc' then -b.score else b.score end, b.achieved_at) as place,
          count(*) over (partition by b.game_id, b.mode) as players
        from game_bests b join games g on g.id = b.game_id join users u on u.id = b.user_id where u.status = 'active'
      ) ranked where place = 1 and players >= 5
    )
    select h.id as "runId", h.user_id as "userId", u.nickname, u.role, h.game_id as "gameId", h.mode, h.score::float8 as score, h.previous::float8 as previous, h.runs::int as runs,
      (extract(epoch from h.ended_at) * 1000)::float8 as "endedAt"
    from history h join users u on u.id = h.user_id
    where h.ended_at >= ${since.toISOString()}::timestamptz and u.status <> 'deleted' and u.nickname is not null and (
      (h.runs >= 5 and case when h.score_order = 'desc' then h.score >= h.previous * 2 else h.score * 2 <= h.previous end)
      or (h.runs < 5 and h.id in (select run_id from leaders))
    )
    order by h.ended_at desc limit ${limit}`);
}

export async function findMembers(db: Db, query: string, limit = 20) {
  const word = query.normalize("NFC").trim().toLowerCase();
  if (!word) return [];
  return db
    .select({ id: users.id, nickname: users.nickname, role: users.role, status: users.status })
    .from(users)
    .where(and(ne(users.status, "deleted"), sql`strpos(lower(${users.nickname}), ${word}) > 0`))
    .orderBy(asc(users.nickname))
    .limit(limit);
}

export async function getMember(db: Db, userId: string) {
  const [user] = await db
    .select({ id: users.id, nickname: users.nickname, role: users.role, status: users.status, createdAt: users.createdAt })
    .from(users)
    .where(and(eq(users.id, userId), ne(users.status, "deleted")));
  return user ?? null;
}

const PAGE = 50;
/** 감사 기록. 대상이 회원이나 판이면 그 사람의 닉네임을 함께 준다. userId를 주면 그 사람에 관한 것만 고른다. */
export async function getAuditLogs(db: Db, { page = 0, userId }: { page?: number; userId?: string } = {}) {
  const actor = alias(users, "actor"), subject = alias(users, "subject");
  // 비교하기 전에 uuid를 글자로 바꾼다. 게임처럼 uuid가 아닌 대상도 같은 칸을 쓰기 때문이다.
  const about = userId && or(and(eq(auditLogs.targetType, "user"), eq(auditLogs.targetId, userId)), and(eq(auditLogs.targetType, "game_run"), inArray(auditLogs.targetId, db.select({ id: sql<string>`${gameRuns.id}::text` }).from(gameRuns).where(eq(gameRuns.userId, userId)))));
  const [rows, [total]] = await Promise.all([
    db
      .select({ id: auditLogs.id, action: auditLogs.action, targetType: auditLogs.targetType, targetId: auditLogs.targetId, detail: auditLogs.detail, createdAt: auditLogs.createdAt, actor: actor.nickname, actorId: auditLogs.actorId, subject: subject.nickname, gameId: gameRuns.gameId, score: gameRuns.score })
      .from(auditLogs)
      .leftJoin(actor, eq(actor.id, auditLogs.actorId))
      .leftJoin(gameRuns, and(eq(auditLogs.targetType, "game_run"), eq(sql`${gameRuns.id}::text`, auditLogs.targetId)))
      .leftJoin(subject, sql`${subject.id}::text = case when ${auditLogs.targetType} = 'user' then ${auditLogs.targetId} else ${gameRuns.userId}::text end`)
      .where(about || undefined)
      .orderBy(desc(auditLogs.id))
      .limit(PAGE)
      .offset(page * PAGE),
    db.select({ n: count() }).from(auditLogs).where(about || undefined),
  ]);
  return { rows, pages: Math.max(1, Math.ceil(total!.n / PAGE)) };
}

/** 이벤트를 멈추거나 다시 연다. 멈춘 동안에는 보상을 받을 수 없지만, 한 일은 그대로 세어 둔다. */
export async function setEventPaused(db: Db, actor: Actor, eventId: string, pause: boolean, rawReason: unknown) {
  if (!hasRole(actor, "admin")) throw new AdminError("관리자만 이벤트를 바꿀 수 있어요.");
  const reason = cleanReason(rawReason);
  if (!findEvent(eventId)) throw new AdminError("이벤트를 찾을 수 없어요.");
  await db.transaction(async (tx) => {
    const now = await getEventSettings(tx);
    if (now.paused.includes(eventId) === pause) throw new AdminError(pause ? "이미 멈춘 이벤트예요." : "이미 열려 있는 이벤트예요.");
    await saveEventSettings(tx, { ...now, paused: pause ? [...now.paused, eventId] : now.paused.filter((id) => id !== eventId) });
    await tx.insert(auditLogs).values({ actorId: actor.id, action: pause ? "event.pause" : "event.resume", targetType: "event", targetId: eventId, detail: { reason } });
  });
}

/** 개장일을 바꾼다. 개장일에 맞춘 이벤트가 모두 함께 옮겨 간다. 이미 받은 보상은 다시 받을 수 없다. */
export async function setOpeningDay(db: Db, actor: Actor, day: unknown, rawReason: unknown, now = new Date()) {
  if (!hasRole(actor, "admin")) throw new AdminError("관리자만 개장일을 바꿀 수 있어요.");
  const reason = cleanReason(rawReason), time = typeof day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(day) ? Date.parse(day) : NaN;
  if (Number.isNaN(time) || new Date(time).toISOString().slice(0, 10) !== day) throw new AdminError("개장일을 골라 주세요.");
  if (day < kstDate(now)) throw new AdminError("지난 날짜로는 바꿀 수 없어요.");
  if (time > now.getTime() + 366 * 86_400_000) throw new AdminError("1년 안의 날짜를 골라 주세요.");
  await db.transaction(async (tx) => {
    const before = await getEventSettings(tx), opening = schedule(before.opening, now).find((s) => s.event.id === "opening")!;
    if (before.opening === day) throw new AdminError("지금과 같은 날짜예요.");
    if (opening.phase !== "upcoming") throw new AdminError("개장 축제가 이미 시작해서 바꿀 수 없어요.");
    await saveEventSettings(tx, { ...before, opening: day });
    await tx.insert(auditLogs).values({ actorId: actor.id, action: "event.opening", targetType: "system", targetId: "opening", detail: { reason: `${before.opening}에서 ${day}(으)로: ${reason}` } });
  });
}
