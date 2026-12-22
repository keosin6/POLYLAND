import { describe, expect, it } from "vitest";
import { lookFromItems } from "./catalog";
import * as parts from "./parts";
import { FACINGS, FRAME_H, FRAME_W, LAYER_ORDER, sortLayers, type AvatarPart } from "./sprite";

const all = Object.values(parts).filter((p): p is AvatarPart => "draw" in p);

describe("아바타 레이어", () => {
  it("넘긴 순서와 상관없이 정해진 순서로 쌓는다", () => {
    const sorted = sortLayers([...lookFromItems(["hair.short-chestnut", "face.calm", "hat.patrol", "shoes.boots", "outfit.patrol"])]).map((p) => LAYER_ORDER.indexOf(p.slot));
    expect(sorted).toEqual([...sorted].sort((a, b) => a - b));
  });

  it("한 칸에 두 파츠를 겹칠 수 없다", () => {
    expect(() => sortLayers([parts.wheatBob, parts.inkBob])).toThrow("hair");
  });

  it.each(all.map((p) => [p.id, p] as const))("%s는 모든 방향에서 프레임 안에 그려진다", (_, part) => {
    for (const facing of FACINGS) {
      const rect = (_a: unknown, _c: string, x: number, y: number, w: number, h: number) => {
        expect(x).toBeGreaterThanOrEqual(0);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(x + w).toBeLessThanOrEqual(FRAME_W);
        expect(y + h).toBeLessThanOrEqual(FRAME_H);
      };
      part.draw({ facing, rect, round: rect });
    }
  });
});
