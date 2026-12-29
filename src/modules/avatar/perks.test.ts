import { describe, expect, it } from "vitest";
import { findItem } from "./catalog";
import { boxOdds, boxOf } from "./boxes";
import { bonusFor, lookPerk, MOST_PERK, perkOf } from "./perks";
import { setLook, setPieces, THEME_SETS } from "./sets";

const DIVINE = THEME_SETS.filter((s) => s.effect);
describe("신화 등급", () => {
  it("여섯 세트가 서로 다른 상자에 숨어 있고, 한 벌이 여덟 칸을 채운다", () => {
    expect(DIVINE).toHaveLength(6);
    expect(new Set(DIVINE.map((s) => boxOf(setPieces(s)[0]!)?.id)).size).toBe(6);
    for (const set of DIVINE) {
      const slots = setLook(set).map((id) => findItem(id)!.slot);
      expect(new Set(slots), set.name).toEqual(new Set(["outfit", "hat", "hair", "back", "hand", "shoes", "pet", "effect"]));
      expect(setPieces(set).filter((id) => findItem(id)!.rarity === "mythic"), set.name).toHaveLength(6);
    }
  });
  it("상자에서 가장 드물게 나온다", () => {
    for (const set of DIVINE) {
      const box = boxOf(set.pieces[0]![0].id)!, odds = boxOdds(box, new Set()), share = odds.filter((o) => findItem(o.id)!.rarity === "mythic").reduce((n, o) => n + o.chance, 0);
      expect(share, box.name).toBeGreaterThan(0.02); expect(share, box.name).toBeLessThan(0.035);
    }
  });
});

describe("코디 덤", () => {
  it("특급과 한정은 2%, 신화는 6%, 그 아래와 칭호는 없다", () => {
    expect(["outfit.lunar-empress", "pet.moon-hare", "shoes.lunar-slippers", "face.calm", "없는 아이템"].map(perkOf)).toEqual([6, 2, 0, 0, 0]);
    expect(perkOf("title.neighbor")).toBe(0);
  });
  it("모두 신화로 입어도 상한을 넘지 않고, 같은 것을 두 번 세지 않는다", () => {
    for (const set of DIVINE) expect(lookPerk(setLook(set))).toBe(MOST_PERK);
    expect(lookPerk(["outfit.lunar-empress", "outfit.lunar-empress"])).toBe(6);
  });
  it("받은 것이 없으면 덤도 없고, 있으면 올림한다", () => {
    const look = ["outfit.lunar-empress"]; expect([0, 1, 10, 20, 100].map((n) => bonusFor(n, look))).toEqual([0, 1, 1, 2, 6]); expect(bonusFor(50, [])).toBe(0);
  });
});
