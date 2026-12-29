import { and, eq } from "drizzle-orm";
import { afterAll, beforeAll, expect, it } from "vitest";
import type { Db } from "@/db";
import { auditLogs, eventRewards, games, items, userItems, users, yutThrows } from "@/db/schema";
import { AdminError, setEventPaused, setOpeningDay } from "@/modules/admin/admin";
import { checkIn } from "@/modules/attendance/attendance";
import { ITEMS } from "@/modules/avatar/catalog";
import { getDex } from "@/modules/collection/collection";
import { claimEvent, EventError, getEvents, getEventSettings, settleEvents } from "@/modules/events/events";
import { claimWelcomeGift, hasWelcomeGift, WELCOME_POINTS } from "@/modules/events/welcome";
import { auditPoints } from "@/modules/points/audit";
import { getPointHistory } from "@/modules/points/history";
import { getBalance } from "@/modules/points/ledger";
import { YUT_ID } from "@/modules/yut/config";
import { createTestDb, createUser } from "./helpers";

let db: Db;
let close: () => Promise<void>;
beforeAll(async () => {
  ({ db, close } = await createTestDb());
  await db.insert(items).values(ITEMS.map(({ id, slot, name, rarity, price }) => ({ id, slot, name, rarity, price })));
  await db.insert(games).values({ id: YUT_ID, title: "윷놀이", scoreOrder: "desc" });
});
afterAll(() => close());

const kst = (day: string, time = "12:00:00") => new Date(`${day}T${time}+09:00`);
const seollal = async (userId: string, now: Date) => (await getEvents(db, userId, now)).find((e) => e.id === "seollal-2027")!;
const member = async (name: string) => { const user = await createUser(db); await db.update(users).set({ nickname: name, status: "active" }).where(eq(users.id, user.id)); return user; };

it("기간 안에 한 일만 세고, 채운 만큼 한 번만 준다", async () => {
  const { id } = await member("설손님");
  await checkIn(db, id, kst("2027-02-04"));
  expect((await seollal(id, kst("2027-02-04"))).phase).toBe("upcoming");
  await expect(claimEvent(db, id, "seollal-2027", kst("2027-02-04"))).rejects.toThrow(EventError);

  expect((await seollal(id, kst("2027-02-05"))).missions[0]).toMatchObject({ progress: 0, done: false });
  await checkIn(db, id, kst("2027-02-05"));
  await db.insert(yutThrows).values([{ userId: id, day: "2027-02-04", throws: 50 }, { userId: id, day: "2027-02-06", throws: 12 }]);
  const now = kst("2027-02-06"), before = await getBalance(db, id);
  expect((await seollal(id, now)).ready).toBe(2);
  // 두 번 눌러도 한 번만 받는다.
  const both = await Promise.all([claimEvent(db, id, "seollal-2027", now), claimEvent(db, id, "seollal-2027", now)]);
  expect(both.flat().map((c) => c.points).sort()).toEqual([300, 500]);
  expect(await getBalance(db, id)).toBe(before + 800);
  expect((await getPointHistory(db, id, 1))[0]).toMatchObject({ reason: "event", eventId: "seollal-2027" });

  await db.update(yutThrows).set({ throws: 40 }).where(and(eq(yutThrows.userId, id), eq(yutThrows.day, "2027-02-06")));
  expect(await claimEvent(db, id, "seollal-2027", now)).toEqual([{ title: "윷 서른 번 던지기", points: 500, items: ["설날 윷꾼"] }]);
  expect(await db.select().from(userItems).where(and(eq(userItems.userId, id), eq(userItems.itemId, "title.yut-master")))).toMatchObject([{ source: "event" }]);
  expect((await seollal(id, now)).missions.at(-1)).toMatchObject({ progress: 3, target: 5, done: false });
  expect((await auditPoints(db)).problems).toEqual([]);
});

it("잊고 받지 않은 보상은 끝난 뒤에 저절로 들어오고, 다시 돌려도 그대로다", async () => {
  const { id } = await member("깜빡이"), outside = await createUser(db);
  for (const user of [id, outside.id]) await checkIn(db, user, kst("2027-02-14"));
  await settleEvents(db, kst("2027-02-15"));
  await checkIn(db, id, kst("2027-05-01"));
  expect(await settleEvents(db, kst("2027-05-05"))).toBe(0);
  expect(await settleEvents(db, kst("2027-05-06", "04:17:00"))).toBe(1);
  expect(await settleEvents(db, kst("2027-05-07", "04:17:00"))).toBe(0);
  expect(await db.select().from(eventRewards).where(eq(eventRewards.userId, id))).toMatchObject([{ eventId: "children-2027", missionId: "attend-1", points: 400 }]);
  await expect(claimEvent(db, id, "children-2027", kst("2027-05-13"))).rejects.toThrow(EventError);
});

it("관리자는 개장일을 옮기고 이벤트를 멈출 수 있고, 모두 운영 기록에 남는다", async () => {
  const { id } = await member("관리자님"), admin = { id, role: "admin" as const }, now = kst("2026-12-28");
  await expect(setOpeningDay(db, { id, role: "moderator" }, "2027-01-15", "미루기", now)).rejects.toThrow(AdminError);
  for (const bad of ["2026-12-27", "2027-02-30", "내일", null, "2029-01-01", "2027-01-08"]) await expect(setOpeningDay(db, admin, bad, "미루기", now)).rejects.toThrow(AdminError);
  await setOpeningDay(db, admin, "2027-01-15", "준비가 더 필요함", now);
  expect((await getEventSettings(db)).opening).toBe("2027-01-15");
  await expect(setOpeningDay(db, admin, "2027-01-20", "시작한 뒤", kst("2027-01-15"))).rejects.toThrow("이미 시작해서");

  await checkIn(db, id, kst("2027-01-15"));
  await setEventPaused(db, admin, "opening", true, "보상 점검");
  expect((await getEvents(db, id, kst("2027-01-15"))).find((e) => e.id === "opening")).toMatchObject({ paused: true, ready: 0 });
  await expect(claimEvent(db, id, "opening", kst("2027-01-15"))).rejects.toThrow(EventError);
  await expect(setEventPaused(db, admin, "opening", true, "또 멈추기")).rejects.toThrow(AdminError);
  await setEventPaused(db, admin, "opening", false, "점검 끝");
  expect(await claimEvent(db, id, "opening", kst("2027-01-15"))).toEqual([{ title: "개장 축하 출석하기", points: 200, items: ["개장 공신"] }]);
  expect((await db.select({ a: auditLogs.action }).from(auditLogs).where(eq(auditLogs.actorId, id)).orderBy(auditLogs.id)).map((r) => r.a)).toEqual(["event.opening", "event.pause", "event.resume"]);
});

it("첫 접속 선물은 이벤트와 상관없이 한 번만 준다", async () => {
  const { id } = await member("첫손님"), before = await getBalance(db, id);
  expect(await hasWelcomeGift(db, id)).toBe(false);
  const all = await Promise.all([claimWelcomeGift(db, id), claimWelcomeGift(db, id), claimWelcomeGift(db, id)]);
  expect(all.filter(Boolean)).toHaveLength(1);
  expect(await claimWelcomeGift(db, id)).toBe(false);
  expect(await hasWelcomeGift(db, id)).toBe(true);
  expect(await getBalance(db, id)).toBe(before + WELCOME_POINTS);
  expect((await auditPoints(db)).problems).toEqual([]);
});

it("도감은 이벤트 기념품을 언제 받는지 알려 주고, 지금 받을 수 없으면 달성률에서 뺀다", async () => {
  const { id } = await member("수집가"), of = async (now: Date) => (await getDex(db, id, now)).find((e) => e.id === "back.yut-bundle");
  expect(await of(kst("2027-01-20"))).toMatchObject({ source: "2월 5일부터 '설날 큰잔치' 이벤트에서", gone: true });
  expect(await of(kst("2027-02-06"))).toMatchObject({ gone: false });
  expect(await of(kst("2027-03-06"))).toMatchObject({ source: "이벤트가 끝났어요", gone: true });
});

it("검사가 이벤트 보상과 원장의 어긋남을 찾아낸다", async () => {
  await db.update(eventRewards).set({ points: 999 }).where(eq(eventRewards.eventId, "children-2027"));
  expect((await auditPoints(db)).problems.map((p) => p.check)).toEqual(["이벤트 보상과 원장"]);
});
