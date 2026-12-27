import { ellipse } from "./shading";
import { Z, type DrawnPart } from "./sprite";

/** 몸 둘레를 도는 별의 고리 */
export const starRing: DrawnPart = {
  id: "pet.star-ring", slot: "pet",
  draw(b) {
    const ring = (from: number, to: number, r: number) => Array.from({ length: 21 }, (_, i) => { const a = ((from + ((to - from) * i) / 20) * Math.PI) / 180; return [24 + r * Math.cos(a), 35.6 + r * 0.3 * Math.sin(a)] as const; });
    const band = (from: number, to: number, z: number) => b.shape("float", "#8fa8e0", [...ring(from, to, 23), ...ring(to, from, 20.4)], { z, fade: { to: "#c9a0dc", from: 30, until: 44 } });
    band(180, 360, Z.behind + 3); band(0, 180, Z.accessory);
    for (const [x, y] of [[8, 40], [36, 39.4], [44.6, 33]] as const) b.shape("float", "#f7cf62", ellipse(x, y, 2, 2), { z: Z.accessory + 1 });
    for (const [x, y, beat] of [[2, 21, 0], [12, 28, 1], [20, 29, 0], [29, 25, 1]] as const) b.spark("float", "#fffbe0", x, y, beat);
  },
};
