import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Db } from "@/db";
import { auditLogs, gameBests, gameRuns, games, missions, users } from "@/db/schema";
import { GAME_CATALOG } from "@/games/catalog";
import { MISSIONS } from "@/modules/missions/catalog";
import { getMissions } from "@/modules/missions/missions";
import { auditPoints } from "@/modules/points/audit";
import { getPointHistory } from "@/modules/points/history";
import { applyPoints, getBalance } from "@/modules/points/ledger";
import { getPublicProfile } from "@/modules/profile/public";
import { getHall } from "@/modules/ranking/hall";
import { getBoards } from "@/modules/ranking/ranking";
import { revokeRun } from "@/modules/runs/revoke";
import { finishRun, startRun } from "@/modules/runs/runs";
import { createTestDb, createUser } from "./helpers";

// 월요일 0시 (한국 시간). 그 주는 2027-W02.
const MONDAY = new Date("2027-01-10T15:00:00Z").getTime();
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
let db: Db;
let close: () => Promise<void>;
let serial = 0;

beforeAll(async () => {
  ({ db, close } = await createTestDb());
  await db.insert(games).values(GAME_CATALOG.map(({ id, title, scoreOrder }) => ({ id, title, scoreOrder })));
  await db.insert(missions).values([...MISSIONS]);
});
afterAll(() => close());

async function member() {
  const { id } = await createUser(db);
  const nickname = `순찰${++serial}`;
  await db.update(users).set({ nickname, status: "active" }).where(eq(users.id, id));
  return { id, nickname };
}

/** 평균 time의 반응속도 기록을 end에 끝낸다. */
async function react(userId: string, time: number, end: number) {
  const run = await startRun(db, userId, "reaction", "default", new Date(end - 60_000));
  const result = await finishRun(db, userId, run.runId, { events: Array.from({ length: 5 }, () => ({ tick: 0, input: time })), endTick: 0 }, new Date(end));
  if (result.status !== "verified") throw new Error(result.status);
  return { runId: run.runId, ...result };
}

describe("랭킹", () => {
  it("전체, 월간, 주간은 그 기간의 최고 기록만 보고, 동점은 먼저 달성한 사람이 위다", async () => {
    const [a, b, c] = [await member(), await member(), await member()];
    await react(a.id, 200, MONDAY - 20 * DAY);
    await react(a.id, 260, MONDAY - 1000);
    await react(a.id, 300, MONDAY + HOUR);
    await react(b.id, 250, MONDAY);
    await react(c.id, 250, MONDAY + 2 * HOUR);
    await react(c.id, 400, MONDAY + 3 * HOUR);
    const mine = new Set([a.id, b.id, c.id]);
    const board = async (period: "all" | "month" | "week", now = MONDAY + DAY) =>
      (await getBoards(db, period, { gameId: "reaction", now: new Date(now) })).filter((e) => mine.has(e.userId)).map((e) => [e.nickname, e.score, e.rank]);
    expect(await board("all")).toEqual([[a.nickname, 200, 1], [b.nickname, 250, 2], [c.nickname, 250, 3]]);
    expect(await board("month")).toEqual([[b.nickname, 250, 1], [c.nickname, 250, 2], [a.nickname, 260, 3]]);
    expect(await board("week")).toEqual([[b.nickname, 250, 1], [c.nickname, 250, 2], [a.nickname, 300, 3]]);
    // 다음 주 월요일 0시가 되면 비워진다.
    expect(await board("week", MONDAY + 7 * DAY)).toEqual([]);

    await db.update(users).set({ status: "suspended" }).where(eq(users.id, b.id));
    expect(await board("week")).toEqual([[c.nickname, 250, 1], [a.nickname, 300, 2]]);
    expect(await getPublicProfile(db, b.nickname)).toBeNull();
    const { boards, podium, champions } = await getHall(db, c.id), show = (id: string) => boards.find((x) => x.id === id)!;
    expect(show("reaction")).toMatchObject({ top: [{ nickname: a.nickname, rank: 1, value: "200ms" }, { nickname: c.nickname, rank: 2 }], mine: { rank: 2, value: "250ms" }, play: "/arcade/reaction" });
    expect(show("sudoku")).toMatchObject({ top: [], mine: null });
    expect(podium).toHaveLength(2);
    expect(Object.keys(champions)).toContain("reaction");
    expect(champions).not.toHaveProperty("sudoku");
    expect(JSON.stringify(boards)).not.toContain(a.id);
    expect(await getPublicProfile(db, a.nickname)).toMatchObject({ runs: 3, bests: [{ score: 200, rank: 1 }], overall: { points: 100, games: 1 } });
    for (const { id } of [a, c]) await db.update(users).set({ status: "suspended" }).where(eq(users.id, id));
  });
});

describe("미션", () => {
  const status = async (userId: string, now: number) => Object.fromEntries((await getMissions(db, userId, new Date(now))).map((m) => [m.id, m.done ? "완료" : m.progress]));

  it("세 번째 기록에서 한 번만 보상하고, 날이 바뀌면 일일 미션만 새로 시작한다", async () => {
    const { id } = await member();
    const start = MONDAY + 9 * HOUR;
    expect((await react(id, 200, start)).missions).toEqual([]);
    expect((await react(id, 200, start + HOUR)).missions).toEqual([]);
    expect((await react(id, 200, start + 2 * HOUR)).missions).toEqual([{ title: "기록 세 번 남기기", reward: 20 }]);
    expect((await react(id, 200, start + 3 * HOUR)).missions).toEqual([]);
    expect(await getBalance(db, id)).toBe(4 * 6 + 20);
    expect(await status(id, start + 4 * HOUR)).toMatchObject({ "daily.runs-3": "완료", "daily.games-2": 1, "daily.points-50": 24, "weekly.runs-20": 4, "weekly.days-4": 1 });
    expect(await status(id, MONDAY + DAY)).toMatchObject({ "daily.runs-3": 0, "weekly.runs-20": 4 });
    expect(await status(id, MONDAY + 7 * DAY)).toMatchObject({ "daily.runs-3": 0, "weekly.runs-20": 0 });
    expect((await getPointHistory(db, id, 5)).map((e) => e.missionTitle)).toContain("기록 세 번 남기기");
  });

  it("나흘 동안 기록하면 주간 미션을 달성한다", async () => {
    const { id } = await member();
    for (let day = 0; day < 3; day++) expect((await react(id, 200, MONDAY + day * DAY + HOUR)).missions).toEqual([]);
    expect((await react(id, 200, MONDAY + 3 * DAY)).missions).toEqual([{ title: "나흘 동안 기록 남기기", reward: 100 }]);
  });

  it("보상 기준에 못 미치는 판은 세지 않는다", async () => {
    const { id } = await member();
    const run = await startRun(db, id, "2048", "default", new Date(MONDAY + HOUR));
    const { core2048, slide } = await import("@/games/2048/core");
    const move = (["left", "right", "up", "down"] as const).find((d) => slide(core2048.init(run.seed!, "default").board, d).moved)!;
    expect(await finishRun(db, id, run.runId, { events: [{ tick: 0, input: move }, { tick: 0, input: "end" }], endTick: 0 }, new Date(MONDAY + 2 * HOUR))).toMatchObject({ status: "verified", reward: 0 });
    expect(await status(id, MONDAY + 3 * HOUR)).toMatchObject({ "daily.runs-3": 0, "daily.games-2": 0 });
  });

  it("운영자가 끈 미션은 보이지도 지급되지도 않는다", async () => {
    const { id } = await member();
    await db.update(missions).set({ active: false }).where(eq(missions.id, "daily.runs-3"));
    for (let i = 0; i < 3; i++) expect((await react(id, 200, MONDAY + (i + 1) * HOUR)).missions).toEqual([]);
    expect(await status(id, MONDAY + 5 * HOUR)).not.toHaveProperty(["daily.runs-3"]);
    await db.update(missions).set({ active: true }).where(eq(missions.id, "daily.runs-3"));
  });
});

describe("기록 취소", () => {
  const bestOf = async (userId: string) => (await db.select().from(gameBests).where(eq(gameBests.userId, userId)))[0]?.score;

  it("남은 판에서 최고 기록을 다시 고르고, 보상을 회수하고, 감사 기록을 남긴다", async () => {
    const { id } = await member();
    await react(id, 300, MONDAY + HOUR);
    const cheat = await react(id, 120, MONDAY + 2 * HOUR);
    expect(await bestOf(id)).toBe(120);
    expect(await revokeRun(db, cheat.runId, { actorId: null, reason: "매크로" })).toEqual({ reward: 6, collected: 6, wasBest: true, lostAchievements: [] });
    expect(await bestOf(id)).toBe(300);
    expect(await getBalance(db, id)).toBe(4);
    expect((await getMissions(db, id, new Date(MONDAY + 3 * HOUR))).find((m) => m.id === "daily.runs-3")!.progress).toBe(1);
    expect(await db.select().from(auditLogs).where(eq(auditLogs.targetId, cheat.runId))).toMatchObject([{ action: "run.revoke", detail: { reason: "매크로", collected: 6 } }]);
    await expect(revokeRun(db, cheat.runId, { actorId: null, reason: "다시" })).rejects.toThrow("취소할 수 있는");
  });

  it("이미 쓴 포인트는 가진 만큼만 회수하고, 하나뿐인 기록이면 최고 기록이 사라진다", async () => {
    const { id } = await member();
    const only = await react(id, 200, MONDAY + HOUR);
    await applyPoints(db, { userId: id, amount: -4, reason: "admin_adjust", idempotencyKey: `admin:spent-${id}` });
    expect(await revokeRun(db, only.runId, { actorId: null, reason: "매크로" })).toMatchObject({ reward: 6, collected: 2 });
    expect(await getBalance(db, id)).toBe(0);
    expect(await bestOf(id)).toBeUndefined();
    expect((await db.select().from(gameRuns).where(eq(gameRuns.id, only.runId)))[0]).toMatchObject({ status: "revoked", rejectReason: "매크로" });
  });

  it("모든 처리 뒤에도 원장이 맞는다", async () => {
    expect((await auditPoints(db)).problems).toEqual([]);
  });
});
