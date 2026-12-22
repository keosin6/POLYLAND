import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Db } from "@/db";
import { accounts, auditLogs, avatarEquips, items, sessions, userItems, users } from "@/db/schema";
import { STARTER_ITEMS } from "@/modules/avatar/catalog";
import type { Membership } from "@/modules/auth/discord";
import { restoreUser, suspendUser, withdrawUser } from "@/modules/auth/lifecycle";
import { ensureMembership } from "@/modules/auth/membership";
import { completeWelcome, getEquippedItems } from "@/modules/profile/profile";
import { createTestDb, createUser } from "./helpers";

const HOUR = 3_600_000;
const NOW = new Date("2027-01-10T00:00:00Z");
const ago = (hours: number) => new Date(NOW.getTime() - hours * HOUR);

let db: Db;
let close: () => Promise<void>;
beforeAll(async () => {
  ({ db, close } = await createTestDb());
  await db.insert(items).values(STARTER_ITEMS.map(({ id, slot, name }) => ({ id, slot, name })));
});
afterAll(() => close());

async function member(verifiedAt: Date | null) {
  const { id } = await createUser(db);
  await db.insert(sessions).values({ userId: id, token: id, expiresAt: new Date("2030-01-01") });
  await db.update(users).set({ membershipVerifiedAt: verifiedAt }).where(eq(users.id, id));
  return { id, membershipVerifiedAt: verifiedAt };
}
const sessionCount = async (id: string) => (await db.select().from(sessions).where(eq(sessions.userId, id))).length;
const answer = (result: Membership) => vi.fn(async () => result);
const audit = { actorId: null, reason: "테스트" };

describe("조직원 재확인", () => {
  it("24시간 안에는 디스코드에 묻지 않는다", async () => {
    const check = answer("not_member");
    expect(await ensureMembership(db, await member(ago(23)), check, NOW)).toBe(true);
    expect(check).not.toHaveBeenCalled();
  });

  it("여전히 조직원이면 확인 시각을 새로 적는다", async () => {
    const user = await member(ago(25));
    expect(await ensureMembership(db, user, answer("member"), NOW)).toBe(true);
    const [row] = await db.select().from(users).where(eq(users.id, user.id));
    expect(row!.membershipVerifiedAt).toEqual(NOW);
  });

  it.each(["not_member", "missing_role", "unauthorized"] as const)("%s이면 모든 기기에서 로그아웃시킨다", async (result) => {
    const user = await member(ago(25));
    expect(await ensureMembership(db, user, answer(result), NOW)).toBe(false);
    expect(await sessionCount(user.id)).toBe(0);
  });

  it("디스코드 장애 때는 72시간까지만 봐주고 세션은 지우지 않는다", async () => {
    const recent = await member(ago(30)), old = await member(ago(73)), never = await member(null);
    expect(await ensureMembership(db, recent, answer("unavailable"), NOW)).toBe(true);
    expect(await ensureMembership(db, old, answer("unavailable"), NOW)).toBe(false);
    expect(await ensureMembership(db, never, answer("unavailable"), NOW)).toBe(false);
    expect(await sessionCount(old.id)).toBe(1);
  });

  it("여러 요청이 겹쳐도 한 번만 묻는다", async () => {
    const user = await member(ago(25));
    const check = answer("unavailable");
    await Promise.all(Array.from({ length: 5 }, () => ensureMembership(db, user, check, NOW)));
    expect(check).toHaveBeenCalledTimes(1);
  });
});

describe("첫 입장", () => {
  const choice = { hair: "hair.bob-ink", outfit: "outfit.town", hat: false };

  it("닉네임을 정하고 고른 것만 받아 입는다", async () => {
    const { id } = await createUser(db);
    expect(await completeWelcome(db, id, { nickname: " 순찰왕 ", ...choice })).toEqual({ ok: true });
    const [row] = await db.select().from(users).where(eq(users.id, id));
    expect(row).toMatchObject({ nickname: "순찰왕", status: "active" });
    const owned = (await db.select().from(userItems).where(eq(userItems.userId, id))).map((i) => i.itemId).sort();
    expect(owned).toEqual(["face.calm", "hair.bob-ink", "hat.patrol", "outfit.town", "shoes.boots"]);
    expect((await getEquippedItems(db, id)).sort()).toEqual(["face.calm", "hair.bob-ink", "outfit.town", "shoes.boots"]);
  });

  it("두 번 보내도 닉네임과 아이템이 바뀌지 않는다", async () => {
    const { id } = await createUser(db);
    await completeWelcome(db, id, { nickname: "처음이름", ...choice });
    await completeWelcome(db, id, { nickname: "바꿀이름", ...choice, outfit: "outfit.patrol" });
    const [row] = await db.select().from(users).where(eq(users.id, id));
    expect(row!.nickname).toBe("처음이름");
    expect(await db.select().from(userItems).where(eq(userItems.itemId, "outfit.patrol"))).toHaveLength(0);
  });

  it("대소문자만 다른 닉네임도 겹친 것으로 보고 아무것도 남기지 않는다", async () => {
    const a = await createUser(db), b = await createUser(db);
    await completeWelcome(db, a.id, { nickname: "Night", ...choice });
    expect(await completeWelcome(db, b.id, { nickname: "nIGHT", ...choice })).toMatchObject({ ok: false, message: expect.stringContaining("이미") });
    expect(await db.select().from(avatarEquips).where(eq(avatarEquips.userId, b.id))).toHaveLength(0);
  });

  it("목록에 없는 아이템을 요청하면 거부한다", async () => {
    const { id } = await createUser(db);
    expect((await completeWelcome(db, id, { nickname: "욕심쟁이", ...choice, hair: "glasses.round" })).ok).toBe(false);
  });
});

describe("정지와 탈퇴", () => {
  it("정지하면 로그아웃되고, 복구하면 원래 상태로 돌아간다", async () => {
    const { id } = await member(NOW);
    await suspendUser(db, id, audit);
    expect(await sessionCount(id)).toBe(0);
    await restoreUser(db, id, audit);
    const [row] = await db.select().from(users).where(eq(users.id, id));
    expect(row!.status).toBe("pending");
    expect(await db.select().from(auditLogs).where(eq(auditLogs.targetId, id))).toHaveLength(2);
    await expect(restoreUser(db, id, audit)).rejects.toThrow();
  });

  it("탈퇴하면 개인정보와 로그인 정보가 사라지고 행은 남는다", async () => {
    const { id } = await member(NOW);
    await db.insert(accounts).values({ userId: id, providerId: "discord", accountId: id });
    await withdrawUser(db, id, audit);
    const [row] = await db.select().from(users).where(eq(users.id, id));
    expect(row).toMatchObject({ status: "deleted", name: "탈퇴한 회원", nickname: null, email: `${id}@deleted.invalid` });
    expect(await db.select().from(accounts).where(eq(accounts.userId, id))).toHaveLength(0);
    expect(await sessionCount(id)).toBe(0);
  });
});
