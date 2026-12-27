import { eq } from "drizzle-orm";
import { afterAll, beforeAll, expect, it } from "vitest";
import type { Db } from "@/db";
import { games, yutMembers, yutRooms, yutThrows } from "@/db/schema";
import { YUT_ID } from "@/modules/yut/config";
import { ABSENT_MS } from "@/modules/yut/room";
import { getGathering, getRooms, playRoom, sweepRooms, type RoomRequest } from "@/modules/yut/rooms";
import { createTestDb, createUser } from "./helpers";

let db: Db;
let close: () => Promise<void>;
beforeAll(async () => {
  ({ db, close } = await createTestDb());
  await db.insert(games).values({ id: YUT_ID, title: "윷놀이", scoreOrder: "desc" });
});
afterAll(() => close());

let n = 0;
type Person = { id: string; nickname: string; role: "member" };
const person = async (): Promise<Person> => ({ id: (await createUser(db)).id, nickname: `윷${n++}`, role: "member" });
const NEW = { step: -1, roster: -1 };
const send = (p: Person, room: string, r: object, now: number) => playRoom(db, p, room, { ...NEW, ...r } as RoomRequest, now);

it("두 사람이 편을 갈라 끝까지 두고, 바뀐 것이 없으면 판을 다시 보내지 않는다", async () => {
  const a = await person(), b = await person(), guest = await person();
  let now = 1_800_000_000_000, threw = 0;
  await send(a, "big", { kind: "join", team: null }, now);
  let news = await send(b, "big", { kind: "join", team: null }, now);
  expect(news.members!.map((m) => m.team)).toEqual([0, 1]);
  expect(news.view!.host).toBe(a.id);
  const same = await playRoom(db, guest, "big", { kind: "look", step: news.step, roster: news.roster }, now);
  expect(same).toMatchObject({ step: news.step, roster: news.roster });
  expect(same.view ?? same.members).toBeUndefined();
  await expect(send(b, "big", { kind: "start" }, now)).rejects.toThrow("마당을 연 사람만");
  await expect(send(a, "plum", { kind: "join", team: 0 }, now)).rejects.toThrow("큰마당에 들어 있어요");
  news = await send(a, "big", { kind: "start" }, now);
  for (let i = 0; i < 2000 && news.view!.phase === "play"; i++) {
    const v = news.view!, who = v.actor === a.id ? a : b;
    now += 700;
    if (i === 0) {
      expect(v.face.length).toBeGreaterThanOrEqual(0);
      // 던지려는 사이에 누가 들어왔다 나가도 던질 수 있다.
      await send(guest, "big", { kind: "join", team: null }, now);
      await send(guest, "big", { kind: "leave" }, now);
      await expect(playRoom(db, who, "big", { kind: "throw", event: v.event - 1, step: news.step, roster: 0 }, now)).rejects.toThrow("차례가 지났어요");
      await expect(playRoom(db, who === a ? b : a, "big", { kind: "throw", event: v.event, step: news.step, roster: 0 }, now)).rejects.toThrow("차례가 지났어요");
    }
    const o = v.options[i % (v.options.length || 1)];
    if (v.stage === "throw") threw++;
    news = await playRoom(db, who, "big", { step: news.step, roster: -1, event: v.event, ...(v.stage === "throw" ? { kind: "throw" } : { kind: "move", piece: o!.piece, roll: o!.roll }) } as RoomRequest, now);
  }
  expect(news.view!.phase).toBe("over");
  expect((await getRooms(db, a.id, now)).find((r) => r.id === "big")).toEqual({ id: "big", people: 2, playing: false, mine: true });
  await db.update(yutMembers).set({ seenAt: new Date() });
  expect(await getGathering(db, guest.id)).toMatchObject({ id: "big", people: 2, mine: false });
  // 소식이 끊기면 자리가 비워진다.
  await db.update(yutMembers).set({ seenAt: new Date(now) });
  const later = await send(guest, "big", { kind: "look" }, now + ABSENT_MS + 60_000);
  expect(later).toMatchObject({ members: [], view: { phase: "wait", host: null } });
  // 직접 던진 것만 이벤트에 센다. 거절된 요청은 세지 않는다.
  const thrown = await db.select().from(yutThrows);
  expect(new Set(thrown.map((t) => t.userId))).toEqual(new Set([a.id, b.id]));
  expect(thrown.reduce((sum, t) => sum + t.throws, 0)).toBe(threw);
});

it("혼자 시작하면 상대 편은 컴퓨터가 두고, 쉬는 중에는 들어갈 수 없다", async () => {
  const a = await person();
  let now = 1_800_000_000_000;
  await send(a, "plum", { kind: "join", team: 0 }, now);
  let news = await send(a, "plum", { kind: "start" }, now), bot = 0;
  for (let i = 0; i < 1500 && news.view!.phase === "play"; i++) {
    const v = news.view!;
    now += 3000;
    if (v.actor === a.id) news = await playRoom(db, a, "plum", { step: news.step, roster: -1, event: v.event, ...(v.stage === "throw" ? { kind: "throw" } : { kind: "move", piece: v.options[0]!.piece, roll: v.options[0]!.roll }) } as RoomRequest, now);
    else { bot++; news = await send(a, "plum", { kind: "look" }, now); }
  }
  expect(news.view!.phase).toBe("over");
  expect(bot).toBeGreaterThan(5);
  await db.update(games).set({ enabled: false }).where(eq(games.id, YUT_ID));
  await expect(send(a, "plum", { kind: "start" }, now)).rejects.toThrow("쉬는 중");
  await db.update(games).set({ enabled: true }).where(eq(games.id, YUT_ID));
  await send(a, "plum", { kind: "leave" }, now);
  // 나왔으면 다른 마당에 들어갈 수 있다.
  expect((await send(a, "chrysanthemum", { kind: "join", team: 1 }, now)).members).toEqual([{ id: a.id, name: a.nickname, team: 1 }]);
  await sweepRooms(db, now + ABSENT_MS + 60_000);
  expect((await db.select().from(yutRooms)).map((r) => (r.state as { phase: string }).phase)).toEqual(["wait", "wait", "wait"]);
  expect(await db.select().from(yutMembers)).toEqual([]);
});
