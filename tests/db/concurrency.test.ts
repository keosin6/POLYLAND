import { randomUUID } from "node:crypto";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { and, eq, inArray } from "drizzle-orm";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Db } from "@/db";
import { boxOf, BOXES } from "@/modules/avatar/boxes";
import { openBox } from "@/modules/shop/box";
import { dailyOffer, dailyPicks } from "@/modules/shop/rotation";
import * as schema from "@/db/schema";
import { ITEMS } from "@/modules/avatar/catalog";
import { completeWelcome, syncNickname } from "@/modules/profile/profile";
import { checkIn } from "@/modules/attendance/attendance";
import { startBlackjack, startCrash, takeCrash } from "@/modules/casino/solo";
import { playTable } from "@/modules/casino/tables";
import { findMatch, playDuel, sweepDuels } from "@/modules/duel/duels";
import type { DuelState } from "@/modules/duel/room";
import { playRoom } from "@/modules/yut/rooms";
import { auditPoints } from "@/modules/points/audit";
import { applyPoints, getBalance } from "@/modules/points/ledger";
import { finishRun, startRun } from "@/modules/runs/runs";
import { purchaseItem } from "@/modules/shop/shop";
import { core2048, slide } from "@/games/2048/core";
import { MISSIONS } from "@/modules/missions/catalog";
import { createUser } from "./helpers";

// PGlite는 연결이 하나라 경쟁 상황을 만들 수 없다. 실제 PostgreSQL 주소가 있을 때만 실행한다.
const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)("동시 요청 (실제 PostgreSQL)", () => {
  let client: postgres.Sql;
  let db: Db;
  beforeAll(async () => {
    client = postgres(url!, { max: 10, onnotice: () => {} });
    const instance = drizzle(client, { schema });
    await migrate(instance, { migrationsFolder: "drizzle" });
    db = instance;
  });
  afterAll(() => client.end());

  it("같은 보상을 동시에 20번 요청해도 한 번만 지급된다", async () => {
    const { id: userId } = await createUser(db);
    const change = { userId, amount: 100, reason: "game_reward", idempotencyKey: `run:${userId}` } as const;
    const results = await Promise.all(Array.from({ length: 20 }, () => applyPoints(db, change)));
    expect(results.filter((r) => !r.duplicate)).toHaveLength(1);
  });

  it("출석 단추를 동시에 20번 눌러도 한 번만 받는다", async () => {
    const { id } = await createUser(db);
    const results = await Promise.all(Array.from({ length: 20 }, () => checkIn(db, id)));
    expect(results.filter((r) => r.granted)).toHaveLength(1);
  });

  it("도박장: 여러 창에서 한꺼번에 걸고 받아도 상한과 잔액이 어긋나지 않는다", async () => {
    const { id } = await createUser(db);
    await applyPoints(db, { userId: id, amount: 1000, reason: "admin_adjust", idempotencyKey: `admin:casino:${id}` });
    // 진행 중인 판은 하나뿐이라, 동시에 시작해도 한 번만 차감된다.
    const started = await Promise.allSettled(Array.from({ length: 10 }, () => startCrash(db, id, 100, null, new Date(), () => 999_000)));
    const ids = new Set(started.flatMap((r) => (r.status === "fulfilled" ? [r.value.id] : [])));
    expect(ids.size).toBe(1);
    expect(await getBalance(db, id)).toBe(900);
    const taken = await Promise.all(Array.from({ length: 10 }, () => takeCrash(db, id, [...ids][0]!)));
    expect(new Set(taken.map((t) => (t.done ? t.payout : -1))).size).toBe(1);
    expect(await getBalance(db, id)).toBe(900 + (taken[0] as { payout: number }).payout);
    // 서로 다른 게임에 동시에 걸어도 하루 상한을 넘지 않는다.
    for (let i = 0; i < 4; i++) { const at = new Date(), r = await startCrash(db, id, 100, null, at, () => 0); await takeCrash(db, id, r.id); }
    const user = { id, nickname: "동시손님" };
    await Promise.allSettled([startCrash(db, id, 100, null, new Date(), () => 0), startBlackjack(db, id, 100), playTable(db, user, "seotda-2", { kind: "sit" }), playTable(db, user, "poker-2", { kind: "sit" })]);
    const rows = await db.select().from(schema.casinoRounds).where(eq(schema.casinoRounds.userId, id));
    expect(rows.reduce((n, r) => n + r.bet - (r.payout ?? 0), 0)).toBeLessThanOrEqual(500);
  });

  it("윷놀이: 50명이 한꺼번에 들어와도 편이 고르고, 한꺼번에 던져도 한 번만 던져진다", async () => {
    // 앞서 돌린 시험이 남긴 사람을 치운다.
    await db.delete(schema.yutMembers);
    await db.delete(schema.yutRooms);
    const people = await Promise.all(Array.from({ length: 50 }, async (_, i) => ({ id: (await createUser(db)).id, nickname: `윷${i}`, role: "member" as const })));
    const known = { step: -1, roster: -1 }, now = Date.now();
    await Promise.all(people.map((p) => playRoom(db, p, "big", { kind: "join", team: null, ...known }, now)));
    const { members, view } = await playRoom(db, people[0]!, "big", { kind: "look", ...known }, now), host = people.find((p) => p.id === view!.host)!;
    expect([0, 1].map((t) => members!.filter((m) => m.team === t).length)).toEqual([25, 25]);
    const started = await playRoom(db, host, "big", { kind: "start", ...known }, now), actor = people.find((p) => p.id === started.view!.actor)!;
    const throws = await Promise.allSettled([...people, ...Array.from({ length: 10 }, () => actor)].map((p) => playRoom(db, p, "big", { kind: "throw", event: started.view!.event, step: started.step, roster: 0 }, now)));
    expect(throws.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    const after = await playRoom(db, host, "big", { kind: "look", ...known }, now);
    expect(after.step).toBe(started.step + 1);
    // 시간이 지난 뒤 50명이 한꺼번에 물어도 한 번만 진행한다.
    const late = now + after.left + 10;
    await Promise.all(people.map((p) => playRoom(db, p, "big", { kind: "look", ...known }, late)));
    expect((await playRoom(db, host, "big", { kind: "look", ...known }, late)).step).toBe(after.step + 1);
  }, 30_000);

  it("대결: 스무 명이 한꺼번에 상대를 찾고 여러 번 눌러도 한 사람은 한 방에만 앉고, 한 수는 한 번만 둬진다", async () => {
    // 앞서 돌린 시험이 남긴 방을 치운다.
    await db.delete(schema.duelSeats);
    await db.delete(schema.duels);
    const ids = await Promise.all(Array.from({ length: 20 }, async () => (await createUser(db)).id));
    await Promise.allSettled(ids.flatMap((id) => [findMatch(db, id, "othello", "", 0), findMatch(db, id, "othello", "", 0)]));
    const seats = await db.select().from(schema.duelSeats);
    expect(new Set(seats.map((s) => `${s.duelId}${s.seat}`)).size).toBe(seats.length);
    for (const row of await db.select().from(schema.duels)) {
      const state = row.state as DuelState;
      expect(state.seats.flatMap((s, n) => (s ? [`${s.id}${n}`] : [])).sort()).toEqual(seats.filter((s) => s.duelId === row.id).map((s) => `${s.userId}${s.seat}`).sort());
    }
    const playing = (await db.select().from(schema.duels)).find((d) => d.phase === "play")!, state = playing.state as DuelState, first = state.seats[state.first]!.id;
    const moves = await Promise.allSettled(Array.from({ length: 10 }, () => playDuel(db, first, playing.id, { kind: "move", moves: 0, move: { cell: 19 }, step: 0 })));
    expect(moves.flatMap((m) => (m.status === "rejected" ? [String(m.reason)] : []))).toHaveLength(9);
  }, 30_000);

  it("대결에 건 포인트: 같은 순간에 기권, 비기기, 나가기가 겹쳐도 한 번만 셈하고 포인트의 합은 그대로다", async () => {
    const ids = await Promise.all(Array.from({ length: 16 }, async () => { const { id } = await createUser(db); await applyPoints(db, { userId: id, amount: 300, reason: "admin_adjust", idempotencyKey: `admin:stake:${id}` }); return id; }));
    const spots = new Map((await Promise.all(ids.map(async (id) => [id, await findMatch(db, id, "omok", "", 100).catch(() => null)] as const))));
    await Promise.allSettled([...spots].flatMap(([id, duel]) => (duel ? (["resign", "draw", "leave", "again", "leave", "look"] as const).map((kind) => playDuel(db, id, duel, { kind, setup: "", step: -1 } as Parameters<typeof playDuel>[3])) : [])));
    await sweepDuels(db, Date.now() + 200_000);
    const balances = await Promise.all(ids.map((id) => getBalance(db, id)));
    expect(balances.reduce((a, b) => a + b)).toBe(16 * 300);
    expect((await auditPoints(db)).problems.filter((p) => p.check === "대결에 건 포인트")).toEqual([]);
    const open = await db.select().from(schema.casinoRounds).where(eq(schema.casinoRounds.game, "duel"));
    expect(open.filter((r) => ids.includes(r.userId) && r.payout === null)).toEqual([]);
  }, 30_000);

  it("탁자: 자리보다 많은 사람이 동시에 앉아도 여섯 명만 앉고, 못 앉은 사람은 차감되지 않는다", async () => {
    await db.delete(schema.casinoTransfers);
    await db.delete(schema.casinoTables);
    const people = await Promise.all(Array.from({ length: 10 }, async (_, i) => { const { id } = await createUser(db); await applyPoints(db, { userId: id, amount: 100, reason: "admin_adjust", idempotencyKey: `admin:seat:${id}` }); return { id, nickname: `앉기${i}` }; }));
    const seats = await Promise.allSettled(people.map((p) => playTable(db, p, "poker-1", { kind: "sit" })));
    expect(seats.filter((r) => r.status === "fulfilled")).toHaveLength(6);
    const balances = await Promise.all(people.map((p) => getBalance(db, p.id)));
    expect(balances.filter((b) => b === 0)).toHaveLength(6);
    // 모두가 한꺼번에 소식을 묻고 일어나도 칩은 모두 돌아온다.
    await Promise.all(people.flatMap((p) => [playTable(db, p, "poker-1", { kind: "look" }), playTable(db, p, "poker-1", { kind: "leave" })]));
    expect((await Promise.all(people.map((p) => getBalance(db, p.id)))).reduce((a, b) => a + b, 0)).toBe(1000);
  });

  it("같은 디스코드 이름으로 동시에 들어오거나 이름을 바꿔도 모두 다른 닉네임을 얻는다", async () => {
    await db.insert(schema.items).values(ITEMS.map(({ id, slot, name }) => ({ id, slot, name }))).onConflictDoNothing();
    const name = `동${randomUUID().slice(0, 6)}`;
    const ids = await Promise.all(Array.from({ length: 12 }, async () => (await createUser(db)).id));
    await db.update(schema.users).set({ name }).where(inArray(schema.users.id, ids));
    const nicknames = async () => (await db.select({ n: schema.users.nickname }).from(schema.users).where(inArray(schema.users.id, ids))).map((r) => r.n!).sort();
    const numbered = (base: string) => [base, ...Array.from({ length: 11 }, (_, i) => `${base}${i + 2}`)].sort();
    const results = await Promise.all(ids.map((id) => completeWelcome(db, id, { hair: "hair.bob-ink", outfit: "outfit.town", hat: true })));
    expect(results.every((r) => r.ok)).toBe(true);
    expect(await nicknames()).toEqual(numbered(name));
    await Promise.all(ids.map((id) => syncNickname(db, id, `${name}새`)));
    expect(await nicknames()).toEqual(numbered(`${name}새`));
  });

  it("판을 동시에 여러 번 시작하고 제출해도 진행 중인 판은 하나, 기록도 하나다", async () => {
    const { id: userId } = await createUser(db);
    await db.insert(schema.games).values({ id: "reaction", title: "반응속도 테스트", scoreOrder: "asc" }).onConflictDoNothing();
    const started = await Promise.all(Array.from({ length: 8 }, () => startRun(db, userId, "reaction", "default")));
    const active = await db.select().from(schema.gameRuns).where(and(eq(schema.gameRuns.userId, userId), eq(schema.gameRuns.status, "active")));
    expect(active).toHaveLength(1);
    expect(started.map((s) => s.runId)).toContain(active[0]!.id);

    const log = { events: Array.from({ length: 5 }, () => ({ tick: 0, input: 200 })), endTick: 0 };
    const later = new Date(Date.now() + 60_000);
    const results = await Promise.all(Array.from({ length: 8 }, () => finishRun(db, userId, active[0]!.id, log, later)));
    expect(results.every((r) => r.status === "verified" && r.score === 200)).toBe(true);
    const [account] = await db.select().from(schema.pointAccounts).where(eq(schema.pointAccounts.userId, userId));
    expect(account!.balance).toBe(6);
    expect(await db.select().from(schema.gameBests).where(eq(schema.gameBests.userId, userId))).toHaveLength(1);
  });

  it("서로 다른 게임을 동시에 끝내도 미션 보상은 빠지지 않고 한 번만 지급된다", async () => {
    await db.insert(schema.games).values([{ id: "reaction", title: "반응속도 테스트", scoreOrder: "asc" }, { id: "2048", title: "2048", scoreOrder: "desc" }]).onConflictDoNothing();
    await db.insert(schema.missions).values([...MISSIONS]).onConflictDoNothing();
    for (let round = 0; round < 5; round++) {
      const { id: userId } = await createUser(db);
      const [a, b] = [await startRun(db, userId, "reaction", "default"), await startRun(db, userId, "2048", "default")];
      let state = core2048.init(b.seed!, "default");
      const events: { tick: number; input: unknown }[] = [];
      while (!core2048.result(state).over) {
        const input = (["left", "down", "right", "up"] as const).find((d) => slide(state.board, d).moved)!;
        state = core2048.apply(state, input);
        events.push({ tick: 0, input });
      }
      const later = new Date(Date.now() + 600_000);
      const results = await Promise.all([
        finishRun(db, userId, a.runId, { events: Array.from({ length: 5 }, () => ({ tick: 0, input: 200 })), endTick: 0 }, later),
        finishRun(db, userId, b.runId, { events, endTick: 0 }, later),
      ]);
      const expected = state.score >= 500 ? ["두 가지 게임에서 기록 남기기"] : [];
      expect(results.flatMap((r) => (r.status === "verified" ? r.missions.map((m) => m.title) : ["거부됨"]))).toEqual(expected);
    }
  });

  it("두 개 남은 한정 아이템을 여섯 명이 두 번씩 눌러도 두 명만 한 번씩 산다", async () => {
    const itemId = `hat.race-${Date.now()}`;
    await db.insert(schema.items).values({ id: itemId, slot: "hat", name: "경쟁", price: 10, stockLimit: 2 });
    const buyers = await Promise.all(Array.from({ length: 6 }, async () => (await createUser(db)).id));
    await Promise.all(buyers.map((userId) => applyPoints(db, { userId, amount: 100, reason: "admin_adjust", idempotencyKey: `admin:${userId}` })));
    const results = await Promise.all([...buyers, ...buyers].map((userId) => purchaseItem(db, userId, itemId, 10)));
    expect(results.filter((r) => r.ok)).toHaveLength(2);
    expect(await db.select().from(schema.purchases).where(eq(schema.purchases.itemId, itemId))).toHaveLength(2);
    expect(await db.select().from(schema.userItems).where(eq(schema.userItems.itemId, itemId))).toHaveLength(2);
  });

  it("한 회원이 상자를 동시에 여덟 번 열어도 낼 수 있는 만큼만 열리고 아이템이 겹치지 않는다", async () => {
    const [box] = BOXES;
    await db.insert(schema.items).values(ITEMS.map(({ id, slot, name }) => ({ id, slot, name }))).onConflictDoNothing();
    const { id: userId } = await createUser(db);
    await applyPoints(db, { userId, amount: box!.price * 3, reason: "admin_adjust", idempotencyKey: `admin:${userId}` });
    const same = randomUUID();
    const results = await Promise.all([same, same, ...Array.from({ length: 6 }, () => randomUUID())].map((id) => openBox(db, userId, box!.id, id, box!.price)));
    const opens = await db.select().from(schema.boxOpens).where(eq(schema.boxOpens.userId, userId));
    expect(opens).toHaveLength(3);
    expect(new Set(opens.map((o) => o.itemId)).size).toBe(3);
    expect(new Set(results.flatMap((r) => (r.ok ? [r.itemId] : []))).size).toBe(3);
    const [account] = await db.select().from(schema.pointAccounts).where(eq(schema.pointAccounts.userId, userId));
    expect(account!.balance).toBe(0);
  });

  it("같은 아이템을 상자에서 뽑으면서 오늘의 진열대에서도 사면 한쪽만 되고 오류가 나지 않는다", async () => {
    await db.insert(schema.items).values(ITEMS.map(({ id, slot, name }) => ({ id, slot, name }))).onConflictDoNothing();
    for (let round = 0; round < 6; round++) {
      const { id: userId } = await createUser(db), now = new Date(), itemId = dailyPicks(userId, now, new Set())[0]!, box = boxOf(itemId)!, { price } = dailyOffer(userId, now, itemId)!;
      await applyPoints(db, { userId, amount: 5000, reason: "admin_adjust", idempotencyKey: `admin:${userId}` });
      // 그 아이템 하나만 남겨 상자에서 반드시 그것이 나오게 한다.
      await db.insert(schema.userItems).values(box.items.filter((id) => id !== itemId).map((id) => ({ userId, itemId: id, source: "admin" as const, acquiredAt: now })));
      const [bought, opened] = await Promise.all([purchaseItem(db, userId, itemId, price, now), openBox(db, userId, box.id, randomUUID(), box.price)]);
      expect([bought.ok, opened.ok].filter(Boolean)).toHaveLength(1);
      const [account] = await db.select().from(schema.pointAccounts).where(eq(schema.pointAccounts.userId, userId));
      expect(account!.balance).toBeGreaterThanOrEqual(5000 - (bought.ok ? price : box.price));
    }
  });

  it("잔액 100으로 30짜리 차감을 동시에 10번 하면 3번만 성공한다", async () => {
    const { id: userId } = await createUser(db);
    await applyPoints(db, { userId, amount: 100, reason: "game_reward", idempotencyKey: `init:${userId}` });
    const results = await Promise.allSettled(
      Array.from({ length: 10 }, (_, i) => applyPoints(db, { userId, amount: -30, reason: "purchase", idempotencyKey: `buy:${userId}:${i}` })),
    );
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(3);
    const [account] = await db.select().from(schema.pointAccounts).where(eq(schema.pointAccounts.userId, userId));
    expect(account!.balance).toBe(10);
  });
});
