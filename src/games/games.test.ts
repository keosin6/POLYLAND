import { describe, expect, it } from "vitest";
import { findGame, formatScore, GAME_CATALOG, modesOf, rewardFor } from "./catalog";
import { GAME_CORES } from "./cores";
import { nextRandom, seedState } from "./sdk/rng";
import { verifyReplay } from "./sdk/replay";
import type { GameCore } from "./sdk/types";
import { GAME_VIEWS } from "./views";

describe("게임 목록", () => {
  it("id가 겹치지 않고 URL에 쓸 수 있다", () => {
    const ids = GAME_CATALOG.map((g) => g.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z0-9-]+$/);
  });

  it("공개된 게임은 규칙과 화면이 모두 등록되어 있고, 그 반대도 같다", () => {
    const live = GAME_CATALOG.filter((g) => g.status === "live").map((g) => g.id).sort();
    expect(Object.keys(GAME_CORES).sort()).toEqual(live);
    expect(Object.keys(GAME_VIEWS).sort()).toEqual(live);
  });

  it("server 방식의 게임은 공개용 상태를 따로 만든다", () => {
    for (const g of GAME_CATALOG) {
      if (g.status === "live" && g.verification === "server") expect(GAME_CORES[g.id]?.publicView).toBeTypeOf("function");
    }
  });
});

/** 계약을 검증하기 위한 가장 작은 실시간 게임. 5틱 뒤 끝나고, 누를 때마다 난수만큼 얻는다. */
interface S { rng: number; left: number; score: number }
const sample: GameCore<S, "hit"> = {
  rulesetVersion: 1,
  init: (seed) => ({ rng: seedState(seed), left: 5, score: 0 }),
  parseInput: (raw) => {
    if (raw !== "hit") throw new Error("bad input");
    return raw;
  },
  apply: (s) => {
    const r = nextRandom(s.rng);
    return { ...s, rng: r.state, score: s.score + 1 + Math.floor(r.value * 100) };
  },
  tick: (s) => ({ ...s, left: s.left - 1 }),
  result: (s) => ({ over: s.left <= 0, score: s.score }),
};

it("live 게임은 난이도마다 보상이 있고, 좋은 기록일수록 많이 주며, 한 판이 하루 상한을 넘지 않는다", () => {
  for (const game of GAME_CATALOG.filter((g) => g.status === "live")) {
    expect(Object.keys(game.reward!.tiers).sort()).toEqual(modesOf(game).map((m) => m.id).sort());
    for (const tiers of Object.values(game.reward!.tiers)) {
      const points = tiers.map(([, p]) => p);
      expect(points).toEqual([...new Set(points)].sort((a, b) => b - a));
      expect(points[0]).toBeLessThanOrEqual(game.reward!.dailyCap);
      const bounds = tiers.map(([b]) => b ?? Infinity);
      expect(bounds).toEqual([...bounds].sort((a, b) => (game.scoreOrder === "desc" ? b - a : a - b)));
    }
  }
});

it("보상 단계의 경계 점수를 포함한다", () => {
  const [g2048, reaction] = [findGame("2048")!, findGame("reaction")!];
  expect([499, 500, 1999, 2000, 99_999].map((s) => rewardFor(g2048, "default", s))).toEqual([0, 5, 5, 12, 60]);
  expect([250, 251, 351].map((s) => rewardFor(reaction, "default", s))).toEqual([6, 4, 2]);
});

it("시간은 초로, 나머지는 단위를 붙여 보여 준다", () => {
  expect(formatScore(findGame("minesweeper")!, 12_345)).toBe("12.35초");
  expect(formatScore(findGame("reaction")!, 243)).toBe("243ms");
  expect(formatScore(findGame("2048")!, 12_340)).toBe("12,340점");
});

describe("리플레이 검증", () => {
  const limits = { maxEvents: 10, maxTicks: 100 };
  const events = [{ tick: 1, input: "hit" }, { tick: 3, input: "hit" }];
  const verify = (log: { events: { tick: number; input: unknown }[]; endTick: number }, seed = "seed") => verifyReplay(sample, seed, "default", log, limits);

  it("같은 시드와 입력은 항상 같은 점수를 낸다", () => {
    const first = verify({ events, endTick: 5 });
    expect(first.ok).toBe(true);
    expect(verify({ events, endTick: 5 })).toEqual(first);
    expect(verify({ events, endTick: 5 }, "other")).not.toEqual(first);
  });

  it("점수를 얻지 못하고 끝난 판은 조작된 판과 구별한다", () => {
    const empty: GameCore<S, "hit"> = { ...sample, result: (s) => ({ over: s.left <= 0, score: s.score, failed: !s.score }) };
    expect(verifyReplay(empty, "seed", "default", { events: [], endTick: 5 }, limits)).toEqual({ ok: false, reason: "no_score", failed: true });
  });

  it.each([
    ["끝나지 않은 판", { events, endTick: 4 }, "not_finished"],
    ["시간을 거스른 입력", { events: [...events].reverse(), endTick: 5 }, "bad_order"],
    ["끝난 뒤의 입력", { events: [{ tick: 6, input: "hit" }], endTick: 6 }, "input_after_end"],
    ["조작된 입력", { events: [{ tick: 1, input: { score: 9999 } }], endTick: 5 }, "illegal_input"],
    ["너무 긴 기록", { events: [], endTick: 101 }, "tick_limit"],
    ["너무 많은 입력", { events: Array(11).fill(events[0]), endTick: 5 }, "event_limit"],
  ])("%s은 거부한다", (_, log, reason) => {
    expect(verify(log)).toEqual({ ok: false, reason });
  });
});
