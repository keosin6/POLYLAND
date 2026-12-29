import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Db } from "@/db";
import { avatarEquips, gameBests, gameRuns, games, items, userItems } from "@/db/schema";
import { core2048, slide } from "@/games/2048/core";
import { findGame, GAME_CATALOG, rewardFor } from "@/games/catalog";
import type { MineState, MineView } from "@/games/minesweeper/core";
import { fishingCore } from "@/games/fishing/core";
import { reactionCore } from "@/games/reaction/core";
import { findItem } from "@/modules/avatar/catalog";
import { lookPerk, MOST_PERK } from "@/modules/avatar/perks";
import { setLook, THEME_SETS } from "@/modules/avatar/sets";
import { applyInput, finishRun, getBests, getRecentRuns, getRewardToday, getSuggestedGame, startRun, syncRun } from "@/modules/runs/runs";
import { auditPoints } from "@/modules/points/audit";
import { getPointHistory } from "@/modules/points/history";
import { getBalance } from "@/modules/points/ledger";
import { createTestDb, createUser } from "./helpers";

const T0 = new Date("2027-01-10T00:00:00Z");
const at = (ms: number) => new Date(T0.getTime() + ms);
let db: Db;
let close: () => Promise<void>;

beforeAll(async () => {
  ({ db, close } = await createTestDb());
  await db.insert(games).values(GAME_CATALOG.map(({ id, title, scoreOrder }) => ({ id, title, scoreOrder })));
});
afterAll(() => close());

const newUser = async () => (await createUser(db)).id;
const row = async (runId: string) => (await db.select().from(gameRuns).where(eq(gameRuns.id, runId)))[0]!;

function play2048(seed: string, moves: number) {
  let state = core2048.init(seed, "default");
  const events: { tick: number; input: unknown }[] = [];
  while (events.length < moves && !core2048.result(state).over) {
    const input = (["left", "down", "right", "up"] as const).find((d) => slide(state.board, d).moved)!;
    state = core2048.apply(state, input);
    events.push({ tick: 0, input });
  }
  if (!core2048.result(state).over) events.push({ tick: 0, input: "end" });
  return { log: { events, endTick: 0 }, score: state.score };
}

async function react(userId: string, time: number, start: number) {
  const run = await startRun(db, userId, "reaction", "default", at(start));
  const log = { events: Array.from({ length: 5 }, () => ({ tick: 0, input: time })), endTick: 0 };
  return finishRun(db, userId, run.runId, log, at(start + 60_000));
}

describe("귀한 코디의 덤", () => {
  const wear = async (user: string, ids: readonly string[]) => { for (const id of ids) { await db.insert(userItems).values({ userId: user, itemId: id, source: "box" }).onConflictDoNothing(); await db.insert(avatarEquips).values({ userId: user, slot: findItem(id)!.slot, itemId: id }); } };
  const pieces = setLook(THEME_SETS.find((s) => s.id === "lunar-empress")!);
  beforeAll(async () => { await db.insert(items).values(pieces.map((id) => { const { slot, name, rarity } = findItem(id)!; return { id, slot, name, rarity }; })); });

  it("입고 있는 만큼 더 받고, 하루 상한은 덤을 빼고 센다", async () => {
    const plain = await newUser(), fancy = await newUser(); await wear(fancy, pieces);
    expect(lookPerk(pieces)).toBe(MOST_PERK);
    const without: Awaited<ReturnType<typeof react>>[] = [], withPerk: typeof without = [];
    for (let i = 0; i < 7; i++) { without.push(await react(plain, 250, i * 61_000)); withPerk.push(await react(fancy, 250, i * 61_000)); }
    const pay = (rs: typeof without) => rs.map((r) => r.status === "verified" && [r.reward, r.bonus, r.capped]);
    expect(pay(without)).toEqual([...Array(5).fill([6, 0, false]), [0, 0, true], [0, 0, true]]);
    // 6포인트의 30%는 1.8이라 2포인트로 올린다. 상한을 채운 뒤에는 덤도 없다.
    expect(pay(withPerk)).toEqual([...Array(5).fill([8, 2, false]), [0, 0, true], [0, 0, true]]);
    expect(await getRewardToday(db, fancy, "reaction", at(8 * 61_000))).toBe(30);
    expect(await getBalance(db, fancy) - (await getBalance(db, plain))).toBe(10);
    expect((await auditPoints(db)).problems).toEqual([]);
  });

  it("끝난 판을 다시 보내도 처음 받은 값 그대로다", async () => {
    const user = await newUser(); await wear(user, pieces.slice(0, 1));
    const run = await startRun(db, user, "reaction", "default", T0), log = { events: Array.from({ length: 5 }, () => ({ tick: 0, input: 250 })), endTick: 0 };
    const first = await finishRun(db, user, run.runId, log, at(60_000)); expect(first).toMatchObject({ reward: 7, bonus: 1 });
    await db.delete(avatarEquips).where(eq(avatarEquips.userId, user));
    expect(await finishRun(db, user, run.runId, log, at(61_000))).toMatchObject({ reward: 7, bonus: 1 }); expect(await row(run.runId)).toMatchObject({ reward: 7, bonus: 1 });
  });

  it("덤은 보상보다 클 수 없다", async () => {
    const user = await newUser(), run = await startRun(db, user, "reaction", "default", T0);
    await expect(db.update(gameRuns).set({ bonus: 5 }).where(eq(gameRuns.id, run.runId))).rejects.toThrow();
  });
});

describe("다시 계산하는 게임", () => {
  it("한 마리도 못 잡은 낚시는 거부가 아니라 기록 없는 판이 된다", async () => {
    const user = await newUser();
    const run = await startRun(db, user, "fishing", "default", T0);
    let state = fishingCore.init(run.seed!, "default"), tick = 0;
    const events: { tick: number; input: unknown }[] = [];
    for (; !fishingCore.result(state).over; tick++) {
      if (state.phase === "idle" || state.phase === "wait") { state = fishingCore.apply(state, "down"); events.push({ tick, input: "down" }); }
      if (!fishingCore.result(state).over) state = fishingCore.tick!(state);
    }
    const log = { events, endTick: tick };
    expect(await finishRun(db, user, run.runId, log, at(600_000))).toEqual({ status: "failed" });
    expect(await finishRun(db, user, run.runId, log, at(601_000))).toEqual({ status: "failed" });
    expect(await row(run.runId)).toMatchObject({ status: "failed", rejectReason: null, reward: 0 });
  });

  it("서버가 계산한 점수를 기록하고, 다시 내도 결과가 같다", async () => {
    const user = await newUser();
    const run = await startRun(db, user, "2048", "default", T0);
    const { log, score } = play2048(run.seed!, 60);
    expect(await finishRun(db, user, run.runId, log, at(60_000))).toEqual({ status: "verified", score, isBest: true, previousBest: null, reward: rewardFor(findGame("2048")!, "default", score), bonus: 0, capped: false, missions: [], achievements: [] });
    expect(await finishRun(db, user, run.runId, { events: [], endTick: 0 }, at(61_000))).toMatchObject({ status: "verified", score });
    expect(await getRecentRuns(db, user, 5)).toHaveLength(1);
  });

  it.each([
    ["다른 시드로 둔 기록", (seed: string) => play2048(`${seed}x`, 200).log, 600_000, "illegal_input"],
    ["끝나지 않은 판", (seed: string) => ({ events: play2048(seed, 5).log.events.slice(0, 5), endTick: 0 }), 600_000, "not_finished"],
    ["사람보다 빠른 판", (seed: string) => play2048(seed, 100).log, 500, "too_fast"],
  ])("%s은 거부하고 최고 기록에 넣지 않는다", async (_, makeLog, elapsed, reason) => {
    const user = await newUser();
    const run = await startRun(db, user, "2048", "default", T0);
    expect(await finishRun(db, user, run.runId, makeLog(run.seed!), at(elapsed))).toEqual({ status: "rejected" });
    expect(await row(run.runId)).toMatchObject({ status: "rejected", score: null, rejectReason: reason });
    expect(await getBests(db, user)).toEqual([]);
  });

  it("짧을수록 좋은 게임은 더 작은 값만 최고 기록이 된다", async () => {
    const user = await newUser();
    expect(await react(user, 300, 0)).toMatchObject({ isBest: true, previousBest: null });
    expect(await react(user, 350, 100_000)).toMatchObject({ isBest: false, previousBest: 300 });
    expect(await react(user, 250, 200_000)).toMatchObject({ isBest: true, previousBest: 300 });
    expect(await getBests(db, user)).toEqual([{ gameId: "reaction", mode: "default", score: 250 }]);
  });

  it("불이 켜지기를 기다리지 않은 반응속도는 거부한다", async () => {
    const user = await newUser();
    const run = await startRun(db, user, "reaction", "default", T0);
    const wait = reactionCore.init(run.seed!, "default").delays.reduce((a, b) => a + b);
    const log = { events: Array.from({ length: 5 }, () => ({ tick: 0, input: 150 })), endTick: 0 };
    expect(await finishRun(db, user, run.runId, log, at(wait))).toEqual({ status: "rejected" });
  });
});

describe("포인트 보상", () => {
  it("하루 상한까지만 지급하고, 한국 시간 0시가 지나면 다시 지급한다", async () => {
    const user = await newUser();
    // T0는 한국 시간 오전 9시. 한 판에 6포인트, 하루 30포인트.
    const rewards = [];
    for (let i = 0; i < 7; i++) rewards.push(await react(user, 200, i * 100_000));
    expect(rewards.map((r) => r.status === "verified" && [r.reward, r.capped])).toEqual([...Array(5).fill([6, false]), [0, true], [0, true]]);
    expect(await getBalance(db, user)).toBe(30);
    expect(await getRewardToday(db, user, "reaction", at(15 * 3_600_000 - 1))).toBe(30);
    expect(await react(user, 200, 15 * 3_600_000)).toMatchObject({ reward: 6, capped: false });
    expect(await getPointHistory(db, user, 1)).toMatchObject([{ amount: 6, balanceAfter: 36, gameId: "reaction" }]);
    expect((await auditPoints(db)).problems).toEqual([]);
  });

  it("거부된 판은 보상하지 않는다", async () => {
    const user = await newUser();
    const run = await startRun(db, user, "2048", "default", T0);
    await finishRun(db, user, run.runId, play2048("다른 시드", 200).log, at(600_000));
    expect(await getBalance(db, user)).toBe(0);
  });
});

describe("서버가 진행하는 게임", () => {
  const minesOf = async (runId: string) => ((await row(runId)).evidence as { state: MineState }).state.mines!;

  it("시드와 지뢰를 숨기고, 첫 칸부터 마지막 칸까지의 시간을 기록한다", async () => {
    const user = await newUser();
    const run = await startRun(db, user, "minesweeper", "easy", T0);
    expect(run.seed).toBeNull();
    expect(JSON.stringify(run)).not.toContain((await row(run.runId)).seed);

    let step = await applyInput(db, user, run.runId, { cells: [40] }, at(10_000));
    const mines = await minesOf(run.runId);
    expect(JSON.stringify(step)).not.toContain("rng");
    for (let i = 0; i < 81 && !step.result; i++) {
      if (mines.includes(i) || (step.view as MineView).cells[i] !== "#") continue;
      step = await applyInput(db, user, run.runId, { cells: [i] }, at(22_345));
    }
    expect(step.result).toMatchObject({ status: "verified", score: 12_345, isBest: true });
  });

  it("지뢰를 밟으면 기록이 남지 않고 더 진행할 수 없다", async () => {
    const user = await newUser();
    const run = await startRun(db, user, "minesweeper", "easy", T0);
    await applyInput(db, user, run.runId, { cells: [40] }, at(1000));
    const [mine] = await minesOf(run.runId);
    expect((await applyInput(db, user, run.runId, { cells: [mine] }, at(2000))).result).toEqual({ status: "failed" });
    await expect(applyInput(db, user, run.runId, { cells: [0] }, at(3000))).rejects.toMatchObject({ code: "ended" });
    expect(await db.select().from(gameBests).where(eq(gameBests.userId, user))).toHaveLength(0);
  });

  it("답을 받지 못한 입력이 적용되었는지 다시 알 수 있다", async () => {
    const user = await newUser(), run = await startRun(db, user, "minesweeper", "easy", T0);
    expect(await syncRun(db, user, run.runId, at(500))).toMatchObject({ inputs: 0, result: null });
    const reply = await applyInput(db, user, run.runId, { cells: [40] }, at(1000));
    expect(reply.inputs).toBe(1);
    expect(await syncRun(db, user, run.runId, at(1500))).toEqual(reply);
    const [mine] = await minesOf(run.runId), end = await applyInput(db, user, run.runId, { cells: [mine] }, at(2000));
    expect(await syncRun(db, user, run.runId, at(2500))).toEqual(end);
    await expect(syncRun(db, await newUser(), run.runId, at(2500))).rejects.toMatchObject({ code: "not_found" });
  });

  it("점수를 직접 제출하거나 잘못된 입력을 보낼 수 없다", async () => {
    const user = await newUser();
    const run = await startRun(db, user, "minesweeper", "easy", T0);
    await expect(finishRun(db, user, run.runId, { events: [], endTick: 0 }, at(1000))).rejects.toMatchObject({ code: "illegal_input" });
    await expect(applyInput(db, user, run.runId, { cells: [81] }, at(1000))).rejects.toMatchObject({ code: "illegal_input" });
    expect((await row(run.runId)).status).toBe("active");
  });
});

describe("판의 생명주기", () => {
  it("남의 판은 건드릴 수 없다", async () => {
    const [owner, other] = [await newUser(), await newUser()];
    const run = await startRun(db, owner, "minesweeper", "easy", T0);
    await expect(applyInput(db, other, run.runId, { cells: [0] }, at(1000))).rejects.toMatchObject({ code: "not_found" });
  });

  it("새 판을 시작하면 이전 판은 닫히고, 오래된 판은 만료된다", async () => {
    const user = await newUser();
    const first = await startRun(db, user, "minesweeper", "easy", T0);
    const second = await startRun(db, user, "minesweeper", "hard", at(1000));
    await expect(applyInput(db, user, first.runId, { cells: [0] }, at(2000))).rejects.toMatchObject({ code: "ended" });
    await expect(applyInput(db, user, second.runId, { cells: [0] }, at(7 * 3_600_000))).rejects.toMatchObject({ code: "ended" });
    expect((await row(first.runId)).status).toBe("abandoned");
    expect((await row(second.runId)).status).toBe("abandoned");
  });

  it("없는 게임, 준비 중인 게임, 없는 난이도, 닫은 게임은 시작할 수 없다", async () => {
    const user = await newUser();
    for (const [game, mode] of [["nope", "default"], ["unknown", "default"], ["minesweeper", "default"]] as const) {
      await expect(startRun(db, user, game, mode, T0)).rejects.toMatchObject({ code: "unknown_game" });
    }
    await db.update(games).set({ enabled: false }).where(eq(games.id, "2048"));
    await expect(startRun(db, user, "2048", "default", T0)).rejects.toMatchObject({ code: "closed" });
    await db.update(games).set({ enabled: true }).where(eq(games.id, "2048"));
  });

  it("1분에 20판까지만 시작할 수 있다", async () => {
    const user = await newUser();
    for (let i = 0; i < 20; i++) await startRun(db, user, "reaction", "default", at(i));
    await expect(startRun(db, user, "reaction", "default", at(100))).rejects.toMatchObject({ code: "too_many" });
    await startRun(db, user, "reaction", "default", at(70_000));
  });

  it("해 보지 않은 게임을 먼저 추천한다", async () => {
    const user = await newUser();
    await startRun(db, user, "2048", "default", T0);
    await startRun(db, user, "reaction", "default", at(1));
    expect((await getSuggestedGame(db, user))!.id).toBe("minesweeper");
  });
});
