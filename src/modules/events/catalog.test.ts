import { describe, expect, it } from "vitest";
import { findGame } from "@/games/catalog";
import { ACHIEVEMENTS } from "@/modules/achievements/catalog";
import { boxOf } from "@/modules/avatar/boxes";
import { findItem, ITEMS } from "@/modules/avatar/catalog";
import { KEEPSAKES } from "@/modules/avatar/sets";
import { DEFAULT_OPENING, eventOf, EVENTS, prizesOf, schedule } from "./catalog";

const kst = (text: string) => new Date(`${text}+09:00`);
const phaseOf = (id: string, now: Date, opening = DEFAULT_OPENING) => schedule(opening, now).find((s) => s.event.id === id)!.phase;

describe("이벤트 목록", () => {
  it.each(EVENTS.map((e) => [e.title, e] as const))("%s: 기간 안에 모두 채울 수 있고 마지막 보상이 있다", (_, e) => {
    expect(new Set(e.missions.map((m) => m.id)).size).toBe(e.missions.length);
    expect(findItem(e.scene)?.slot).toBe("background");
    for (const m of e.missions) {
      expect(`${e.id}${m.id}`).not.toContain(":");
      expect(m.points).toBeGreaterThan(0);
      if (m.gameId) expect(findGame(m.gameId)?.status).toBe("live");
      for (const id of m.items ?? []) expect(findItem(id)?.rarity, id).toBe("limited");
      // 출석은 하루 한 번, 심부름은 하루 세 번이 끝이다.
      if (m.metric === "attend") expect(m.target).toBeLessThanOrEqual(e.days);
      if (m.metric === "errands") expect(m.target).toBeLessThanOrEqual(e.days * 3);
    }
    const total = e.missions.reduce((sum, m) => sum + m.points, 0);
    expect(total).toBeGreaterThanOrEqual(1500);
    expect(total).toBeLessThanOrEqual(3000);
    const last = e.missions.at(-1)!;
    expect([last.metric, last.target]).toEqual(["all", e.missions.length - 1]);
    expect(prizesOf(e)[0]).toBe(last.items![0]);
  });

  it("기념품은 저마다 한 이벤트에서만 받고, 상점이나 상자, 업적에서는 나오지 않는다", () => {
    const prizes = EVENTS.flatMap(prizesOf);
    expect(new Set(prizes).size).toBe(prizes.length);
    expect(new Set(EVENTS.map((e) => e.id)).size).toBe(EVENTS.length);
    for (const [part] of KEEPSAKES) expect(eventOf(part.id), part.id).toBeDefined();
    for (const id of prizes) { expect(boxOf(id)).toBeUndefined(); expect(findItem(id)!.price).toBeNull(); expect(ACHIEVEMENTS.some((a) => a.rewardItemId === id)).toBe(false); }
    // 값이 없는 한정 아이템은 모두 어느 이벤트에서든 받을 수 있어야 한다.
    for (const i of ITEMS) if (i.rarity === "limited" && i.price === null) expect(eventOf(i.id), i.id).toBeDefined();
  });
});

describe("일정", () => {
  it("한국 시간 0시에 열리고, 마지막 날이 끝나면 닫히고, 이레 동안 보상을 받을 수 있다", () => {
    expect(phaseOf("seollal-2027", kst("2027-02-04T23:59:59"))).toBe("upcoming");
    expect(phaseOf("seollal-2027", kst("2027-02-05T00:00:00"))).toBe("live");
    expect(phaseOf("seollal-2027", kst("2027-02-09T23:59:59"))).toBe("live");
    expect(phaseOf("seollal-2027", kst("2027-02-10T00:00:00"))).toBe("closing");
    expect(phaseOf("seollal-2027", kst("2027-02-17T00:00:00"))).toBe("past");
  });

  it("개장일을 바꾸면 개장 이벤트만 함께 움직인다", () => {
    const of = (opening: string) => Object.fromEntries(schedule(opening, kst("2026-12-28T12:00:00")).map((s) => [s.event.id, `${s.first}~${s.last}`]));
    expect(of("2027-01-08")).toMatchObject({ opening: "2027-01-08~2027-01-17", neighbors: "2027-01-18~2027-01-24", "fifty-days": "2027-02-26~2027-02-28", "seollal-2027": "2027-02-05~2027-02-09" });
    expect(of("2027-01-15")).toMatchObject({ opening: "2027-01-15~2027-01-24", neighbors: "2027-01-25~2027-01-31", "fifty-days": "2027-03-05~2027-03-07", "seollal-2027": "2027-02-05~2027-02-09" });
  });
});
