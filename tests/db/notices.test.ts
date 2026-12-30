import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Db } from "@/db";
import { auditLogs, pointAccounts, pointTransactions, users } from "@/db/schema";
import { AdminError, GRANT_MAX, grantPoints, postNotice, removeNotice } from "@/modules/admin/admin";
import type { Role } from "@/modules/auth/roles";
import { getNews, getNotices, getReceived, markSeen } from "@/modules/notices/notices";
import { auditPoints } from "@/modules/points/audit";
import { getPointHistory } from "@/modules/points/history";
import { getBalance } from "@/modules/points/ledger";
import { createTestDb, createUser } from "./helpers";

let db: Db, close: () => Promise<void>, serial = 0;
beforeAll(async () => { ({ db, close } = await createTestDb()); });
afterAll(() => close());

async function person(role: Role = "member", status: "active" | "suspended" = "active") {
  const { id } = await createUser(db);
  await db.update(users).set({ nickname: `대원${++serial}`, status, role }).where(eq(users.id, id));
  return { id, role };
}
const DAY = 86_400_000;

describe("공지", () => {
  it("운영자만 올리고 내리며, 기간이 지나면 지난 공지로 옮겨 간다", async () => {
    const mod = await person("moderator"), member = await person(), id = randomUUID(), now = new Date();
    const input = { title: " 점검  안내 ", body: "첫 줄\r\n\r\n\r\n\r\n둘째  줄", days: "3" };
    await expect(postNotice(db, member, id, input, now)).rejects.toBeInstanceOf(AdminError);
    for (const bad of [{ title: "" }, { title: "가".repeat(41) }, { body: " \n " }, { body: "가".repeat(1001) }, { days: "2" }]) await expect(postNotice(db, mod, id, { ...input, ...bad }, now)).rejects.toBeInstanceOf(AdminError);
    await postNotice(db, mod, id, input, now);
    await expect(postNotice(db, mod, id, input, now)).rejects.toThrow("이미 올린");
    expect((await getNotices(db, now)).live).toMatchObject([{ title: "점검 안내", body: "첫 줄\n\n둘째 줄" }]);

    expect((await getNews(db, member.id, now)).notice).toEqual({ title: "점검 안내", unread: true });
    // 앞날까지 봤다고 할 수 없고, 옛 화면이 늦게 도착해도 되돌아가지 않는다.
    await markSeen(db, member.id, now.getTime() + 9 * DAY, new Date(now.getTime() + 1000));
    await markSeen(db, member.id, now.getTime() - DAY);
    expect((await getNews(db, member.id, now)).notice).toEqual({ title: "점검 안내", unread: false });
    const next = new Date(now.getTime() + 60_000);
    await postNotice(db, mod, randomUUID(), { ...input, title: "새 상자" }, next);
    expect((await getNews(db, member.id, next)).notice).toEqual({ title: "새 상자", unread: true });

    const later = new Date(now.getTime() + 4 * DAY), { live, old } = await getNotices(db, later);
    expect([live.length, old.map((n) => n.title)]).toEqual([0, ["새 상자", "점검 안내"]]);
    expect((await getNews(db, member.id, later)).notice).toBeNull();
    await expect(removeNotice(db, member, id, "잘못 올림")).rejects.toBeInstanceOf(AdminError);
    await removeNotice(db, mod, id, "잘못 올림");
    await expect(removeNotice(db, mod, id, "잘못 올림")).rejects.toThrow("이미 내린");
    expect((await getNotices(db, later)).old.map((n) => n.title)).toEqual(["새 상자"]);
    expect((await db.select().from(auditLogs).where(eq(auditLogs.targetId, id))).map((r) => r.action)).toEqual(["notice.post", "notice.remove"]);
  });
});

describe("포인트 보내기", () => {
  it("관리자만, 한도 안에서, 자기보다 낮은 활동 중인 회원에게 한 번만 보낸다", async () => {
    const admin = await person("admin"), mod = await person("moderator"), member = await person(), gone = await person("member", "suspended"), id = randomUUID();
    await expect(grantPoints(db, mod, id, member.id, "100", "보상")).rejects.toThrow("관리자만");
    for (const to of [admin.id, gone.id, randomUUID()]) await expect(grantPoints(db, admin, id, to, "100", "보상")).rejects.toBeInstanceOf(AdminError);
    for (const amount of ["0", "-5", "1.5", "", "1e3", null, String(GRANT_MAX.one + 1)]) await expect(grantPoints(db, admin, id, member.id, amount, "보상")).rejects.toBeInstanceOf(AdminError);
    await expect(grantPoints(db, admin, id, member.id, "100", " ")).rejects.toThrow("함께 보낼 말을");
    expect(await getBalance(db, member.id)).toBe(0);

    expect(await grantPoints(db, admin, id, member.id, "300", "오류 보상")).toEqual({ amount: 300, people: 1 });
    await expect(grantPoints(db, admin, id, member.id, "300", "오류 보상")).rejects.toThrow("이미 보낸");
    expect(await getBalance(db, member.id)).toBe(300);
    expect((await getPointHistory(db, member.id, 5))[0]).toMatchObject({ amount: 300, grantMessage: "오류 보상" });
    expect(await getReceived(db, member.id)).toMatchObject([{ amount: 300, message: "오류 보상" }]);
    expect((await getNews(db, member.id)).received).toBe(300);
    await markSeen(db, member.id, Date.now() + 1000, new Date(Date.now() + 1000));
    expect((await getNews(db, member.id)).received).toBe(0);
  });

  it("모두에게 보내면 활동 중인 회원만 받고, 하나라도 실패하면 아무도 받지 않으며, 원장 검사와 맞는다", async () => {
    const admin = await person("admin"), member = await person(), gone = await person("member", "suspended"), id = randomUUID();
    await expect(grantPoints(db, admin, id, null, String(GRANT_MAX.everyone + 1), "개장 선물")).rejects.toBeInstanceOf(AdminError);
    const active = (await db.select().from(users).where(eq(users.status, "active"))).length, before = await getBalance(db, member.id);

    // 한 사람의 키를 다른 거래가 먼저 쓰게 해서 도중에 실패시킨다.
    const broken = randomUUID();
    await db.insert(pointAccounts).values({ userId: member.id }).onConflictDoNothing();
    await db.transaction(async (tx) => {
      await tx.insert(pointTransactions).values({ userId: member.id, amount: 1, balanceAfter: 1, reason: "admin_adjust", idempotencyKey: `grant:${broken}:${member.id}` });
      await expect(grantPoints(tx, admin, broken, null, "50", "개장 선물")).rejects.toThrow("멱등 키");
      expect(await getBalance(tx, admin.id)).toBe(0);
      tx.rollback();
    }).catch(() => {});

    expect(await grantPoints(db, admin, id, null, "50", "개장 선물")).toEqual({ amount: 50, people: active });
    expect([await getBalance(db, member.id), await getBalance(db, admin.id), await getBalance(db, gone.id)]).toEqual([before + 50, 50, 0]);
    expect((await auditPoints(db)).problems).toEqual([]);

    // 모두 합쳐 나누기: 나머지는 버리고, 사람 수보다 적으면 보내지 않는다.
    const now = await getBalance(db, member.id), total = active * 1000 + 1;
    expect(await grantPoints(db, admin, randomUUID(), null, String(total), "함께 나눠요", true)).toEqual({ amount: 1000, people: active });
    expect(await getBalance(db, member.id)).toBe(now + 1000);
    await expect(grantPoints(db, admin, randomUUID(), null, String(active - 1), "함께 나눠요", true)).rejects.toThrow("모자라요");
    expect(await grantPoints(db, admin, randomUUID(), null, "500000", "모두 고생하셨어요")).toEqual({ amount: 500_000, people: active });
    expect(await getBalance(db, member.id)).toBe(now + 501_000);
    expect((await auditPoints(db)).problems).toEqual([]);
  });
});
