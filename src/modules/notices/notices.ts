import { and, desc, gt, isNull, lte, sql } from "drizzle-orm";
import type { Db } from "@/db";
import { queryRows } from "@/db/rows";
import { notices, noticeSeen } from "@/db/schema";

export const TITLE_MAX = 40, BODY_MAX = 1000;
/** 공지를 광장에 띄워 두는 날수. */
export const NOTICE_DAYS = [1, 3, 7, 30] as const;

export interface News {
  /** 지금 띄워 둔 공지 가운데 가장 새것. */
  notice: { title: string; unread: boolean } | null;
  /** 아직 보지 않은, 운영실에서 받은 포인트의 합. */
  received: number;
}

/** 광장에 알릴 소식. */
export async function getNews(db: Db, userId: string, now = new Date()): Promise<News> {
  const at = now.toISOString();
  const [row] = await queryRows<{ title: string | null; unread: boolean | null; received: number }>(db, sql`
    with seen as (select coalesce((select seen_at from notice_seen where user_id = ${userId}), '-infinity'::timestamptz) as seen_at),
      latest as (select title, created_at from notices where removed_at is null and ends_at > ${at}::timestamptz order by created_at desc limit 1)
    select l.title, l.created_at > s.seen_at as unread,
      (select coalesce(sum(amount), 0) from point_transactions where user_id = ${userId} and reason = 'admin_adjust' and idempotency_key like 'grant:%' and created_at > s.seen_at)::float8 as received
    from seen s left join latest l on true`);
  return { notice: row?.title ? { title: row.title, unread: !!row.unread } : null, received: row?.received ?? 0 };
}

const columns = { id: notices.id, title: notices.title, body: notices.body, createdAt: notices.createdAt, endsAt: notices.endsAt };

/** 내리지 않은 공지를 띄워 둔 것과 지난 것으로 나눈다. */
export async function getNotices(db: Db, now = new Date(), past = 20) {
  const shown = isNull(notices.removedAt);
  const [live, old] = await Promise.all([
    db.select(columns).from(notices).where(and(shown, gt(notices.endsAt, now))).orderBy(desc(notices.createdAt)),
    db.select(columns).from(notices).where(and(shown, lte(notices.endsAt, now))).orderBy(desc(notices.createdAt)).limit(past),
  ]);
  return { live, old };
}

export interface Received { id: string; amount: number; message: string; createdAt: number }
/** 운영실에서 받은 포인트와 함께 온 말. */
export const getReceived = (db: Db, userId: string, limit = 10) => queryRows<Received>(db, sql`
  select g.id, t.amount::float8 as amount, g.message, (extract(epoch from t.created_at) * 1000)::float8 as "createdAt"
  from point_transactions t join point_grants g on g.id::text = split_part(t.idempotency_key, ':', 2)
  where t.user_id = ${userId} and t.reason = 'admin_adjust' and t.idempotency_key like 'grant:%'
  order by t.id desc limit ${limit}`);

/** 여기까지 봤다고 적는다. 뒤로 돌아가거나 앞날로 갈 수 없다. */
export async function markSeen(db: Db, userId: string, until: number, now = new Date()) {
  const seenAt = new Date(Math.min(until, now.getTime()));
  await db.insert(noticeSeen).values({ userId, seenAt }).onConflictDoUpdate({ target: noticeSeen.userId, set: { seenAt: sql`greatest(${noticeSeen.seenAt}, excluded.seen_at)` } });
}
