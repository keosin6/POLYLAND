import { LEGS, legTube, legX } from "./body";
import { ellipse } from "./shading";
import { Z, type Brush, type DrawnPart } from "./sprite";

// 신발과 모자를 만드는 도구. 처음부터 있던 아이템의 그림은 classics.ts에 있다.
export const shoes = (id: string, color: string, sole: string, top: number, cuff?: string): DrawnPart => ({
  id,
  slot: "shoes",
  draw({ facing, shape, rect }) {
    const side = facing === "side";
    for (const leg of LEGS) {
      const z = side && leg === "legR" ? Z.legs - 3 : Z.shoes, x = legX(leg, side, 57);
      // 앞에서 보면 발목은 가늘고 발끝은 바깥으로 벌어진다.
      const [l, r] = side ? [2.2, 4.4] : leg === "legL" ? [4, 2.2] : [2.2, 4];
      shape(leg, color, [...legTube(leg, side, top, 53, 2.2, 2).slice(0, 3), [x + r, 55.4], [x + r, 58], [x - l, 58], [x - l, 55.4], ...legTube(leg, side, top, 53, 2.2, 2).slice(3)], { z });
      rect(leg, sole, Math.round(x - l), 57, l + r, 1, z);
      if (cuff) shape(leg, cuff, legTube(leg, side, top - 0.6, top + 1.6, 2.8), { z });
    }
  },
});

// ---- 모자 ----
export const hat = (id: string, draw: DrawnPart["draw"], open = false): DrawnPart => ({ id, slot: "hat", draw, open });

/** 챙이 넓은 모자의 바탕 */
export const brimmed = (b: Brush, color: string, band: string, wide: number, top: number, tip = 0) => {
  const cx = b.facing === "side" ? 23.6 : 24;
  b.shape("head", color, [[cx - 7.6, 15], [cx - 7 + tip, top + 3], [cx - 4, top], [cx + 4, top], [cx + 7, top + 3], [cx + 7.8, 15]], { grain: "cloth" });
  b.shape("head", band, [[cx - 7.8, 11.6], [cx + 7.8, 11.6], [cx + 8, 14.4], [cx - 8, 14.4]]);
  b.shape("head", color, ellipse(cx, 15.4, wide, 2.5), { grain: "cloth", lift: 0.05 });
};
export const wreath = (b: Brush, item: (x: number, y: number, i: number) => void) => (b.facing === "side" ? [[15, 15], [18.4, 13.4], [22, 12.6], [25.6, 12.8], [29, 13.8]] : [[14.6, 15.6], [17.4, 13.6], [20.6, 12.4], [24, 12], [27.4, 12.4], [30.6, 13.6], [33.4, 15.6]]).forEach(([x, y], i) => item(x!, y!, i));
