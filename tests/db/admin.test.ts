import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Db } from "@/db";
import { gameRuns, games, users } from "@/db/schema";
import { GAME_CATALOG } from "@/games/catalog";
import { AdminError, changeSuspension, findMembers, getAuditLogs, getMember, getUnusualRuns, revokeRecord, setGameEnabled } from "@/modules/admin/admin";
import { setRole } from "@/modules/auth/lifecycle";
import type { Role } from "@/modules/auth/roles";
import { finishRun, getClosedGames, startRun } from "@/modules/runs/runs";
import { createTestDb, createUser } from "./helpers";

let db: Db, close: () => Promise<void>, serial = 0;
let clock = Date.now() - 5 * 86_400_000;

beforeAll(async () => {
  ({ db, close } = await createTestDb());
  await db.insert(games).values(GAME_CATALOG.map(({ id, title, scoreOrder }) => ({ id, title, scoreOrder })));
});
afterAll(() => close());

async function person(role: Role = "member") {
  const { id } = await createUser(db);
  const nickname = `대원${++serial}`;
  await db.update(users).set({ nickname, status: "active", role }).where(eq(users.id, id));
  return { id, role, nickname };
}
async function react(userId: string, time: number) {
  clock += 120_000;
  const run = await startRun(db, userId, "reaction", "default", new Date(clock - 60_000));
  expect((await finishRun(db, userId, run.runId, { events: Array.from({ length: 5 }, () => ({ tick: 0, input: time })), endTick: 0 }, new Date(clock))).status).toBe("verified");
  return run.runId;
}

describe("운영 권한", () => {
  it("자기보다 낮은 역할만 다루고, 조직원은 아무것도 할 수 없다", async () => {
    const [member, other, mod, mod2, admin] = [await person(), await person(), await person("moderator"), await person("moderator"), await person("admin")];
    const runId = await react(other.id, 300);
    for (const [actor, target] of [[member, other], [mod, mod], [mod, mod2], [mod, admin], [admin, admin]] as const) await expect(changeSuspension(db, actor, target.id, true, "시험 정지")).rejects.toBeInstanceOf(AdminError);
    await expect(revokeRecord(db, member, runId, "시험 취소")).rejects.toBeInstanceOf(AdminError);
    await expect(setGameEnabled(db, mod, "snake", false, "시험 닫기")).rejects.toBeInstanceOf(AdminError);
    expect((await getAuditLogs(db)).rows).toHaveLength(0);

    await changeSuspension(db, mod, other.id, true, "  규칙   위반 ");
    expect((await getMember(db, other.id))!.status).toBe("suspended");
    await expect(changeSuspension(db, mod, other.id, true, "또 정지")).rejects.toThrow("이미 정지된");
    await changeSuspension(db, admin, other.id, false, "풀어 줌");
    await changeSuspension(db, admin, mod2.id, true, "시험 정지");
    expect((await getAuditLogs(db, { userId: other.id })).rows.map((r) => [r.action, r.actor, r.subject, (r.detail as { reason: string }).reason])).toEqual([["user.restore", admin.nickname, other.nickname, "풀어 줌"], ["user.suspend", mod.nickname, other.nickname, "규칙 위반"]]);
  });

  it("사유가 없으면 아무 일도 하지 않는다", async () => {
    const [mod, target] = [await person("moderator"), await person()];
    for (const reason of [null, "", " 가 ", "가".repeat(201)]) await expect(changeSuspension(db, mod, target.id, true, reason)).rejects.toThrow("사유");
    expect((await getMember(db, target.id))!.status).toBe("active");
  });

  it("기록 취소는 한 번만 되고, 누가 누구의 어떤 기록을 취소했는지 남는다", async () => {
    const [mod, target] = [await person("moderator"), await person()];
    const runId = await react(target.id, 250);
    await revokeRecord(db, mod, runId, "손으로 낼 수 없는 기록");
    await expect(revokeRecord(db, mod, runId, "다시")).rejects.toThrow("취소할 수 있는 기록이 아니에요");
    const [log] = (await getAuditLogs(db, { userId: target.id })).rows;
    expect(log).toMatchObject({ action: "run.revoke", actor: mod.nickname, subject: target.nickname, gameId: "reaction", score: 250 });
  });

  it("닫은 게임은 새 판을 막고, 이미 시작한 판은 끝낼 수 있다", async () => {
    const [admin, player] = [await person("admin"), await person()];
    const now = new Date(), run = await startRun(db, player.id, "reaction", "default", new Date(now.getTime() - 60_000));
    await setGameEnabled(db, admin, "reaction", false, "점검");
    expect([...(await getClosedGames(db))]).toEqual(["reaction"]);
    await expect(startRun(db, (await person()).id, "reaction", "default", now)).rejects.toMatchObject({ code: "closed" });
    expect((await finishRun(db, player.id, run.runId, { events: Array.from({ length: 5 }, () => ({ tick: 0, input: 280 })), endTick: 0 }, now)).status).toBe("verified");
    await expect(setGameEnabled(db, admin, "reaction", false, "점검")).rejects.toThrow("이미 바뀌었거나");
    await setGameEnabled(db, admin, "reaction", true, "점검 끝");
    expect((await getClosedGames(db)).size).toBe(0);
  });

  it("역할 변경은 앞뒤 역할과 함께 남는다", async () => {
    const target = await person();
    await setRole(db, target.id, "moderator", { actorId: null, reason: "운영진 합류" });
    await expect(setRole(db, target.id, "moderator", { actorId: null, reason: "다시" })).rejects.toThrow("이미 그 역할");
    expect((await getMember(db, target.id))!.role).toBe("moderator");
    expect((await getAuditLogs(db, { userId: target.id })).rows[0]).toMatchObject({ action: "user.role", actorId: null, detail: { from: "member", to: "moderator" } });
  });
});

describe("살펴볼 기록과 검색", () => {
  it("자기 최고를 두 배 넘게 뛰어넘은 판과 갑작스러운 1위만 고른다", async () => {
    const steady = await person(), jump = await person(), newcomer = await person();
    for (let i = 0; i < 6; i++) { await react(steady.id, 420 - i * 10); await react(jump.id, 440); }
    const since = new Date(Date.now() - 14 * 86_400_000);
    const jumped = await react(jump.id, 200);
    const first = await react(newcomer.id, 130);
    const rows = await getUnusualRuns(db, since);
    expect(rows.map((r) => r.runId)).toEqual([first, jumped]);
    expect(rows[1]).toMatchObject({ nickname: jump.nickname, runs: 6, previous: 440, score: 200, role: "member" });
    expect(await getUnusualRuns(db, new Date(Date.now() + 1000))).toEqual([]);
    await db.update(gameRuns).set({ status: "revoked" }).where(eq(gameRuns.id, jumped));
    expect((await getUnusualRuns(db, since)).map((r) => r.runId)).toEqual([first]);
  });

  it("닉네임 일부로 찾고, 특수 문자는 글자 그대로 본다", async () => {
    const target = await person();
    expect((await findMembers(db, target.nickname.slice(1))).map((u) => u.id)).toContain(target.id);
    expect(await findMembers(db, "%")).toEqual([]);
    expect(await findMembers(db, "  ")).toEqual([]);
  });
});
