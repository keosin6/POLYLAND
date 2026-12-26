import { handPoint } from "./hold";
import { ellipse, type Point, type Ramp } from "./shading";
import { Z, type Anchor, type DrawnPart, type Paint } from "./sprite";

/**
 * 손에 드는 것. 좌표는 점 단위로 손이 (0, 0), 바깥쪽이 +x, 위쪽이 +y다.
 * 한 번만 그리면 방향마다 맞는 손으로 옮기고, tilt만큼 바깥으로 기울여 얼굴을 가리지 않게 한다.
 */
export interface Hand {
  /** 뒤에서 본 모습인지 */
  back: boolean;
  put(color: string | Ramp, points: readonly Point[], paint?: Paint): void;
  /** 자루나 줄처럼 가는 것 */
  line(color: string, x: number, y: number, u: number, v: number, w?: number, paint?: Paint): void;
}
export const held = (id: string, tilt: number, draw: (hand: Hand) => void, { behind = false, left = false } = {}): DrawnPart => ({
  id,
  slot: "hand",
  draw(b) {
    const { facing } = b, side = facing === "side", anchor: Anchor = side || (facing === "back") !== left ? "armL" : "armR";
    // 앞뒤 모습의 팔은 합성기가 몸 쪽으로 모으므로 그만큼 벌려 둔다.
    const spread = side ? 1 : 1 / 0.84, high = (v: number) => (37 - v) * 1.5;
    const z = facing === "back" || behind ? Z.behind + 2 : Z.accessory;
    const put: Hand["put"] = (color, points, paint = {}) => b.shape(anchor, color, points.map(([x, y]) => { const [u, v] = handPoint(facing, left, tilt, x, y); return [24 + u * 1.5 * spread, high(v)] as const; }), { z, ...paint, fade: paint.fade && { ...paint.fade, from: high(9 + paint.fade.from), until: high(9 + paint.fade.until) } });
    draw({ back: facing === "back", put, line(color, x, y, u, v, w = 1.3, paint) { const d = Math.hypot(u - x, v - y), nx = (-(v - y) / d) * w * 0.5, ny = ((u - x) / d) * w * 0.5; put(color, [[x + nx, y + ny], [u + nx, v + ny], [u - nx, v - ny], [x - nx, y - ny]], paint); } });
  },
});

export const mirrored = (half: readonly Point[]): Point[] => [...half, ...half.map(([x, y]) => [-x, y] as const).reverse()];
export const gem = (h: Hand, color: string, x: number, y: number, r = 1.4) => { h.put(color, ellipse(x, y, r, r), { lift: 0.1 }); h.put("#ffffff", ellipse(x - 0.4, y + 0.5, 0.6, 0.6), { cast: false }); };
/** 양날. 왼쪽 면은 밝고 오른쪽 면은 어두우며 가운데에 홈이 있다. */
export const blade = (h: Hand, light: string, dark: string, groove: string, w: number, from: number, to: number) => {
  h.put(dark, [[-w, from], [-w, to - w * 1.8], [0, to], [w, to - w * 1.8], [w, from]]);
  h.put(light, [[-w, from], [-w, to - w * 1.8], [0, to], [0, from]], { cast: false, lift: 0.3 });
  h.line(groove, 0, from, 0, to - w * 2.6, 1, { cast: false });
};
export const grip = (h: Hand, wrap: string, metal: string, stone: string, y = -4) => { h.line(wrap, 0, y, 0, 4, 1.8); gem(h, stone, 0, y - 1, 1.5); h.put(metal, ellipse(0, y - 1, 0.5, 0.5), { cast: false }); };

export const holySword = held("hand.holy-sword", 16, (h) => {
  blade(h, "#f4f8ff", "#a8bcdc", "#5f8cc8", 2.4, 5, 35);
  grip(h, "#34508c", "#f0c868", "#6fb8e8");
  // 날개 모양 코등이
  h.put("#e6b44c", mirrored([[0, 7.6], [2.4, 6.4], [5, 8.4], [8, 8.8], [6, 6], [6.6, 4.4], [3, 3.6], [0, 3]]), { lift: 0.12 });
  gem(h, "#4f9ce0", 0, 5.4, 1.6);
});
export const emberSword = held("hand.ember-sword", 16, (h) => {
  h.put("#5a2430", [[-2.6, 4], [-3.4, 11], [-2, 14], [-3.6, 21], [-2, 25], [0.6, 34], [2, 27], [3.8, 22], [2.4, 17], [3.8, 11], [2.6, 4]]);
  h.put("#e8622c", [[-1.7, 4], [-2.2, 11], [-1, 14.4], [-2.2, 21], [-0.8, 26], [0.5, 31.6], [1.2, 26], [2.4, 21.6], [1.2, 16.6], [2.4, 11], [1.6, 4]], { cast: false, fade: { to: "#ffd260", from: 14, until: 34 } });
  h.line("#fff0b0", 0, 5, 0.2, 24, 1, { cast: false });
  grip(h, "#2c2028", "#8a5a4a", "#f58a34");
  h.put("#4a3a44", mirrored([[0, 5.8], [3, 6.4], [7, 9.6], [6, 5], [3, 3.2], [0, 2.8]]), { lift: 0.06 }); gem(h, "#f0642c", 0, 4.6);
});
export const darkGreatsword = held("hand.dark-greatsword", 18, (h) => {
  h.put("#2c2740", [[-3.4, 5], [-4.6, 9], [-3.4, 12], [-4.4, 17], [-3.2, 20], [-4, 28], [0, 39], [3.2, 30], [4.4, 25], [3.2, 21], [4.4, 15], [3.4, 12], [4.4, 8], [3.4, 5]]);
  h.put("#6a5a94", [[-3.4, 5], [-4.6, 9], [-3.4, 12], [-4.4, 17], [-3.2, 20], [-4, 28], [0, 39], [-1.4, 28], [-1.4, 5]], { cast: false, lift: 0.1 });
  for (const y of [10, 16, 22, 28]) h.put("#c86af0", [[0, y - 2], [1.1, y], [0, y + 2], [-1.1, y]], { cast: false, lift: 0.3 });
  grip(h, "#4a2c44", "#8a80a8", "#b850e0", -5);
  h.put("#514868", mirrored([[0, 7], [4, 7], [8, 11], [7.4, 5], [9, 2.6], [4, 3], [0, 2.4]]), { lift: 0.08 }); gem(h, "#d860e8", 0, 4.8, 1.7);
});
export const greatScythe = held("hand.moon-scythe", 8, (h) => {
  h.line("#5a4668", 0, -8, 0, 36, 1.7); for (const y of [-5, 2, 9, 16]) h.line("#d0a050", -1, y, 1, y, 1.4, { cast: false });
  h.put("#7f8cc0", [[2, 36], [0, 40.6], [-7, 43], [-16, 41], [-22.6, 34], [-25, 26], [-19.6, 32], [-12, 35.4], [-5, 35], [2, 32]], { fade: { to: "#b0a0e4", from: 40, until: 28 } });
  h.put("#eef3ff", [[-1, 36], [-6, 36.6], [-13, 36.4], [-20, 32.4], [-25, 26], [-19.6, 32], [-12, 35.4], [-5, 35], [0, 33.6]], { cast: false, lift: 0.4 });
  h.put("#d9a75a", [[2, 41], [4.6, 36], [2, 30.6], [-1.6, 32], [-1.6, 39]], { lift: 0.12 }); gem(h, "#8a6af0", 0.8, 36, 1.7); h.line("#8a5aa8", 1.6, 31, 4.4, 23, 1.3); h.line("#b07ac8", 1.4, 31, 1.8, 21, 1.2);
});
export const spikes = (cx: number, cy: number, n: number, r: number, q: number, turn = -90): Point[] => Array.from({ length: n * 2 }, (_, i) => { const a = ((turn + (i * 180) / n) * Math.PI) / 180, k = i % 2 ? q : r; return [cx + k * Math.cos(a), cy - k * Math.sin(a)] as const; });
export const moonStaff = held("hand.moon-staff", 8, (h) => {
  h.line("#7a5034", 0, -8, 0, 22, 1.8); h.line("#b88258", -0.4, 2, -0.4, 22, 0.8, { cast: false }); for (const y of [4, 18]) h.line("#e6b44c", -1.2, y, 1.2, y, 1.6, { cast: false });
  h.put("#f0c45c", Array.from({ length: 25 }, (_, i) => { const a = ((70 + i * 12) * Math.PI) / 180; return [7.4 * Math.cos(a), 28 + 7.4 * Math.sin(a)] as const; }).slice(0, 22).concat(Array.from({ length: 20 }, (_, i) => { const a = ((300 - i * 11) * Math.PI) / 180; return [1.8 + 5.2 * Math.cos(a), 28.6 + 5.2 * Math.sin(a)] as const; })), { lift: 0.15 });
  h.put("#4f94dc", ellipse(1.6, 28.4, 3.1, 3.1), { lift: 0.1 }); h.put("#d4f0ff", ellipse(0.6, 29.6, 1.2, 1.1), { cast: false });
  h.line("#5f7cc8", -1, 21, -4.6, 13, 1.4); h.line("#8fb0e8", 1, 21, 3.6, 14, 1.3); gem(h, "#f8dc8c", -5, 12, 1.1);
});
export const starWand = held("hand.star-wand", 14, (h) => {
  h.line("#fbf0dc", 0, -4, 0, 11, 1.7); for (const y of [-2, 2, 6]) h.line("#f090a8", -0.8, y, 0.8, y + 1.4, 1, { cast: false });
  h.put("#e8708c", [[0, 10], [-6.4, 13], [-5.4, 7.4]]); h.put("#e8708c", [[0, 10], [6.4, 13], [5.4, 7.4]]); gem(h, "#fff0c0", 0, 10, 1.2);
  h.put("#d99434", spikes(0, 17, 5, 7.6, 3.8)); h.put("#fbd45c", spikes(0, 17, 5, 6, 3), { cast: false, lift: 0.25 }); h.put("#fffbe0", spikes(-0.4, 17.4, 5, 2.6, 1.2), { cast: false });
});
export const roseBouquet = held("hand.rose-bouquet", 6, (h) => {
  h.put("#f6ead6", [[-1, -5], [-6.4, 5], [0, 7], [6.4, 5], [1, -5]], { grain: "cloth" }); h.put("#d8788c", [[-2.4, -2.4], [-5, -5], [-1, -4], [1, -4], [5, -5], [2.4, -2.4], [0, -1]]);
  for (const [x, y] of [[-7, 6], [7, 6], [-4, 12], [4.4, 12]] as const) h.put("#5f9450", ellipse(x, y, 2.3, 1.7));
  const rose = (x: number, y: number, c: string, d: string) => { h.put(c, ellipse(x, y, 2.9, 2.7)); h.put(d, [[x - 1.6, y + 0.4], [x, y + 1.6], [x + 1.6, y + 0.2], [x, y - 0.8]], { cast: false }); h.put(c, ellipse(x, y + 0.4, 0.8, 0.7), { cast: false, lift: 0.5 }); };
  rose(0, 13, "#d0405a", "#8a2440"); rose(-4.6, 9.4, "#e8788c", "#b04460"); rose(4.6, 9.4, "#f6d4cc", "#d898a0"); rose(-1.8, 6.4, "#f6d4cc", "#d898a0"); rose(3, 5.4, "#d0405a", "#8a2440");
});
const fan = (n: number, r: number, color: (i: number) => string, rim: string, rib: string) => (h: Hand) => {
  for (let i = 0; i < n; i++) { const a = ((8 + (i * 164) / n) * Math.PI) / 180, b = ((8 + ((i + 1) * 164) / n) * Math.PI) / 180, at = (q: number, k: number): Point => [q * Math.cos(k) + 3, q * Math.sin(k) - 2]; h.put(color(i), [at(3, a), at(r, a), at(r + 0.9, (a + b) / 2), at(r, b), at(3, b)], { cast: false, lift: i % 2 ? 0.12 : -0.12 }); h.put(rim, [at(r - 1.3, a), at(r, a), at(r + 0.9, (a + b) / 2), at(r, b), at(r - 1.3, b)], { cast: false }); h.line(rib, 0, 0, r * 0.62 * Math.cos(a), r * 0.62 * Math.sin(a), 0.9, { cast: false }); }
};
export const paintedFan = held("hand.painted-fan", 20, (h) => {
  fan(8, 14, () => "#c8485a", "#f0c060", "#6a2438")(h);
  for (const [x, y] of [[-6, 9], [1, 11], [7.6, 7]] as const) { for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; h.put("#fff0e8", ellipse(x + Math.cos(a) * 1.2, y + Math.sin(a) * 1.2, 0.8, 0.8), { cast: false }); } h.put("#f0b040", ellipse(x, y, 0.6, 0.6), { cast: false }); }
  h.line("#e8b04c", 0, -1, -1, -8, 1.2); gem(h, "#58a890", -1, -6, 1.1);
});
export const phoenixFan = held("hand.phoenix-fan", 20, (h) => {
  fan(9, 15, (i) => (i % 2 ? "#e8642c" : "#c83c34"), "#ffd260", "#7a2030")(h);
  for (let i = 0; i < 9; i++) { const a = ((17 + i * 18.2) * Math.PI) / 180, x = 13.4 * Math.cos(a), y = 13.4 * Math.sin(a); h.put("#ffe9a0", ellipse(x, y, 1.5, 1.5)); h.put("#3f94b8", ellipse(x, y, 0.8, 0.8), { cast: false }); }
  gem(h, "#ffd260", 0, 0, 1.6); h.line("#c83c34", 0, -1, 1, -9, 1.3);
});
export const laceParasol = held("hand.lace-parasol", 10, (h) => {
  h.line("#8a5d3c", 0, -5, 0, 32, 1.4); h.line("#e6b44c", 0, -5, 2, -6.4, 1.3);
  const y = 25, tops: Point[] = [[-15, 0], [-9, 0], [-3, 0], [3, 0], [9, 0], [15, 0]];
  for (let i = 0; i < 5; i++) { const [a, b] = [tops[i]![0], tops[i + 1]![0]]; h.put(i % 2 ? "#f3b4c0" : "#dc7c98", [[a, y], [a * 0.8, y + 6], [a * 0.36, y + 11], [0, y + 12.4], [b * 0.36, y + 11], [b * 0.8, y + 6], [b, y]], { cast: false, lift: 0.1 - Math.abs(i - 1.5) * 0.05 }); }
  for (let x = -14; x <= 14; x += 3.5) h.put("#fffaf0", ellipse(x, y - 0.4, 2, 1.7), { cast: false });
  h.put("#e6b44c", [[-1, y + 12], [0, y + 16], [1, y + 12]]); for (const x of [-7, 7]) { h.put("#d0405a", ellipse(x, y + 6.6, 1.6, 1.4)); }
}, { behind: true });
export const grimoire = held("hand.grimoire", 0, (h) => {
  h.put("#53367c", [[-10, 11], [0, 8], [10, 11], [10, -0.6], [0, -3.6], [-10, -0.6]]);
  for (const s of [-1, 1]) { h.put("#e6b44c", [[s * 10, 11], [s * 7.6, 10.4], [s * 10, 7.6]], { cast: false }); h.put("#e6b44c", [[s * 10, -0.6], [s * 7.6, -1.2], [s * 10, 2.6]], { cast: false }); h.put(s < 0 ? "#f8ecd0" : "#e8d6ac", [[s * 8.8, 12], [s * 4, 11.6], [s * 0.4, 9.4], [s * 0.4, -1.6], [s * 4, 0], [s * 8.8, 0.6]], { lift: 0.1 }); for (const y of [9, 7, 5, 3]) h.line("#a08494", s * 2, y - 0.6, s * (y === 3 ? 5 : 7.4), y + 0.4, 0.9, { cast: false }); }
  h.put("#b058d0", ellipse(-5, 6, 1.7, 1.7), { cast: false }); h.line("#c83c50", 0.4, 9, 1.4, -6.4, 1.3);
});
export const lionShield = held("hand.lion-shield", 0, (h) => {
  const rim = (k: number): Point[] => mirrored([[0, 13 * k + 1], [4 * k, 11.4 * k + 1], [9.4 * k, 12 * k + 1], [9.6 * k, 2 * k + 1], [6.4 * k, -6 * k + 1], [0, -11.4 * k + 1]]);
  h.put("#d9a448", rim(1), { lift: 0.08 });
  if (h.back) { h.put("#6a4632", rim(0.8), { cast: false }); return; }
  h.put("#2f5290", rim(0.8)); h.put("#4872b4", [[0, 11.4], [-7.4, 10.6], [-7.6, 2.6], [-5, -4], [0, -8]], { cast: false });
  h.put("#d99434", spikes(0, 2.4, 8, 5.8, 3.4)); h.put("#f8d878", ellipse(0, 2.4, 2.8, 2.8), { lift: 0.2 }); gem(h, "#d0405a", 0, 2.4, 1.3);
  for (const [x, y] of [[-8.4, 11.6], [8.4, 11.6], [0, -9]] as const) h.put("#fff0b8", ellipse(x, y, 0.8, 0.8), { cast: false });
}, { left: true });
export const silkLantern = held("hand.silk-lantern", 0, (h) => {
  h.line("#6b4433", 0, -3, 0, 11, 1.5); h.line("#6b4433", 0, 10.6, 6.4, 10.6, 1.4); h.line("#3a2430", 5.4, 10, 5.4, 6.4, 1);
  h.put("#d0404c", [[2.4, 5.6], [8.4, 5.6], [10, 2.6], [10, -0.4], [0.8, -0.4], [0.8, 2.6]], { lift: 0.14 }); h.put("#3464b0", [[0.8, -0.4], [10, -0.4], [10, -2.6], [8.4, -6], [2.4, -6], [0.8, -2.6]], { cast: false, lift: 0.08 });
  h.put("#ffe49a", ellipse(5.4, 0, 2.2, 3.4), { cast: false, lift: 0.4 }); h.line("#f0c060", 2, 6, 8.8, 6, 1.5); h.line("#f0c060", 2, -6.4, 8.8, -6.4, 1.5); h.line("#d0404c", 5.4, -7, 5.4, -11, 1.6);
});
export const crystalBow = held("hand.crystal-bow", 0, (h) => {
  // 바닥에 닿지 않게 손보다 조금 위에 든다.
  const up = (y: number) => 5 + y * 0.8;
  const limb = (s: number) => h.put("#4aa0b4", [[0, up(s * 2)], [3.4, up(s * 6)], [4.8, up(s * 12)], [2.4, up(s * 18)], [-3, up(s * 22)], [1, up(s * 16)], [2.2, up(s * 11)], [0.6, up(s * 6)], [-1.4, up(s * 2)]], { fade: { to: "#c8f4ec", from: up(s * 4), until: up(s * 22) }, lift: 0.1 });
  h.line("#eafaf4", -3, up(-21), -3, up(21), 0.9, { cast: false }); limb(1); limb(-1);
  for (const s of [-1, 1]) { h.put("#e8fcff", [[4, up(s * 9)], [8.6, up(s * 13)], [4.6, up(s * 13.4)]], { lift: 0.2 }); h.put("#8fdce4", [[2.4, up(s * 16)], [5.4, up(s * 21.4)], [0.8, up(s * 19)]], { lift: 0.2 }); }
  h.put("#e6b44c", ellipse(0.4, 5, 2.2, 3.4), { lift: 0.1 }); gem(h, "#58e0c0", 0.6, 5, 1.4);
  h.line("#b88a58", -3, 5, 13, 5, 1); h.put("#f4fcff", [[12, 7], [17, 5], [12, 3]], { lift: 0.2 });
});
export const frostSpear = held("hand.frost-spear", 12, (h) => {
  h.line("#44689c", 0, -10, 0, 24, 1.7); for (const y of [-6, 0, 6, 12]) h.line("#b8dcf4", -0.9, y, 0.9, y + 1.6, 1, { cast: false });
  h.put("#3f8cd0", [[-4, 24], [-6.4, 29], [-3, 28], [-2.8, 34], [0, 42], [2.8, 34], [3, 28], [6.4, 29], [4, 24], [0, 21]]); h.put("#c4ecff", [[-4, 24], [-6.4, 29], [-3, 28], [-2.8, 34], [0, 42], [0, 21]], { cast: false, lift: 0.3 });
  h.line("#ffffff", 0.2, 24, 0.2, 36, 0.9, { cast: false }); gem(h, "#8fe0ff", 0, 24, 1.8); h.line("#d8f0ff", 1, 21, 5, 14, 1.4); h.line("#8fc4f0", -1, 21, -3.4, 14, 1.3);
});
export const royalLance = held("hand.royal-lance", 12, (h) => {
  h.line("#8c3a44", 0, -9, 0, 10, 1.9); h.put("#e6b44c", mirrored([[0, 12], [5.6, 9], [4.6, 6], [0, 7]]), { lift: 0.15 });
  h.put("#d4d8e4", [[-3.6, 11], [0, 42], [3.6, 11]], { lift: 0.1 }); h.put("#ffffff", [[-3.6, 11], [0, 42], [-0.8, 11]], { cast: false, lift: 0.4 });
  for (const [y, w] of [[15, 3.2], [22, 2.4], [29, 1.6]] as const) h.put("#e6b44c", [[-w, y], [w, y + 1.6], [w, y + 3], [-w, y + 1.4]], { cast: false });
  h.put("#c83c50", [[1, 8], [9, 4], [7, 1.4], [10, -2.6], [2, 3]], { grain: "cloth" }); gem(h, "#4f9ce0", 0, 9, 1.5);
});
export const thunderHammer = held("hand.thunder-hammer", 12, (h) => {
  h.line("#5a3c34", 0, -6, 0, 18, 2); for (const y of [-3, 1, 5]) h.line("#c89050", -1, y, 1, y + 1.6, 1.1, { cast: false });
  h.put("#5f6c8c", [[-8.6, 16], [-8.6, 27], [-7, 28.6], [7, 28.6], [8.6, 27], [8.6, 16], [7, 14.6], [-7, 14.6]], { lift: 0.06 });
  for (const s of [-1, 1]) { h.put("#e6b44c", [[s * 8.8, 15.4], [s * 8.8, 27.6], [s * 6, 28.6], [s * 6, 14.6]], { lift: 0.15 }); }
  h.put("#8fc8ff", [[1.6, 27], [-3, 21], [0, 21], [-1.6, 16], [3.4, 22.4], [0.4, 22.4]], { cast: false, lift: 0.4 }); h.put("#e6b44c", [[-1.6, 28.6], [0, 33], [1.6, 28.6]], { lift: 0.2 });
});
export const policeBaton = held("hand.police-baton", 16, (h) => {
  h.line("#23283c", 0, -5, 0, 4, 2.4); h.put("#4a5474", [[-2.6, 3.4], [2.6, 3.4], [2.6, 5.6], [-2.6, 5.6]], { lift: 0.2 });
  h.put("#d83c34", [[-1.9, 5.6], [-1.9, 23], [0, 25], [1.9, 23], [1.9, 5.6]], { lift: 0.12, fade: { to: "#ff9a5a", from: 8, until: 26 } }); h.line("#ffe4c0", -0.8, 7, -0.8, 22, 0.9, { cast: false }); for (const y of [10, 15, 20]) h.line("#8a2030", -1.6, y, 1.6, y, 0.9, { cast: false });
});
export const spiritOrb = held("hand.spirit-orb", 0, (h) => {
  h.put("#d9a448", [[-3.4, 1.6], [3.4, 1.6], [2.2, 4.4], [-2.2, 4.4]], { lift: 0.1 });
  h.put("#3a8cc8", ellipse(0, 8.4, 4.8, 4.8), { fade: { to: "#7a5ad0", from: 9, until: 3 }, lift: 0.1 }); h.put("#c8f4ff", ellipse(-1.4, 10.4, 1.7, 1.4), { cast: false }); h.put("#8fe4f8", [[0.8, 5.4], [2.8, 7.4], [3, 9.4], [1.6, 7.4]], { cast: false });
});
/** 수갑이 달린 진압 방패 */
export const riotShield = held("hand.riot-shield", 0, (h) => {
  h.put("#2c3654", [[-8.6, 16], [-6, 18.6], [6, 18.6], [8.6, 16], [8.6, -7], [6, -9], [-6, -9], [-8.6, -7]], { lift: 0.05 });
  if (h.back) return;
  h.put("#7fa4c4", [[-6.8, 15], [-5, 16.6], [5, 16.6], [6.8, 15], [6.8, 7], [-6.8, 7]], { fade: { to: "#d4e8f0", from: 8, until: 17 } }); h.put("#f4fbff", [[-5.4, 8], [-1, 16], [1, 16], [-3.4, 8]], { cast: false });
  h.put("#e6b44c", [[-6.4, 3.6], [6.4, 3.6], [6.4, -0.6], [-6.4, -0.6]], { lift: 0.1 }); for (const x of [-4.4, -1.4, 1.6, 4.6]) h.line("#2c3654", x - 0.8, -0.4, x + 0.8, 3.4, 1.1, { cast: false }); h.put("#c4ccd8", spikes(0, -4.4, 5, 2.8, 1.3), { lift: 0.2 });
}, { left: true });
export const teaLute = held("hand.lute", 28, (h) => {
  h.line("#6a3f2c", 0, 2, 0, 22, 2.1); h.put("#8c5a38", [[-2.4, 21], [-2, 26], [2, 26], [2.4, 21]]); for (const y of [22.4, 24.6]) { h.line("#f0c868", -3.4, y, 3.4, y, 0.9); }
  h.put("#b06a38", ellipse(0, -2.6, 7.4, 6.8), { lift: 0.08 }); h.put("#d8945a", ellipse(-0.8, -2, 5.2, 4.8), { cast: false }); h.put("#4a2a24", ellipse(0, -1.6, 2, 2), { cast: false }); h.line("#f8ecc8", 0, -7, 0, 21, 0.8, { cast: false }); h.line("#5a3424", -2.4, -6.4, 2.4, -6.4, 1.4, { cast: false });
});
