import { and, eq, gte, isNull, lt, sql } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "@/db";
import { queryRows } from "@/db/rows";
import { auditLogs, chatMessages } from "@/db/schema";
import { hasRole, type Role } from "@/modules/auth/roles";
import { countRequest, savingOf } from "@/modules/plaza/usage";
import { RunError } from "@/modules/runs/runs";
import { BURST, CHAT_MAX, type ChatMessage, type ChatNews, cleanChat, KEEP_DAYS, RECENT } from "./config";

export interface Speaker { id: string; role: Role }
const since = z.number().int().nonnegative();
export const chatInput = z.union([
  z.object({ since, say: z.object({ id: z.uuid(), body: z.string().max(1000) }) }),
  z.object({ since, hide: z.number().int().positive() }),
  z.object({ since }).strict(),
]);
/** 채팅만 따로 물을 때의 간격(ms) */
const ASK_MS = 4000;

/** since 뒤에 나온 글. 새 글이 없으면 DB에 묻지 않고 null을 준다. */
export async function readChat(db: Db, user: Speaker, since: number, news: { latest: number; gone: number[] }): Promise<ChatNews | null> {
  if (news.latest <= since && !news.gone.length && since) return null;
  const messages = news.latest <= since ? [] : await queryRows<ChatMessage>(db, sql`
    select m.id::float8 as id, u.nickname, m.body, (extract(epoch from m.created_at) * 1000)::float8 as at, m.user_id = ${user.id} as mine, m.created_at > now() - interval '20 seconds' as fresh
    from chat_messages m join users u on u.id = m.user_id
    where m.id > ${since} and m.hidden_at is null and m.created_at > now() - ${RECENT.ms} * interval '1 millisecond'
    order by m.id desc limit ${RECENT.count}`);
  return { messages: messages.reverse(), gone: news.gone, last: Math.max(since, news.latest), staff: hasRole(user, "moderator") };
}

/** 글을 올린다. 같은 id로 다시 보내면 한 번만 남는다. */
export async function sayChat(db: Db, userId: string, id: string, raw: string) {
  const body = cleanChat(raw);
  if (!body || body.length > CHAT_MAX) throw new RunError("illegal_input");
  await db.transaction(async (tx) => {
    // 번호 차례대로 남아야, 늦게 저장된 앞 번호를 다른 화면이 건너뛰지 않는다.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext('chat'))`);
    const [same] = await tx.select({ userId: chatMessages.userId }).from(chatMessages).where(eq(chatMessages.requestId, id));
    if (same?.userId === userId) return;
    if (same) throw new RunError("illegal_input");
    const recent = await tx.select({ id: chatMessages.id }).from(chatMessages).where(and(eq(chatMessages.userId, userId), gte(chatMessages.createdAt, sql`now() - ${BURST.ms} * interval '1 millisecond'`))).limit(BURST.count);
    if (recent.length >= BURST.count) throw new RunError("too_many");
    await tx.insert(chatMessages).values({ requestId: id, userId, body });
  });
}

/** 운영자가 글을 가린다. 무엇을 가렸는지는 운영 기록에 남는다. */
export async function hideChat(db: Db, actor: Speaker, id: number) {
  if (!hasRole(actor, "moderator")) throw new RunError("illegal_input");
  await db.transaction(async (tx) => {
    const [gone] = await tx.update(chatMessages).set({ hiddenAt: sql`now()` }).where(and(eq(chatMessages.id, id), isNull(chatMessages.hiddenAt))).returning({ body: chatMessages.body, userId: chatMessages.userId });
    if (!gone) return;
    await tx.insert(auditLogs).values({ actorId: actor.id, action: "chat.hide", targetType: "user", targetId: gone.userId, detail: { reason: gone.body } });
  });
}

/** 채팅만 쓰는 화면의 요청. 하루에 쓸 수 있는 요청은 함께 걷기와 나눠 쓴다. */
export async function syncChat(db: Db, user: Speaker, input: z.output<typeof chatInput>): Promise<{ wait: number | null; chat: ChatNews | null }> {
  if ("say" in input) await sayChat(db, user.id, input.say.id, input.say.body);
  if ("hide" in input) await hideChat(db, user, input.hide);
  const usage = await countRequest(db), saving = savingOf(usage.requests, usage.limit);
  return { wait: saving === null ? null : Math.max(ASK_MS, saving), chat: await readChat(db, user, input.since, usage) };
}

export const sweepChat = (db: Db, now: Date) => db.delete(chatMessages).where(lt(chatMessages.createdAt, new Date(now.getTime() - KEEP_DAYS * 86_400_000)));
