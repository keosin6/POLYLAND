import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Db } from "@/db";
import { attendance, auditLogs, suggestions, users } from "@/db/schema";
import { AdminError, replySuggestion } from "@/modules/admin/admin";
import { checkIn } from "@/modules/attendance/attendance";
import { withdrawUser } from "@/modules/auth/lifecycle";
import type { Role } from "@/modules/auth/roles";
import { getFirstSteps, setGuided } from "@/modules/guide/guide";
import { DAILY_LIMIT, getMySuggestions, getSuggestionNews, getSuggestions, markRepliesRead, sendSuggestion, SuggestionError } from "@/modules/suggestions/suggestions";
import { createTestDb, createUser } from "./helpers";

let db: Db, close: () => Promise<void>, serial = 0;
beforeAll(async () => { ({ db, close } = await createTestDb()); });
afterAll(() => close());

async function person(role: Role = "member") {
  const { id } = await createUser(db);
  await db.update(users).set({ nickname: `대원${++serial}`, status: "active", role }).where(eq(users.id, id));
  return { id, role };
}
const idea = { kind: "idea", body: "상점에 정렬이 있으면 좋겠어요" };

describe("건의함", () => {
  it("내용을 확인하고, 같은 요청은 한 번만 남기며, 하루 한도를 넘기지 않는다", async () => {
    const member = await person(), other = await person(), id = randomUUID(), now = new Date("2027-01-04T03:00:00Z");
    for (const bad of [{ body: " 짧아 " }, { body: "가".repeat(1001) }, { body: null }, { kind: "spam" }, { kind: "toString" }, { kind: null }]) await expect(sendSuggestion(db, member.id, id, { ...idea, ...bad }, now)).rejects.toBeInstanceOf(SuggestionError);
    await sendSuggestion(db, member.id, id, { kind: "bug", body: "첫 줄이에요\r\n\r\n\r\n둘째  줄" }, now);
    await sendSuggestion(db, member.id, id, idea, now);
    await expect(sendSuggestion(db, other.id, id, idea, now)).rejects.toBeInstanceOf(SuggestionError);
    expect(await getMySuggestions(db, member.id)).toMatchObject([{ kind: "bug", body: "첫 줄이에요\n\n둘째 줄", reply: null }]);
    expect(await getMySuggestions(db, other.id)).toEqual([]);

    const sent = await Promise.allSettled(Array.from({ length: DAILY_LIMIT + 2 }, () => sendSuggestion(db, member.id, randomUUID(), idea, now)));
    expect(sent.filter((s) => s.status === "fulfilled")).toHaveLength(DAILY_LIMIT - 1);
    await sendSuggestion(db, other.id, randomUUID(), idea, now);
    await sendSuggestion(db, member.id, randomUUID(), idea, new Date(now.getTime() + 86_400_000));
  });

  it("운영자만 답장하고, 읽은 답장은 사라지며, 답장을 고치면 다시 알린다", async () => {
    const member = await person(), mod = await person("moderator"), id = randomUUID(), now = new Date();
    await sendSuggestion(db, member.id, id, idea, now);
    const waiting = (await getSuggestionNews(db, mod.id, true)).waiting;
    expect(waiting).toBeGreaterThan(0);
    expect(await getSuggestionNews(db, member.id, false)).toEqual({ replies: 0, waiting: 0 });

    await expect(replySuggestion(db, member, id, "고마워요")).rejects.toThrow("운영자만");
    for (const bad of ["", "네", "가".repeat(501), null]) await expect(replySuggestion(db, mod, id, bad)).rejects.toBeInstanceOf(AdminError);
    await expect(replySuggestion(db, mod, randomUUID(), "고마워요")).rejects.toThrow("찾을 수 없어요");
    await replySuggestion(db, mod, id, "고마워요. 살펴볼게요.", now);
    expect((await getSuggestionNews(db, mod.id, true)).waiting).toBe(waiting - 1);
    expect((await getSuggestions(db)).done[0]).toMatchObject({ id, userId: member.id, reply: "고마워요. 살펴볼게요." });

    // 답장이 오기 전에 연 화면이 늦게 알려도 읽은 것으로 치지 않는다.
    await markRepliesRead(db, member.id, now.getTime() - 1000);
    expect((await getSuggestionNews(db, member.id, false)).replies).toBe(1);
    await markRepliesRead(db, mod.id, now.getTime());
    expect((await getSuggestionNews(db, member.id, false)).replies).toBe(1);
    await markRepliesRead(db, member.id, now.getTime());
    expect((await getSuggestionNews(db, member.id, false)).replies).toBe(0);

    await replySuggestion(db, mod, id, "고쳤어요!");
    expect((await getSuggestionNews(db, member.id, false)).replies).toBe(1);
    expect((await db.select().from(auditLogs).where(eq(auditLogs.targetId, id))).map((r) => r.action)).toEqual(["suggestion.reply", "suggestion.reply"]);
  });

  it("탈퇴하면 보낸 건의도 지운다", async () => {
    const member = await person();
    await sendSuggestion(db, member.id, randomUUID(), idea);
    await withdrawUser(db, member.id, { actorId: null, reason: "본인 요청" });
    expect(await db.select().from(suggestions).where(eq(suggestions.userId, member.id))).toEqual([]);
  });
});

describe("처음 안내", () => {
  it("해 본 것을 남은 기록으로 알고, 닫은 안내는 다시 볼 수 있다", async () => {
    const { id } = await person();
    expect(await getFirstSteps(db, id)).toEqual({ attended: false, played: false, met: false, got: false });
    await checkIn(db, id);
    expect(await db.select().from(attendance).where(eq(attendance.userId, id))).toHaveLength(1);
    expect(await getFirstSteps(db, id)).toEqual({ attended: true, played: false, met: false, got: false });
    const guided = async () => (await db.select({ at: users.guidedAt }).from(users).where(eq(users.id, id)))[0]!.at;
    expect(await guided()).toBeNull();
    await setGuided(db, id);
    expect(await guided()).toBeInstanceOf(Date);
    await setGuided(db, id, true);
    expect(await guided()).toBeNull();
  });
});
