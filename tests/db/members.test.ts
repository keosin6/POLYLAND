import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Db } from "@/db";
import { STARTER_HAIR } from "@/modules/avatar/catalog";
import { accounts, auditLogs, avatarEquips, items, pointAccounts, sessions, userItems, users } from "@/db/schema";
import { ITEMS } from "@/modules/avatar/catalog";
import type { Membership } from "@/modules/auth/discord";
import { restoreUser, suspendUser, withdrawUser } from "@/modules/auth/lifecycle";
import { ensureMembership } from "@/modules/auth/membership";
import { completeWelcome, getEquippedItems, pickNickname, syncNickname } from "@/modules/profile/profile";
import { applyPoints } from "@/modules/points/ledger";
import { createTestDb, createUser } from "./helpers";

const HOUR = 3_600_000;
const NOW = new Date("2027-01-10T00:00:00Z");
const ago = (hours: number) => new Date(NOW.getTime() - hours * HOUR);

let db: Db;
let close: () => Promise<void>;
beforeAll(async () => {
  ({ db, close } = await createTestDb());
  await db.insert(items).values(ITEMS.map(({ id, slot, name }) => ({ id, slot, name })));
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
  it("한 시간 안에는 디스코드에 묻지 않는다", async () => {
    const check = answer("not_member");
    expect(await ensureMembership(db, await member(ago(0.9)), check, NOW)).toBe(true);
    expect(check).not.toHaveBeenCalled();
  });

  it("여전히 조직원이면 확인 시각을 새로 적는다", async () => {
    const user = await member(ago(2));
    expect(await ensureMembership(db, user, answer("member"), NOW)).toBe(true);
    const [row] = await db.select().from(users).where(eq(users.id, user.id));
    expect(row!.membershipVerifiedAt).toEqual(NOW);
  });

  it.each(["not_member", "missing_role"] as const)("%s이면 모든 기기에서 로그아웃시킨다", async (result) => {
    const user = await member(ago(2));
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
    const user = await member(ago(2));
    const check = answer("unavailable");
    await Promise.all(Array.from({ length: 5 }, () => ensureMembership(db, user, check, NOW)));
    expect(check).toHaveBeenCalledTimes(1);
  });
});

describe("첫 입장", () => {
  const choice = { hair: "hair.bob-ink", outfit: "outfit.town", hat: false };

  const named = async (name: string) => {
    const { id } = await createUser(db);
    await db.update(users).set({ name }).where(eq(users.id, id));
    return id;
  };
  const nicknameOf = async (id: string) => (await db.select().from(users).where(eq(users.id, id)))[0]!.nickname;
  const enter = async (name: string) => {
    const id = await named(name);
    expect(await completeWelcome(db, id, choice)).toEqual({ ok: true });
    return id;
  };

  it("디스코드 이름이 닉네임이 되고, 기본 머리와 고른 옷을 받아 고른 것만 입는다", async () => {
    const id = await named("🚓 순찰왕 ");
    expect(await pickNickname(db, id, "🚓 순찰왕 ")).toBe("순찰왕");
    expect(await completeWelcome(db, id, { nickname: "브라우저가보낸이름", ...choice })).toEqual({ ok: true });
    const [row] = await db.select().from(users).where(eq(users.id, id));
    expect(row).toMatchObject({ nickname: "순찰왕", status: "active" });
    const owned = (await db.select().from(userItems).where(eq(userItems.userId, id))).map((i) => i.itemId).sort();
    expect(owned).toEqual(["face.calm", "hat.patrol", "outfit.town", "shoes.boots", ...STARTER_HAIR.map((i) => i.id)].sort());
    expect((await getEquippedItems(db, id)).sort()).toEqual(["face.calm", "hair.bob-ink", "outfit.town", "shoes.boots"]);
  });

  it("두 번 보내도 닉네임과 아이템이 바뀌지 않는다", async () => {
    const id = await enter("처음이름");
    await completeWelcome(db, id, { ...choice, outfit: "outfit.patrol" });
    const [row] = await db.select().from(users).where(eq(users.id, id));
    expect(row!.nickname).toBe("처음이름");
    expect(await db.select().from(userItems).where(eq(userItems.itemId, "outfit.patrol"))).toHaveLength(0);
  });

  it("대소문자만 다른 이름도 겹친 것으로 보고 숫자를 붙인다", async () => {
    await enter("Night");
    const b = await enter("nIGHT");
    expect(await nicknameOf(b)).toBe("nIGHT2");
    expect(await db.select().from(avatarEquips).where(eq(avatarEquips.userId, b))).toHaveLength(4);
  });

  it("쓸 수 없는 이름은 조직원 번호를 받는다", async () => {
    expect([await nicknameOf(await enter("🌙🌙")), await nicknameOf(await enter("운영자"))]).toEqual(["조직원1", "조직원2"]);
  });

  it("같은 이름이 50명을 넘어도 빈 번호를 찾는다", async () => {
    for (let i = 0; i < 53; i++) await db.update(users).set({ nickname: i ? `많은이름${i + 1}` : "많은이름" }).where(eq(users.id, await named("많은이름")));
    expect(await nicknameOf(await enter("많은이름"))).toBe("많은이름54");
  });

  it("이름을 바꾸고 다시 로그인하면 닉네임만 바뀐다", async () => {
    const id = await enter("바꾸기전");
    await db.update(users).set({ role: "moderator" }).where(eq(users.id, id));
    await applyPoints(db, { userId: id, amount: 70, reason: "admin_adjust", idempotencyKey: `sync:${id}` });
    const owned = () => db.select().from(userItems).where(eq(userItems.userId, id));
    const before = await owned();
    await syncNickname(db, id, "바꾼 뒤");
    const [row] = await db.select().from(users).where(eq(users.id, id));
    expect(row).toMatchObject({ nickname: "바꾼뒤", name: "바꾼 뒤", role: "moderator", status: "active" });
    expect((await db.select().from(pointAccounts).where(eq(pointAccounts.userId, id)))[0]!.balance).toBe(70);
    expect(await owned()).toEqual(before);
  });

  it("다듬은 이름이 그대로면 번호가 붙은 닉네임도 바뀌지 않는다", async () => {
    const first = await enter("그대로"), second = await enter("그대로"), third = await enter("그대로");
    await syncNickname(db, first, "비켜줌");
    for (const name of ["그대로", "그대로!!", "그대로"]) await syncNickname(db, third, name);
    expect([await nicknameOf(second), await nicknameOf(third)]).toEqual(["그대로2", "그대로3"]);
  });

  it("끝 숫자만 뗀 이름으로 바꿔도 반영하고, 직접 정했던 예전 닉네임은 디스코드 이름으로 바꾼다", async () => {
    const numbered = await enter("야간7");
    await syncNickname(db, numbered, "야간");
    expect(await nicknameOf(numbered)).toBe("야간");
    const old = await enter("디코이름");
    await db.update(users).set({ nickname: "직접정한이름" }).where(eq(users.id, old));
    await syncNickname(db, old, "디코이름");
    expect(await nicknameOf(old)).toBe("디코이름");
  });

  it("첫 입장을 마치지 않은 회원은 다시 로그인해도 닉네임이 생기지 않는다", async () => {
    const id = await named("아직");
    await syncNickname(db, id, "아직이름");
    expect(await nicknameOf(id)).toBeNull();
  });

  it("목록에 없는 아이템을 요청하면 거부한다", async () => {
    const { id } = await createUser(db);
    expect((await completeWelcome(db, id, { ...choice, hair: "glasses.round" })).ok).toBe(false);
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
