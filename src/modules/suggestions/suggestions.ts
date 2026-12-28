import { and, asc, count, desc, eq, gte, isNotNull, isNull, sql } from "drizzle-orm";
import type { Db } from "@/db";
import { suggestions, users } from "@/db/schema";
import { cleanBody } from "@/lib/text";
import { startOfKstDay } from "@/lib/time";

export const KINDS = { bug: "오류", idea: "바라는 점", other: "그 밖의 말" } as const;
export type Kind = keyof typeof KINDS;
export const SUGGESTION_MAX = 1000, REPLY_MAX = 500;
/** 한 사람이 하루에 보낼 수 있는 건의. */
export const DAILY_LIMIT = 5;

/** 화면에 그대로 보여 줄 수 있는 거절 사유. */
export class SuggestionError extends Error {}

/** 건의를 남긴다. 같은 id로 다시 보내면 아무것도 하지 않는다. */
export async function sendSuggestion(db: Db, userId: string, id: string, input: { kind: unknown; body: unknown }, now = new Date()) {
  const body = cleanBody(input.body), kind = input.kind;
  if (typeof kind !== "string" || !Object.hasOwn(KINDS, kind)) throw new SuggestionError("어떤 이야기인지 골라 주세요.");
  if (body.length < 5 || body.length > SUGGESTION_MAX) throw new SuggestionError(`내용을 5자에서 ${SUGGESTION_MAX.toLocaleString("ko-KR")}자 사이로 적어 주세요.`);
  await db.transaction(async (tx) => {
    // 여러 창에서 한꺼번에 보내도 하루 한도를 넘지 않게 차례대로 센다.
    await tx.select({ id: users.id }).from(users).where(eq(users.id, userId)).for("update");
    const [same] = await tx.select({ userId: suggestions.userId }).from(suggestions).where(eq(suggestions.id, id));
    if (same?.userId === userId) return;
    if (same) throw new SuggestionError("화면을 새로 고친 뒤 다시 보내 주세요.");
    const [today] = await tx.select({ n: count() }).from(suggestions).where(and(eq(suggestions.userId, userId), gte(suggestions.createdAt, startOfKstDay(now))));
    if (today!.n >= DAILY_LIMIT) throw new SuggestionError(`건의는 하루에 ${DAILY_LIMIT}개까지 보낼 수 있어요. 내일 다시 보내 주세요.`);
    await tx.insert(suggestions).values({ id, userId, kind: kind as Kind, body, createdAt: now });
  });
}

/** 내가 보낸 건의. 새것부터 준다. */
export const getMySuggestions = (db: Db, userId: string, limit = 30) =>
  db.select({ id: suggestions.id, kind: suggestions.kind, body: suggestions.body, createdAt: suggestions.createdAt, reply: suggestions.reply, repliedAt: suggestions.repliedAt, readAt: suggestions.readAt })
    .from(suggestions).where(eq(suggestions.userId, userId)).orderBy(desc(suggestions.createdAt)).limit(limit);

/** 화면에 보인 때까지 온 답장을 읽은 것으로 적는다. 그 뒤에 온 답장은 그대로 남는다. */
export async function markRepliesRead(db: Db, userId: string, until: number, now = new Date()) {
  const seen = new Date(Math.min(until, now.getTime()));
  await db.update(suggestions).set({ readAt: seen }).where(and(eq(suggestions.userId, userId), isNull(suggestions.readAt), sql`${suggestions.repliedAt} <= ${seen.toISOString()}::timestamptz`));
}

/** 운영실에서 보는 건의. 답장을 기다리는 것은 오래된 것부터, 답장한 것은 최근 것부터 준다. */
export async function getSuggestions(db: Db, answered = 30) {
  const read = () => db.select({ id: suggestions.id, userId: suggestions.userId, nickname: users.nickname, kind: suggestions.kind, body: suggestions.body, createdAt: suggestions.createdAt, reply: suggestions.reply, repliedAt: suggestions.repliedAt })
    .from(suggestions).innerJoin(users, eq(users.id, suggestions.userId));
  const [waiting, done] = await Promise.all([
    read().where(isNull(suggestions.reply)).orderBy(asc(suggestions.createdAt)).limit(100),
    read().where(isNotNull(suggestions.reply)).orderBy(desc(suggestions.repliedAt)).limit(answered),
  ]);
  return { waiting, done };
}

/** 광장에 알릴 것: 아직 읽지 않은 내 답장과, 운영자에게만 보일 기다리는 건의의 수. */
export async function getSuggestionNews(db: Db, userId: string, staff: boolean) {
  const [[mine], [all]] = await Promise.all([
    db.select({ n: count() }).from(suggestions).where(and(eq(suggestions.userId, userId), isNotNull(suggestions.reply), isNull(suggestions.readAt))),
    staff ? db.select({ n: count() }).from(suggestions).where(isNull(suggestions.reply)) : [{ n: 0 }],
  ]);
  return { replies: mine!.n, waiting: all!.n };
}
