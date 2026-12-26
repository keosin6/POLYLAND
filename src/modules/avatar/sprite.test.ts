import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BACKDROPS } from "./backdrops";
import { boxOdds, BOXES, pick } from "./boxes";
import { DEFAULT_COLORS, findItem, hairColorOf, ITEMS, lookFromItems, STARTER_HAIR, withHairColor } from "./catalog";
import { parseHex, ramp } from "./shading";
import { composePixels, drawOps, DROP, FACINGS, FRAME_COUNT, FRAME_H, FRAME_W } from "./sprite";

const LOOK = ["hair.short-chestnut", "face.calm", "hat.patrol", "shoes.boots", "outfit.patrol"];
const drawn = ITEMS.flatMap((i) => (i.part && "draw" in i.part ? [[i.id, i.part] as const] : []));

describe("아바타 레이어", () => {
  it("넘긴 순서와 상관없이 같은 그림이 된다", () => {
    expect(composePixels(lookFromItems([...LOOK].reverse()))).toEqual(composePixels(lookFromItems(LOOK)));
  });

  it("한 칸에 두 파츠를 겹칠 수 없다", () => {
    expect(() => composePixels(lookFromItems(["hair.bob-ink", "hair.bob-wheat"]))).toThrow("hair");
  });

  it("일부만 그려도 전체 시트의 그 부분과 같다", () => {
    const full = composePixels(lookFromItems(LOOK)), part = composePixels(lookFromItems(LOOK), { facings: 1, frames: 2 });
    const w = FRAME_W * 2 * 4, W = FRAME_W * FRAME_COUNT * 4;
    // 마지막 열의 테두리는 옆 칸과 섞이지 않으므로 줄마다 그대로 같다.
    for (let y = 0; y < FRAME_H; y++) expect(part.subarray(y * w, y * w + w)).toEqual(full.subarray(y * W, y * W + w));
  });

  it("떠 있는 것은 숨 쉴 때 몸과 반대로 움직이고, 빛나는 점은 번갈아 켜진다", () => {
    const part = findItem("back.angel-wings")!.part!, glow = drawOps([part], DEFAULT_COLORS, "front").filter((o) => o.glow !== undefined);
    expect(new Set(glow.map((o) => o.glow))).toEqual(new Set([0, 1]));
    const data = composePixels(lookFromItems([...LOOK, "back.angel-wings"])), W = FRAME_W * FRAME_COUNT;
    const lit = (frame: number, op: (typeof glow)[number], dy: number) => { const [x, y, ...rgb] = op.pixels[0]!, i = ((y + DROP + dy) * W + frame * FRAME_W + x) * 4; return rgb.every((v, k) => data[i + k] === v); };
    for (const op of glow) { expect(lit(0, op, 0)).toBe(op.glow === 0); expect(lit(1, op, -1)).toBe(op.glow === 1); }
  });

  it("PNG 파츠는 합성 시트와 크기가 같다", () => {
    const sheets = ITEMS.flatMap(({ part }) => (part && "sheet" in part ? [part.sheet] : []));
    expect(sheets.length).toBeGreaterThan(0);
    for (const sheet of sheets) {
      const png = readFileSync(`public${sheet}`);
      expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([FRAME_W * FRAME_COUNT, FRAME_H * FACINGS.length]);
    }
  });

  it("아이템 ID는 겹치지 않고, 칸이 그림과 맞으며, 모두 그림이 있다", () => {
    expect(new Set(ITEMS.map((i) => i.id)).size).toBe(ITEMS.length);
    for (const item of ITEMS) {
      if (item.slot === "background") expect(BACKDROPS).toHaveProperty([item.id]);
      else if (item.slot === "title") expect(item.price).toBeNull();
      else expect(item.part?.slot).toBe(item.slot);
    }
  });

  it.each(drawn)("%s는 모든 방향에서 프레임 안에 그려진다", (_, part) => {
    let count = 0;
    for (const facing of FACINGS) for (const { pixels } of drawOps([part], DEFAULT_COLORS, facing)) for (const [x, y] of pixels) {
      count++;
      if (x < 0 || y + DROP < 0 || x >= FRAME_W || y >= FRAME_H) expect.fail(`${facing} (${x}, ${y})`);
    }
    expect(count).toBeGreaterThan(0);
  });
});

describe("머리색", () => {
  it("직접 정한 색이 먼저고, 없으면 머리 모양의 원래 색이다", () => {
    expect(hairColorOf(LOOK)).toBe("#7b4634");
    expect(hairColorOf(withHairColor(LOOK, "#12ab34"))).toBe("#12ab34");
    expect(withHairColor(withHairColor(LOOK, "#12ab34"), "#000000").filter((e) => e.startsWith("#"))).toEqual(["#000000"]);
    expect(withHairColor(withHairColor(LOOK, "#12ab34"), null)).toEqual(LOOK);
  });

  it("고른 색이 머리카락에 그대로 쓰인다", () => {
    const [r, g, b] = parseHex("#3264c8"), data = composePixels(lookFromItems(withHairColor(LOOK.filter((i) => i !== "hat.patrol"), "#3264c8")));
    let found = 0;
    for (let i = 0; i < data.length; i += 4) if (data[i] === r && data[i + 1] === g && data[i + 2] === b) found++;
    expect(found).toBeGreaterThan(200);
  });

  it.each(["#000000", "#ffffff", "#ff0000", "#808080"])("%s도 다섯 단계가 밝은 순서로 구분된다", (hex) => {
    const light = ramp(hex).map(([r, g, b]) => r * 0.3 + g * 0.59 + b * 0.11);
    for (let i = 1; i < light.length; i++) expect(light[i - 1]! - light[i]!).toBeGreaterThan(5);
  });

  it("기본 머리는 열두 가지고 모두 원래 색이 있다", () => {
    expect(STARTER_HAIR).toHaveLength(12);
    for (const item of ITEMS) expect(!!item.hairColor).toBe(item.slot === "hair");
  });
});

describe("랜덤 상자", () => {
  it("상자의 아이템은 상점에서 팔지 않고, 두 상자에 겹치지 않는다", () => {
    const ids = BOXES.flatMap((b) => b.items);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(findItem(id)).toMatchObject({ price: null });
  });

  it.each(BOXES.map((b) => [b.name, b] as const))("%s의 확률은 언제나 합이 1이고 가진 아이템은 빠진다", (_, box) => {
    const owned = new Set<string>();
    while (owned.size < box.items.length) {
      const odds = boxOdds(box, owned);
      expect(odds.map((o) => o.id)).toEqual(box.items.filter((id) => !owned.has(id)));
      expect(odds.reduce((sum, o) => sum + o.chance, 0)).toBeCloseTo(1, 10);
      for (const roll of [0, 0.5, 0.999999999]) expect(owned.has(pick(odds, roll))).toBe(false);
      owned.add(pick(odds, 0.37));
    }
    expect(boxOdds(box, owned)).toEqual([]);
  });

  it("처음 열 때 등급별 확률은 고급 60%, 희귀 30%, 특급 10%다", () => {
    for (const box of BOXES) {
      const sum = (rarity: string) => boxOdds(box, new Set()).filter((o) => findItem(o.id)!.rarity === rarity).reduce((n, o) => n + o.chance, 0);
      expect([sum("uncommon"), sum("rare"), sum("epic")].map((n) => Math.round(n * 100))).toEqual([60, 30, 10]);
    }
  });
});
