import { describe, expect, it } from "vitest";
import { boxOf, BOXES } from "@/modules/avatar/boxes";
import { findItem } from "@/modules/avatar/catalog";
import { DAILY_COUNT, DAILY_PRICES, dailyOffer, dailyPicks, dailyWindow } from "./rotation";

const NOW = new Date("2027-01-10T03:00:00Z"), none = new Set<string>();
const users = Array.from({ length: 150 }, (_, i) => `member-${i}`);

describe("오늘의 진열대", () => {
  it("상자 아이템만 정해진 개수만큼 겹치지 않게 고르고, 같은 칸은 둘까지다", () => {
    for (const user of users) {
      const picks = dailyPicks(user, NOW, none), slots = picks.map((id) => findItem(id)!.slot);
      expect(new Set(picks).size).toBe(DAILY_COUNT);
      expect(picks.every((id) => boxOf(id) && findItem(id)!.price === null)).toBe(true);
      for (const slot of slots) expect(slots.filter((s) => s === slot).length).toBeLessThanOrEqual(2);
    }
  });
  it("하루 동안 같고, 한국 시간 자정에 바뀌고, 사람마다 다르다", () => {
    const { from, until } = dailyWindow(NOW), at = (ms: number) => dailyPicks("a", new Date(ms), none);
    expect(from.toISOString()).toBe("2027-01-09T15:00:00.000Z");
    expect(at(from.getTime())).toEqual(at(until.getTime() - 1));
    expect(at(until.getTime())).not.toEqual(at(until.getTime() - 1));
    expect(new Set(users.map((u) => dailyPicks(u, NOW, none).join())).size).toBe(users.length);
  });
  it("전부터 가진 것은 빼고 채우며, 남은 것이 적으면 있는 만큼만 보인다", () => {
    const first = dailyPicks("a", NOW, none), next = dailyPicks("a", NOW, new Set([first[0]!]));
    expect(next).toHaveLength(DAILY_COUNT);
    expect(next).not.toContain(first[0]);
    const all = BOXES.flatMap((b) => b.items);
    expect(dailyPicks("a", NOW, new Set(all.slice(3))).sort()).toEqual(all.slice(0, 3).sort());
    expect(dailyPicks("a", NOW, new Set(all))).toEqual([]);
  });
  it("등급은 상자와 비슷한 비율로 나온다", () => {
    const all = users.flatMap((u) => dailyPicks(u, NOW, none)), share = (r: string) => all.filter((id) => findItem(id)!.rarity === r).length / all.length;
    expect(share("uncommon")).toBeGreaterThan(0.5); expect(share("uncommon")).toBeLessThan(0.7);
    expect(share("epic")).toBeGreaterThan(0.05); expect(share("epic")).toBeLessThan(0.16);
  });
});

it("할인은 가끔만 붙고, 할인해도 무작위로 나오는 상자보다 싸지 않다", () => {
  const offers = users.flatMap((u) => dailyPicks(u, NOW, none).map((id) => dailyOffer(u, NOW, id)!)), sales = offers.filter((o) => o.off);
  expect(sales.length / offers.length).toBeGreaterThan(0.14);
  expect(sales.length / offers.length).toBeLessThan(0.27);
  for (const o of offers) {
    expect(o.was).toBe(DAILY_PRICES[findItem(o.id)!.rarity]);
    expect(o.price).toBe(o.off ? Math.round((o.was * (100 - o.off)) / 1000) * 10 : o.was);
    expect(o.price).toBeGreaterThan(300);
  }
  expect(dailyOffer("a", NOW, "hat.straw")).toBeNull();
});
