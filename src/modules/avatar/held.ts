import { ellipse, type Point } from "./shading";
import { Z, type Anchor, type DrawnPart, type Paint } from "./sprite";

// 손에 드는 것. 손을 (0, 0)으로 두고 한 번만 그리면 방향마다 맞는 손으로 옮긴다.
interface Hand {
  /** 뒤에서 본 모습인지 */
  back: boolean;
  put(color: string, points: readonly Point[], paint?: Paint): void;
  /** 가느다란 자루처럼 한 점 너비로 찍는다. */
  bar(color: string, x: number, y: number, w: number, h: number): void;
  glow(color: string, x: number, y: number, beat?: 0 | 1): void;
}
const held = (id: string, draw: (hand: Hand) => void, { behind = false, left = false } = {}): DrawnPart => ({
  id,
  slot: "hand",
  draw(b) {
    const { facing } = b, side = facing === "side", flip = (facing === "back") !== left;
    const anchor: Anchor = side || flip ? "armL" : "armR";
    // 앞뒤 모습의 팔은 합성기가 몸 쪽으로 모으므로 그만큼 벌려 둔다.
    const hx = side ? 28 : 36, hy = 42, spread = side ? 1 : 1 / 0.84;
    const at = (x: number) => { const px = hx + x; return flip && !side ? 48 - px : px; }, wide = (x: number) => 24 + (x - 24) * spread;
    const z = facing === "back" || behind ? Z.behind + 2 : Z.accessory;
    draw({
      back: facing === "back",
      put(color, points, paint) { const p = points.map(([x, y]) => [wide(at(x)), hy + y] as const); b.shape(anchor, color, flip ? [...p].reverse() : p, { z, ...paint }); },
      bar(color, x, y, w, h) { const px = at(x) / 1.5; b.dot(anchor, color, Math.round(px - (flip && !side ? w / 1.5 : 0)), Math.round((hy + y) / 1.5), Math.max(1, Math.round(w / 1.5)), Math.max(1, Math.round(h / 1.5)), z); },
      glow(color, x, y, beat) { b.spark(anchor, color, Math.floor(at(x) / 1.5), Math.floor((hy + y) / 1.5), beat); },
    });
  },
});

const grip = (h: Hand, wrap: string, metal: string, gem: string) => {
  h.bar(wrap, -0.8, -2, 2, 7);
  h.put(metal, [[-5, -4.4], [5.4, -4.4], [4.4, -1.8], [-4, -1.8]]);
  h.put(gem, ellipse(0.2, 5.2, 1.5, 1.5));
};
const blade = (w: number, top: number): Point[] => [[-w, -4], [-w, top + 4], [0.2, top], [w + 0.4, top + 4], [w + 0.4, -4]];
export const holySword = held("hand.holy-sword", (h) => {
  h.put("#dfe6ef", blade(2.2, -33), { lift: 0.12 });
  h.bar("#8fa6c8", 0, -27, 1, 21);
  grip(h, "#3f5a94", "#e9b659", "#6fb0dc");
  h.glow("#ffffff", 0, -31, 0); h.glow("#fff3c4", 4, -20, 1);
});
export const emberSword = held("hand.ember-sword", (h) => {
  h.put("#d9582e", [[-3, -4], [-4.4, -13], [-2.6, -17], [-3.8, -24], [-0.8, -28], [0.6, -35], [2.6, -28], [4.6, -23], [3, -17], [4.6, -11], [3.2, -4]], { fade: { to: "#8f2a34", from: 20, until: 42 } });
  h.put("#ffd06a", [[-1, -4], [-1.6, -14], [0, -26], [1.8, -14], [1.4, -4]], { cast: false, lift: 0.2 });
  grip(h, "#33242b", "#6b4a4a", "#f0923e");
  h.glow("#ffb050", 5, -28, 0); h.glow("#ff8a3e", -4, -31, 1); h.glow("#ffe08a", 5, -15, 1);
});
export const greatScythe = held("hand.moon-scythe", (h) => {
  h.bar("#6a5676", -0.6, -36, 1.5, 50);
  h.put("#b9c6e6", [[2.6, -36], [-2, -41], [-10, -43.4], [-19, -41.4], [-25.6, -34.6], [-27, -28.6], [-20.6, -34.6], [-13, -37], [-6, -35.6], [1.6, -31.6]], { fade: { to: "#7f8fc8", from: 0, until: 14 }, lift: 0.1 });
  h.put("#d9a75a", ellipse(0.4, -34, 2, 2)); h.glow("#eef4ff", -24, -32, 0); h.glow("#cddaff", -11, -42, 1);
});
export const moonStaff = held("hand.moon-staff", (h) => {
  h.bar("#8a5d3c", -0.6, -22, 1.5, 36); h.bar("#c08a5e", -0.6, -22, 1.5, 5);
  h.put("#f0c868", [[3.8, -37], [-1.6, -36], [-5, -31.4], [-3.8, -26], [1, -22.6], [5.8, -24], [2, -25.8], [-0.4, -29], [0.4, -33]], { lift: 0.1 });
  h.put("#7fb4e0", ellipse(3.8, -30, 2.4, 2.4), { lift: 0.15 });
  h.glow("#eafaff", 3, -31); h.glow("#fff3c4", 7, -35, 0); h.glow("#bfe4ff", -5, -22, 1);
});
const star = (cx: number, cy: number, r: number): Point[] => Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5 - Math.PI / 2, k = i % 2 ? r * 0.48 : r; return [cx + k * Math.cos(a), cy + k * Math.sin(a)] as const; });
export const starWand = held("hand.star-wand", (h) => {
  h.bar("#f6ead6", -0.4, -12, 1.5, 15);
  h.put("#e88fa0", [[0, -12], [-5, -14.4], [-4.4, -9]]); h.put("#e88fa0", [[0.6, -12], [5.4, -14.4], [5, -9]]);
  h.put("#f7cf62", star(0.3, -19, 7), { lift: 0.16 });
  h.glow("#fffbe0", 0, -20); h.glow("#fff3c4", 7, -26, 0); h.glow("#ffd0dc", -6, -27, 1); h.glow("#ffe6a4", 7, -11, 1);
});
export const roseBouquet = held("hand.rose-bouquet", (h) => {
  h.put("#f6ead6", [[-1.4, 5], [-5.6, -4], [6, -4], [2, 5]], { grain: "cloth" }); h.put("#c97a8a", [[-2.4, 1], [2.8, 1], [2.4, 3], [-2, 3]]);
  for (const [x, y] of [[-6, -6], [6.4, -6], [0, -12]] as const) h.put("#6f9a5a", ellipse(x, y, 2.6, 2));
  for (const [x, y, c] of [[-3.6, -9.4, "#c43f52"], [3.8, -9.4, "#c43f52"], [0, -5.8, "#e58a98"], [-5, -4.6, "#f6d9d4"], [5.4, -4.6, "#f6d9d4"]] as const) { h.put(c, ellipse(x, y, 2.9, 2.7)); h.bar(c === "#c43f52" ? "#7f2438" : "#c0586c", x, y, 1, 1); }
});
export const paintedFan = held("hand.painted-fan", (h) => {
  const arc = (r: number): Point[] => Array.from({ length: 13 }, (_, i) => { const a = Math.PI * (1.06 + (i / 12) * 0.88); return [r * Math.cos(a), -1 + r * Math.sin(a)] as const; });
  h.put("#c8505a", [...arc(13), ...arc(4).reverse()], { grain: "cloth", fade: { to: "#f0c0a4", from: 28, until: 42 } });
  h.put("#e9b659", [...arc(13), ...arc(11.2).reverse()], { cast: false });
  for (let i = 1; i < 6; i++) { const a = Math.PI * (1.06 + (i / 6) * 0.88); h.bar("#7a2c3e", 8 * Math.cos(a), -1 + 8 * Math.sin(a), 1, 1); }
  for (const [x, y] of [[-5.4, -7.6], [1.6, -9], [6.2, -5.4]] as const) h.put("#fff3e4", ellipse(x, y, 1.6, 1.6), { cast: false });
  h.bar("#7a4a34", -0.6, -4, 1.5, 6);
});
export const laceParasol = held("hand.lace-parasol", (h) => {
  h.bar("#8a5d3c", -0.6, -30, 1.5, 32);
  const top = (x: number, y: number): Point => [x - 3.4, y];
  h.put("#d98aa0", [top(-15, -27), top(-12.6, -34), top(-6, -39), top(0, -40.4), top(6, -39), top(12, -34), top(14.6, -27), top(10, -28.6), top(5, -26), top(0, -28.6), top(-5, -26), top(-10, -28.6)], { fade: { to: "#fbe6e4", from: 4, until: 17 }, grain: "cloth" });
  for (const x of [-15, -8.4, -1.6, 5.2, 10.4]) h.put("#fffaf0", ellipse(x, -26.6, 1.8, 1.4), { cast: false });
}, { behind: true });
export const grimoire = held("hand.grimoire", (h) => {
  h.put("#5a3f7c", [[-8, -11], [0, -8.6], [8, -11], [8, -1.6], [0, 1], [-8, -1.6]]);
  h.put("#f3e6c8", [[-6.8, -11.6], [-0.4, -9.4], [-0.4, -1.4], [-6.8, -3.4]], { lift: 0.1 }); h.put("#e9d8b0", [[0.4, -9.4], [6.8, -11.6], [6.8, -3.4], [0.4, -1.4]]);
  for (const y of [-8.4, -5.4]) { h.bar("#9a7f8c", -5, y, 3, 1); h.bar("#9a7f8c", 2.4, y, 3, 1); }
  for (const [x, y, i] of [[-4, -16, 0], [2, -20, 1], [6, -15, 0], [-1, -25, 1]] as const) h.glow(i ? "#d9b8ff" : "#fff0b0", x, y, i);
});
export const lionShield = held("hand.lion-shield", (h) => {
  h.put("#d9a94e", [[-8.6, -13], [0, -15.6], [8.6, -13], [8.4, -2], [5, 5], [0, 9.4], [-5, 5], [-8.4, -2]], { lift: 0.05 });
  if (h.back) return;
  h.put("#34558c", [[-6.4, -11], [0, -13], [6.4, -11], [6.2, -2.4], [3.6, 3], [0, 6.4], [-3.6, 3], [-6.2, -2.4]], { cast: true });
  h.put("#f3d684", star(0, -4, 5.6), { lift: 0.15 });
}, { left: true });
export const silkLantern = held("hand.silk-lantern", (h) => {
  h.bar("#6b4433", -0.6, -12, 1.5, 14); h.bar("#6b4433", -0.6, -12, 6, 1.5); h.bar("#33242b", 4.6, -11, 1, 2);
  h.put("#c8434c", [[1.4, -8], [8.4, -8], [9.4, -5], [9.4, -3], [0.4, -3], [0.4, -5]], { lift: 0.12 }); h.put("#3a63a8", [[0.4, -3], [9.4, -3], [9.4, -0.6], [8.4, 2.4], [1.4, 2.4], [0.4, -0.6]], { cast: false, lift: 0.1 });
  h.bar("#ffe6a4", 3.4, -5.6, 3, 5); h.bar("#e9b659", 4.4, 2.6, 1, 5); h.glow("#fff6d0", 5, -4);
});
export const crystalBow = held("hand.crystal-bow", (h) => {
  h.put("#5fa6b8", [[-3, -25], [2, -20], [5.4, -12], [4.4, -4], [2.2, 0], [4.4, 4], [5.4, 9], [2, 15], [-3, 17], [-0.4, 12.6], [2, 8], [-0.6, 1.6], [-0.6, -2], [1.8, -12], [-0.6, -20]], { fade: { to: "#b6e4dc", from: 16, until: 60 } });
  h.bar("#e6f4ee", -3.4, -23, 1, 39); h.put("#e9b659", ellipse(1, 0, 2.2, 2.6)); h.glow("#ffffff", 4, -12, 0); h.glow("#c8fff0", 4, 8, 1);
});
