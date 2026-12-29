import { randomUUID } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import type { Db } from "@/db";
import { auditLogs, chatMessages, plazaPresence, plazaUsage, users } from "@/db/schema";
import { withdrawUser } from "@/modules/auth/lifecycle";
import type { Role } from "@/modules/auth/roles";
import { chatInput, hideChat, sayChat, syncChat } from "@/modules/chat/chat";
import { BURST, CHAT_MAX, cleanChat } from "@/modules/chat/config";
import { runDaily } from "@/modules/ops/daily";
import { syncPlaza } from "@/modules/plaza/plaza";
import { MONTHLY_REQUESTS } from "@/modules/plaza/usage";
import { createTestDb, createUser } from "./helpers";

let db: Db, close: () => Promise<void>, serial = 0;
beforeAll(async () => { ({ db, close } = await createTestDb()); });
afterAll(() => close());
beforeEach(async () => { await db.delete(chatMessages); await db.delete(plazaUsage); await db.delete(plazaPresence); });

async function person(role: Role = "member") {
  const { id } = await createUser(db), nickname = `대원${++serial}`;
  await db.update(users).set({ nickname, status: "active", role }).where(eq(users.id, id));
  return { id, nickname, role };
}
const say = (body: string, id = randomUUID()) => ({ since: 0, say: { id, body } });
const bodies = (reply: { chat?: { messages: { body: string }[] } | null }) => reply.chat?.messages.map((m) => m.body);

it("보낸 글을 모두가 차례대로 보고, 그 뒤의 글만 다시 받는다", async () => {
  const [a, b] = [await person(), await person()];
  const mine = await syncChat(db, a, say("  안녕\n하세요 "));
  expect(mine.chat!.messages).toMatchObject([{ nickname: a.nickname, body: "안녕 하세요", mine: true, fresh: true }]);
  await syncChat(db, b, say("<b>반가워요</b>"));
  const seen = await syncChat(db, b, { since: 0 });
  expect(seen.chat!.messages).toMatchObject([{ body: "안녕 하세요", mine: false }, { body: "<b>반가워요</b>", mine: true }]);
  expect(seen).toMatchObject({ wait: 4000, chat: { staff: false } });
  expect((await syncChat(db, a, { since: seen.chat!.last })).chat).toBeNull();
  expect(bodies(await syncChat(db, a, { since: mine.chat!.last }))).toEqual(["<b>반가워요</b>"]);
});

it("위치를 묻는 요청에 새 글이 얹혀 오고, 채팅을 모르는 예전 화면에는 주지 않는다", async () => {
  const [a, b] = [await person(), await person()], at = { room: "plaza" as const, trail: [[1000, 1, 3] as [number, number, number]], enter: true, idle: 0 };
  await sayChat(db, a.id, randomUUID(), "순찰 나가요");
  const reply = await syncPlaza(db, b, { ...at, since: 0 });
  expect(bodies(reply)).toEqual(["순찰 나가요"]);
  expect(await syncPlaza(db, b, { ...at, since: reply.chat!.last })).not.toHaveProperty("chat");
  expect(await syncPlaza(db, b, at)).not.toHaveProperty("chat");
});

it("같은 요청은 한 번만 남고, 남의 번호로는 올릴 수 없다", async () => {
  const [a, b] = [await person(), await person()], id = randomUUID();
  await Promise.all([sayChat(db, a.id, id, "한 번만"), sayChat(db, a.id, id, "한 번만")]);
  expect(await db.$count(chatMessages)).toBe(1);
  await expect(sayChat(db, b.id, id, "가로채기")).rejects.toMatchObject({ code: "illegal_input" });
});

it("빈 글과 긴 글은 받지 않고, 짧은 사이에 여러 번 보내면 막는다", async () => {
  const [a, b] = [await person(), await person()];
  for (const bad of ["", " \n ", "\u200b\u202e", "가".repeat(CHAT_MAX + 1)]) await expect(sayChat(db, a.id, randomUUID(), bad)).rejects.toMatchObject({ code: "illegal_input" });
  const tries = await Promise.allSettled(Array.from({ length: BURST.count + 3 }, (_, i) => sayChat(db, a.id, randomUUID(), `도배 ${i}`)));
  expect(tries.filter((t) => t.status === "fulfilled")).toHaveLength(BURST.count);
  await sayChat(db, b.id, randomUUID(), "다른 사람은 괜찮아요");
  await db.update(chatMessages).set({ createdAt: sql`now() - interval '11 seconds'` });
  await sayChat(db, a.id, randomUUID(), "가".repeat(CHAT_MAX));
});

it("운영자만 글을 가릴 수 있고, 이미 받은 화면에도 알리며, 운영 기록에 남는다", async () => {
  const [a, staff] = [await person(), await person("moderator")];
  const { chat } = await syncChat(db, a, say("가릴 글")), id = chat!.messages[0]!.id;
  await expect(hideChat(db, a, id)).rejects.toMatchObject({ code: "illegal_input" });
  expect((await syncChat(db, staff, { since: 0, hide: id })).chat).toMatchObject({ messages: [], gone: [id], staff: true });
  await hideChat(db, staff, id);
  expect((await syncChat(db, a, { since: id })).chat).toMatchObject({ messages: [], gone: [id] });
  expect(await db.select().from(auditLogs).where(eq(auditLogs.action, "chat.hide"))).toMatchObject([{ actorId: staff.id, targetId: a.id, detail: { reason: "가릴 글" } }]);
});

it("하루 몫을 다 써도 보낼 수 있고, 저절로 받는 것만 멈춘다", async () => {
  const a = await person();
  await syncChat(db, a, { since: 0 });
  await db.update(plazaUsage).set({ requests: MONTHLY_REQUESTS });
  const reply = await syncChat(db, a, say("그래도 보내요"));
  expect(reply.wait).toBeNull();
  expect(bodies(reply)).toEqual(["그래도 보내요"]);
});

it("하루가 지난 글은 보여 주지 않고, 이레가 지나거나 탈퇴하면 지운다", async () => {
  const [a, b] = [await person(), await person()];
  for (const [who, body, days] of [[a, "오래된 글", 8], [a, "그제 글", 2], [b, "오늘 글", 0]] as const) {
    const id = randomUUID();
    await sayChat(db, who.id, id, body);
    await db.update(chatMessages).set({ createdAt: new Date(Date.now() - days * 86_400_000) }).where(eq(chatMessages.requestId, id));
  }
  expect(bodies(await syncChat(db, a, { since: 0 }))).toEqual(["오늘 글"]);
  await runDaily(db);
  expect((await db.select().from(chatMessages)).map((m) => m.body).sort()).toEqual(["그제 글", "오늘 글"]);
  await withdrawUser(db, a.id, { actorId: null, reason: "본인 요청" });
  expect((await db.select().from(chatMessages)).map((m) => m.body)).toEqual(["오늘 글"]);
});

it("보이지 않는 글자와 겹겹이 쌓은 부호를 빼고, 한글과 이모지는 그대로 둔다", () => {
  expect(cleanChat("가\u202e나\u0000다")).toBe("가나다");
  expect(cleanChat(`a${"\u0301".repeat(30)}`).length).toBeLessThan(5);
  expect(cleanChat("한글 👨‍👩‍👧 좋아요 ❤️")).toBe("한글 👨‍👩‍👧 좋아요 ❤️");
  for (const bad of [{ since: -1 }, { since: 0, say: { id: "x", body: "a" } }, { since: 0, hide: 0 }, {}]) expect(chatInput.safeParse(bad).success).toBe(false);
});
