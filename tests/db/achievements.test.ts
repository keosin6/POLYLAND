import { and, eq } from "drizzle-orm";
import { afterAll, beforeAll, expect, it } from "vitest";
import type { Db } from "@/db";
import { achievements, avatarEquips, games, items, missions, userAchievements, userItems, users } from "@/db/schema";
import { GAME_CATALOG } from "@/games/catalog";
import { getAchievementRanking, getAchievements } from "@/modules/achievements/achievements";
import { ACHIEVEMENTS } from "@/modules/achievements/catalog";
import { ITEMS } from "@/modules/avatar/catalog";
import { getOwnedItems, saveLook } from "@/modules/avatar/wardrobe";
import { completion, getDex } from "@/modules/collection/collection";
import { MISSIONS } from "@/modules/missions/catalog";
import { auditPoints } from "@/modules/points/audit";
import { getPointHistory } from "@/modules/points/history";
import { applyPoints, getBalance } from "@/modules/points/ledger";
import { revokeRun } from "@/modules/runs/revoke";
import { finishRun, startRun } from "@/modules/runs/runs";
import { purchaseItem } from "@/modules/shop/shop";
import { eventOf } from "@/modules/events/catalog";
import { createTestDb, createUser } from "./helpers";

const T0 = new Date("2027-01-11T03:00:00Z").getTime();
const DAY = 86_400_000;
let db: Db;
let close: () => Promise<void>;
let serial = 0;

beforeAll(async () => {
  ({ db, close } = await createTestDb());
  await db.insert(games).values(GAME_CATALOG.map(({ id, title, scoreOrder }) => ({ id, title, scoreOrder })));
  await db.insert(items).values(ITEMS.map(({ id, slot, name, rarity, price, stockLimit, saleEndsAt }) => ({ id, slot, name, rarity, price, stockLimit, saleEndsAt })));
  await db.insert(missions).values([...MISSIONS]);
  await db.insert(achievements).values([...ACHIEVEMENTS]);
});
afterAll(() => close());

async function member() {
  const { id } = await createUser(db);
  await db.update(users).set({ nickname: `모음${++serial}`, status: "active" }).where(eq(users.id, id));
  await db.insert(userItems).values({ userId: id, itemId: "face.calm", source: "starter" });
  return id;
}
async function react(userId: string, time: number, end: number) {
  const { runId } = await startRun(db, userId, "reaction", "default", new Date(end - 60_000));
  const result = await finishRun(db, userId, runId, { events: Array.from({ length: 5 }, () => ({ tick: 0, input: time })), endTick: 0 }, new Date(end));
  if (result.status !== "verified") throw new Error(result.status);
  return { runId, titles: result.achievements.map((a) => a.title) };
}

it("조건을 채운 업적을 한 번만 지급하고 칭호를 준다", async () => {
  const user = await member();
  expect((await react(user, 280, T0)).titles).toEqual(["잠이 깼다", "첫 발자국"]);
  expect((await react(user, 280, T0 + 100_000)).titles).toEqual([]);
  expect((await react(user, 240, T0 + 200_000)).titles).toEqual(["등불보다 먼저"]);
  // 게임 4+4+6, 일일 미션 20, 업적 10+20+40
  expect(await getBalance(db, user)).toBe(14 + 20 + 70);
  expect(await getOwnedItems(db, user)).toContain("title.rookie");
  expect((await getPointHistory(db, user, 20)).map((e) => e.achievementTitle).filter(Boolean).sort()).toEqual(["등불보다 먼저", "잠이 깼다", "첫 발자국"]);
  expect(await saveLook(db, user, ["face.calm", "title.rookie"])).toEqual({ ok: true });
});

it("날짜는 한국 시간으로 세고 이레째에 달성한다", async () => {
  const user = await member();
  // 한국 시간 23시 59분과 0시 1분은 다른 날이다.
  await react(user, 400, new Date("2027-01-11T14:59:00Z").getTime());
  await react(user, 400, new Date("2027-01-11T15:01:00Z").getTime());
  expect((await getAchievements(db, user)).find((a) => a.id === "days-7")).toMatchObject({ progress: 2, unlockedAt: null });
  for (let d = 2; d < 6; d++) expect((await react(user, 400, T0 + d * DAY)).titles).not.toContain("이레의 순찰");
  expect((await react(user, 400, T0 + 6 * DAY)).titles).toContain("이레의 순찰");
});

it("상점에서 다섯 번째 아이템을 사면 바로 달성하고 잔액에 반영된다", async () => {
  const user = await member();
  await applyPoints(db, { userId: user, amount: 1000, reason: "admin_adjust", idempotencyKey: `admin:${user}` });
  const now = new Date(T0);
  for (const [id, price] of [["face.smile", 100], ["face.sleepy", 100], ["shoes.canvas", 120], ["hat.straw", 280]] as const) {
    expect(await purchaseItem(db, user, id, price, now)).toMatchObject({ ok: true, achievements: [] });
  }
  expect(await purchaseItem(db, user, "glasses.round", 150, now)).toEqual({ ok: true, balance: 1000 - 750 + 40, achievements: [{ title: "옷장이 생겼다", points: 40, itemName: null }] });
});

it("기록을 취소하면 근거를 잃은 업적과 칭호를 거두고, 다시 달성해도 포인트는 또 주지 않는다", async () => {
  const user = await member();
  await react(user, 290, T0);
  const cheat = await react(user, 120, T0 + 100_000);
  expect(cheat.titles).toEqual(["번개 손", "등불보다 먼저"]);
  expect(await saveLook(db, user, ["face.calm", "title.lightning"])).toEqual({ ok: true });
  expect((await revokeRun(db, cheat.runId, { actorId: null, reason: "매크로" })).lostAchievements).toEqual(["번개 손", "등불보다 먼저"]);
  expect(await getOwnedItems(db, user)).not.toContain("title.lightning");
  expect(await getOwnedItems(db, user)).toContain("title.rookie");
  expect(await db.select().from(avatarEquips).where(and(eq(avatarEquips.userId, user), eq(avatarEquips.slot, "title")))).toEqual([]);

  const before = await getBalance(db, user);
  // 그 사이 보상액이 바뀌어도 기록 저장이 실패하지 않아야 한다.
  await db.update(achievements).set({ rewardPoints: 999 }).where(eq(achievements.id, "reaction.250"));
  expect((await react(user, 210, T0 + 2 * DAY)).titles).toEqual(["번개 손", "등불보다 먼저"]);
  await db.update(achievements).set({ rewardPoints: 40 }).where(eq(achievements.id, "reaction.250"));
  expect((await auditPoints(db)).problems).toEqual([]);
  expect(await getBalance(db, user)).toBe(before + 6);
  expect(await getOwnedItems(db, user)).toContain("title.lightning");
});

it("업적 순위는 달성 수, 먼저 이른 순서로 정하고 활동 중인 회원만 보여 준다", async () => {
  const [a, b, c] = [await member(), await member(), await member()];
  const unlock = (userId: string, ids: string[], at: number) => db.insert(userAchievements).values(ids.map((achievementId) => ({ userId, achievementId, progress: 1, unlockedAt: new Date(at) })));
  const many = ACHIEVEMENTS.slice(0, 10).map((x) => x.id);
  await unlock(a, many, T0 + 2);
  await unlock(b, many, T0 + 1);
  await unlock(c, [...many, "reaction.220"], T0);
  await db.update(users).set({ status: "suspended" }).where(eq(users.id, c));
  expect((await getAchievementRanking(db)).slice(0, 2)).toMatchObject([{ userId: b, count: 10, rank: 1 }, { userId: a, count: 10, rank: 2 }]);
});

it("도감은 얻는 방법을 알려 주고, 더는 얻을 수 없는 아이템을 달성률에서 뺀다", async () => {
  const user = await member();
  const during = await getDex(db, user, new Date("2027-02-28T14:59:59Z")), after = await getDex(db, user, new Date("2027-02-28T15:00:00Z"));
  const find = (dex: typeof during, id: string) => dex.find((e) => e.id === id);
  expect(during.some((e) => e.id.startsWith("title."))).toBe(false);
  expect(find(during, "hat.night-cap")).toMatchObject({ source: "상점에서 500포인트", gone: false });
  expect(find(after, "hat.night-cap")).toMatchObject({ source: "판매가 끝났어요", gone: true });
  expect(find(during, "hat.laurel")!.source).toBe("숨은 업적 보상");
  expect(find(during, "background.clock-tower")!.source).toBe("업적 '시계탑지기' 보상");
  // 같은 날 끝나는 개장 50일 잔치의 케이크 모자도 함께 빠진다.
  expect([find(during, "hat.fifty-cake")!.gone, find(after, "hat.fifty-cake")!.gone]).toEqual([false, true]);
  const seasonal = ITEMS.filter((i) => i.saleEndsAt).length;
  expect(completion(after)).toEqual({ owned: 1, total: completion(during).total - seasonal - 1 });
});

it("업적 목록이 스스로 어긋나지 않는다", async () => {
  expect(new Set(ACHIEVEMENTS.map((a) => a.id)).size).toBe(ACHIEVEMENTS.length);
  for (const a of ACHIEVEMENTS) {
    expect(a.id).not.toContain(":");
    if (a.rewardItemId) expect(ITEMS.find((i) => i.id === a.rewardItemId)?.price, a.id).toBeNull();
  }
  // 이벤트 칭호를 뺀 모든 칭호는 어떤 업적의 보상이다.
  const rewards = ACHIEVEMENTS.map((a) => a.rewardItemId);
  for (const i of ITEMS.filter((x) => x.slot === "title" && !eventOf(x.id))) expect(rewards).toContain(i.id);
});
