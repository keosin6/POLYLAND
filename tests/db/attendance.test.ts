import { eq } from "drizzle-orm";
import { afterAll, beforeAll, expect, it } from "vitest";
import type { Db } from "@/db";
import { attendance } from "@/db/schema";
import { ATTENDANCE_REWARDS, checkIn, getAttendance } from "@/modules/attendance/attendance";
import { auditPoints } from "@/modules/points/audit";
import { getPointHistory } from "@/modules/points/history";
import { getBalance } from "@/modules/points/ledger";
import { createTestDb, createUser, pgErrorCode } from "./helpers";

let db: Db;
let close: () => Promise<void>;
beforeAll(async () => { ({ db, close } = await createTestDb()); });
afterAll(() => close());

/** 한국 시간 2027년 1월 며칠 몇 시 */
const kst = (day: number, hour = 12) => new Date(Date.UTC(2027, 0, day, hour - 9));

it("하루에 한 번만 받는다", async () => {
  const { id } = await createUser(db);
  expect(await getAttendance(db, id, kst(4))).toEqual({ today: "2027-01-04", done: false, streak: 1, reward: 20, month: [] });
  expect(await checkIn(db, id, kst(4))).toMatchObject({ granted: true, streak: 1, reward: 20 });
  expect(await checkIn(db, id, kst(4, 23))).toMatchObject({ granted: false, done: true });
  expect(await getBalance(db, id)).toBe(20);
  expect((await getPointHistory(db, id, 5)).map((e) => [e.reason, e.amount])).toEqual([["attendance", 20]]);
});

it("한국 시간 0시에 날이 바뀐다", async () => {
  const { id } = await createUser(db);
  await checkIn(db, id, new Date("2027-01-04T14:59:59Z"));
  expect(await checkIn(db, id, new Date("2027-01-04T15:00:00Z"))).toMatchObject({ granted: true, today: "2027-01-05", streak: 2 });
});

it("이레를 이으면 큰 보상을 받고, 여드레째는 첫날 보상부터 다시 받는다", async () => {
  const { id } = await createUser(db);
  const got: number[] = [];
  for (let day = 4; day <= 11; day++) got.push((await checkIn(db, id, kst(day))).reward);
  expect(got).toEqual([...ATTENDANCE_REWARDS, ATTENDANCE_REWARDS[0]]);
  expect(await getAttendance(db, id, kst(11))).toMatchObject({ streak: 8, done: true });
});

it("하루를 빠뜨리면 처음부터 시작하고, 달이 바뀌어도 이어진다", async () => {
  const { id } = await createUser(db);
  await checkIn(db, id, kst(4));
  await checkIn(db, id, kst(5));
  expect(await getAttendance(db, id, kst(7))).toMatchObject({ streak: 1, reward: 20 });
  await checkIn(db, id, kst(31));
  expect(await checkIn(db, id, kst(32))).toMatchObject({ today: "2027-02-01", streak: 2, month: ["2027-02-01"] });
});

it("검사가 출석 기록과 원장의 어긋남을 찾아낸다", async () => {
  expect((await auditPoints(db)).problems).toEqual([]);
  const { id } = await createUser(db);
  await checkIn(db, id, kst(4));
  expect(await pgErrorCode(db.update(attendance).set({ reward: 0 }).where(eq(attendance.userId, id)))).toBe("23514");
  await db.update(attendance).set({ reward: 999 }).where(eq(attendance.userId, id));
  expect((await auditPoints(db)).problems.map((p) => p.check)).toEqual(["출석 기록과 보상"]);
});
