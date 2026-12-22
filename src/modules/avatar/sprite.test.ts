import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ITEMS, lookFromItems } from "./catalog";
import { BACKDROPS } from "./backdrops";
import * as parts from "./parts";
import * as shopParts from "./shop-parts";
import { FACINGS, FRAME_COUNT, FRAME_H, FRAME_W, LAYER_ORDER, sortLayers, type DrawnPart } from "./sprite";

const all = [...Object.values(parts), ...Object.values(shopParts)].filter((p): p is DrawnPart => "draw" in p);

describe("아바타 레이어", () => {
  it("넘긴 순서와 상관없이 정해진 순서로 쌓는다", () => {
    const sorted = sortLayers([...lookFromItems(["hair.short-chestnut", "face.calm", "hat.patrol", "shoes.boots", "outfit.patrol"])]).map((p) => LAYER_ORDER.indexOf(p.slot));
    expect(sorted).toEqual([...sorted].sort((a, b) => a - b));
  });

  it("한 칸에 두 파츠를 겹칠 수 없다", () => {
    expect(() => sortLayers([parts.wheatBob, parts.inkBob])).toThrow("hair");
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

  it.each(all.map((p) => [p.id, p] as const))("%s는 모든 방향에서 프레임 안에 그려진다", (_, part) => {
    for (const facing of FACINGS) {
      const rect = (_a: unknown, _c: string, x: number, y: number, w: number, h: number) => {
        expect(x).toBeGreaterThanOrEqual(0);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(x + w).toBeLessThanOrEqual(FRAME_W);
        expect(y + h).toBeLessThanOrEqual(FRAME_H);
      };
      for (const hatted of [false, true]) part.draw({ facing, hatted, rect, round: rect });
    }
  });
});
