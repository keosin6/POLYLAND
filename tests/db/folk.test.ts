import { afterAll, beforeAll, expect, it } from "vitest";
import type { Db } from "@/db";
import { achievements, items } from "@/db/schema";
import { ACHIEVEMENTS } from "@/modules/achievements/catalog";
import { findResident } from "@/modules/folk/catalog";
import { FolkError, getFolk, visitResident } from "@/modules/folk/folk";
import { ERRAND_REWARD, GIFT_PRICE } from "@/modules/folk/rules";
import { auditPoints } from "@/modules/points/audit";
import { getPointHistory } from "@/modules/points/history";
import { applyPoints, getBalance, InsufficientPointsError } from "@/modules/points/ledger";
import { createTestDb, createUser } from "./helpers";

let db: Db;
let close: () => Promise<void>;
beforeAll(async () => {
  ({ db, close } = await createTestDb());
  await db.insert(items).values([{ id: "title.neighbor", slot: "title", name: "모두의 이웃", rarity: "epic" }, { id: "title.courier", slot: "title", name: "마을의 우체부", rarity: "epic" }]);
  await db.insert(achievements).values(ACHIEVEMENTS.filter((a) => a.metric === "friends" || a.metric === "errands").map(({ id, title, description, metric, target, rewardPoints, rewardItemId }) => ({ id, title, description, metric, target, rewardPoints, rewardItemId })));
});
afterAll(() => close());

const day = (d: number) => new Date(Date.UTC(2027, 0, d, 3));
const grant = (userId: string, amount: number) => applyPoints(db, { userId, amount, reason: "admin_adjust", idempotencyKey: `test:${userId}:${amount}` });

it("인사는 주민마다 하루에 한 번만 친밀도를 올린다", async () => {
  const { id } = await createUser(db);
  expect(await visitResident(db, id, { kind: "greet", resident: "guide" }, day(4))).toMatchObject({ gained: 1, status: { hearts: { guide: 1 }, met: ["guide"] } });
  expect(await visitResident(db, id, { kind: "greet", resident: "guide" }, day(4))).toMatchObject({ gained: 0, status: { hearts: { guide: 1 } } });
  expect(await visitResident(db, id, { kind: "greet", resident: "guide" }, day(5))).toMatchObject({ gained: 1, status: { hearts: { guide: 2 } } });
  await expect(visitResident(db, id, { kind: "greet", resident: "nobody" }, day(5))).rejects.toThrow(FolkError);
});

it("심부름은 맡은 뒤에 받을 주민에게만 전할 수 있고, 한 번만 포인트를 받는다", async () => {
  const { id } = await createUser(db);
  const [errand] = (await getFolk(db, id, day(4))).errands;
  const { giver, receiver } = errand!;
  await expect(visitResident(db, id, { kind: "deliver", resident: receiver }, day(4))).rejects.toThrow(FolkError);
  await expect(visitResident(db, id, { kind: "accept", resident: receiver }, day(4))).rejects.toThrow(FolkError);
  expect((await visitResident(db, id, { kind: "accept", resident: giver }, day(4))).status.errands[0]!.status).toBe("carrying");
  await expect(visitResident(db, id, { kind: "accept", resident: giver }, day(4))).rejects.toThrow(FolkError);
  await expect(visitResident(db, id, { kind: "deliver", resident: giver }, day(4))).rejects.toThrow(FolkError);
  const done = await visitResident(db, id, { kind: "deliver", resident: receiver }, day(4));
  expect(done).toMatchObject({ reward: ERRAND_REWARD, balance: ERRAND_REWARD, gained: 2, status: { hearts: { [giver]: 2, [receiver]: 2 } } });
  await expect(visitResident(db, id, { kind: "deliver", resident: receiver }, day(4))).rejects.toThrow(FolkError);
  expect((await getPointHistory(db, id, 5)).map((e) => [e.reason, e.amount])).toEqual([["errand", ERRAND_REWARD]]);
});

it("맡은 심부름은 날이 바뀌면 사라지고 새 심부름이 온다", async () => {
  const { id } = await createUser(db);
  const [errand] = (await getFolk(db, id, day(4))).errands;
  await visitResident(db, id, { kind: "accept", resident: errand!.giver }, day(4));
  expect((await getFolk(db, id, day(5))).errands.map((e) => e.status)).toEqual(["open", "open", "open"]);
});

it("선물은 포인트를 쓰고 하루에 한 번이며, 좋아하는 것이면 더 친해진다", async () => {
  const { id } = await createUser(db);
  await expect(visitResident(db, id, { kind: "gift", resident: "guide", gift: "flower" }, day(4))).rejects.toThrow(InsufficientPointsError);
  await grant(id, 100);
  expect(findResident("guide")!.likes).toBe("flower");
  expect(await visitResident(db, id, { kind: "gift", resident: "guide", gift: "flower" }, day(4))).toMatchObject({ gained: 4, balance: 100 - GIFT_PRICE });
  await expect(visitResident(db, id, { kind: "gift", resident: "guide", gift: "book" }, day(4))).rejects.toThrow(FolkError);
  expect(await visitResident(db, id, { kind: "gift", resident: "guide", gift: "book" }, day(5))).toMatchObject({ gained: 2, status: { hearts: { guide: 6 } } });
});

it("친한 사이가 되면 업적을 받고, 원장이 맞는다", async () => {
  const { id } = await createUser(db);
  await grant(id, 200);
  let last;
  for (let d = 4; d <= 6; d++) last = await visitResident(db, id, { kind: "gift", resident: "chief", gift: "coffee" }, day(d));
  expect(last!.awards).toEqual([{ title: "첫 친구", points: 30, itemName: null }]);
  expect(await getBalance(db, id)).toBe(200 - GIFT_PRICE * 3 + 30);
  expect((await auditPoints(db)).problems).toEqual([]);
});
