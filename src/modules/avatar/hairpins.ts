import { bow, petal, put, type Charm, type Deco } from "./salon";
import { ellipse, type Point } from "./shading";
import { Z, type Brush } from "./sprite";

/** 머리에 꽂는 장식과 머리카락으로 만든 귀와 뿔, 무늬. salon.ts의 장식과 함께 쓴다. */

/** 점 그림으로 적은 머리핀. 글자마다 색을 정하고 점은 비운다. */
const pixels = (rows: readonly string[], inks: Readonly<Record<string, string>>): Charm => (b, x, y, z) => {
  const X = Math.round(x / 1.5 - rows[0]!.length / 2), Y = Math.round(y / 1.5 - rows.length / 2);
  rows.forEach((row, j) => [...row].forEach((k, i) => { if (inks[k]) b.dot("head", inks[k], X + i, Y + j, 1, 1, z); }));
};
export const moon = (a = "#f6d36a", s = "#d09a40") => pixels([".aa.", "aa..", "as..", ".sas"], { a, s });
export const clover = pixels([".a.a.", "abaab", ".aba.", "ab.ab", "..s.."], { a: "#78b858", b: "#548c48", s: "#406c3c" });
export const leaf = (a = "#88b85c", b = "#5c8c48") => pixels(["..aa", ".aab", "aab.", "b..."], { a, b });
export const snow = pixels(["a.a.a", ".aba.", "abbba", ".aba.", "a.a.a"], { a: "#e8f6ff", b: "#9cd0f4" });
export const note = (a = "#3c3448") => pixels(["aaa", "a.a", "a.a", "aaa"], { a });
export const shell = pixels([".aaa.", "abaab", "ababa", ".aaa."], { a: "#fbd8c8", b: "#e89c94" });
export const candy = (a = "#f07c9c") => pixels(["b.aa.b", "bbawbb", "bbwabb", "b.aa.b"], { a, w: "#fff4f4", b: "#8cd4d0" });
export const strawberry = pixels(["g.g.", "aggb", "awab", "aawb", ".ab."], { a: "#e8485c", b: "#b83048", g: "#78b058", w: "#ffe8b0" });
export const bell = (a = "#f0c458") => pixels([".aa.", "ahab", "aaab", ".kk."], { a, h: "#fff0b8", b: "#c08c38", k: "#5c4030" });
export const paw = (a = "#f4a8b8") => pixels(["a.a.a", ".....", ".aaa.", ".aaa."], { a });
export const bolt = (a = "#f8dc58") => pixels(["..aa", ".aa.", "aaaa", ".aa.", "aa.."], { a });
export const egg = pixels([".www.", "wyyww", "wyyww", ".www."], { w: "#fffaf0", y: "#f4b440" });
export const crownlet = (a = "#f0c458", g = "#e0506c") => pixels(["a.a.a", "aagaa", "aaaaa"], { a, g });
export const mushroom = pixels([".rrr.", "rwrrw", "rrrwr", ".ccc.", ".ccc."], { r: "#d84c4c", w: "#fff4e8", c: "#f0dcc0" });
export const sunflower = pixels([".yy.y", "ykkyy", "ykkky", "yykky", "y.yy."], { y: "#f8c848", k: "#6c4430" });
export const ghost = pixels([".www.", "wkwkw", "wwwww", "w.w.w"], { w: "#f8f6ff", k: "#4c4460" });
export const music = pixels(["..aaa", "..a.a", "aaaaa", "aa.aa"], { a: "#5c4c80" });
export const planet = pixels([".aaa.r", "aahar.", "aarra.", ".raab.", "r.bb.."], { a: "#e8a070", h: "#ffd8a8", b: "#b86c50", r: "#f8e0a0" });
export const fish = pixels(["..aa..a", ".akaaaa", ".aaaaba", "..bb..b"], { a: "#f09060", b: "#c86440", k: "#3c2c30" });
export const pearl = (r = 1.5): Charm => (b, x, y, z) => put(b, "#fbf4ea", ellipse(x, y, r, r), z, { lift: 0.2 });
export const rose = (c = "#d8405c", r = 3): Charm => (b, x, y, z) => { put(b, c, ellipse(x, y, r, r), z); put(b, c, ellipse(x - 0.4, y - 0.4, r * 0.56, r * 0.56), z + 0.1, { lift: 0.24 }); put(b, "#5c8c4c", [[x + r * 0.5, y + r * 0.6], [x + r * 1.6, y + r * 0.7], [x + r * 0.9, y + r * 1.4]], z - 0.1); };
/** 아래로 찰랑이는 술을 단 장식 */
export const dangle = (charm: Charm, c = "#e85c50", n = 3): Charm => (b, x, y, z) => { charm(b, x, y, z); const X = Math.round(x / 1.5), Y = Math.round(y / 1.5) + 2; for (let i = 0; i < n; i++) for (let j = 0; j < 3 + (i % 2); j++) b.dot("head", j % 2 ? "#f4d88c" : c, X - Math.floor(n / 2) + i, Y + j, 1, 1, z - 0.1); };

const eachSide = (b: Brush, front: readonly [number, number], side: readonly [number, number]): readonly (readonly [number, number, number])[] => (b.facing === "side" ? [[side[0], side[1], -1]] : [[front[0], front[1], -1], [48 - front[0], front[1], 1]]);
/** 머리카락으로 세운 짐승 귀 */
export const ears = (kind: "cat" | "fox" | "bear" | "bunny" | "lop" | "mouse", inside = "#f4a8b4", tip?: string): Deco => (b) => {
  const hair = b.colors.hair, z = Z.hair + 1, seen = b.facing !== "back";
  for (const [x, y, k] of eachSide(b, kind === "lop" ? [14, 10] : [17, 10], [18.6, 10])) {
    const both = (outer: readonly Point[], inner: readonly Point[]) => { put(b, hair, outer, z, { grain: "silk", fade: tip ? { to: tip, from: 6, until: -2 } : undefined }); if (seen) put(b, inside, inner, z + 0.1, { cast: false }); };
    if (kind === "cat") both([[x - 4.2, y + 1.6], [x + k * 2, y - 8], [x + 4.2, y + 1]], [[x - 1.6, y], [x + k * 1.4, y - 5], [x + 1.8, y]]);
    if (kind === "fox") { both([[x - 4.6, y + 1.6], [x + k * 4, y - 12], [x + 4.6, y + 1]], [[x - 1.8, y], [x + k * 2.8, y - 7.6], [x + 2, y]]); if (tip) put(b, tip, [[x + k * 2 - 1.8, y - 7], [x + k * 4, y - 12.4], [x + k * 2 + 2.2, y - 7]], z + 0.2, { cast: false }); }
    if (kind === "bear" || kind === "mouse") { const r = kind === "bear" ? 3.8 : 5.4, X = x + k * (kind === "bear" ? 1 : 2.4), Y = y - r * 0.6; put(b, hair, ellipse(X, Y, r, r), z); if (seen) put(b, inside, ellipse(X, Y + 0.4, r * 0.56, r * 0.56), z + 0.1, { cast: false }); }
    if (kind === "bunny") both([[x - 2.6, y + 1], [x - 2.8 + k * 1.6, y - 9], [x + k * 3, y - 15], [x + 2.8 + k * 1.6, y - 9], [x + 2.6, y + 1]], [[x - 1, y - 1], [x - 1.2 + k * 1.6, y - 8], [x + k * 2.7, y - 12.4], [x + 1.2 + k * 1.6, y - 8], [x + 1, y - 1]]);
    if (kind === "lop") both([[x + 3, y - 2], [x + k * 4, y - 3.4], [x + k * 7, y + 4], [x + k * 6.4, y + 15], [x + k * 2.6, y + 14], [x + k * 1.4, y + 5]], [[x + k * 3.8, y + 3], [x + k * 5.4, y + 4], [x + k * 5.2, y + 12], [x + k * 3.6, y + 12]]);
  }
};
/** 머리카락을 말아 만든 뿔 */
export const horns = (kind: "ram" | "demon" | "unicorn", c?: string): Deco => (b) => {
  const color = c ?? b.colors.hair, z = Z.hair + 2;
  if (kind === "unicorn") { const x = b.facing === "side" ? 27.6 : 24, lean = b.facing === "side" ? 5 : 0; if (b.facing !== "back") { put(b, color, [[x - 2.2, 12], [x + lean, -3], [x + 2.2, 12]], z); for (const y of [9, 5.4, 2]) b.dot("head", "#fffaf0", Math.round((x + (lean * (12 - y)) / 15) / 1.5) - 1, Math.round(y / 1.5), 2, 1, z + 0.1); } return; }
  for (const [x, y, k] of eachSide(b, [15.4, 12], [19, 12])) {
    if (kind === "demon") put(b, color, [[x - 2, y], [x + k * 3, y - 5.6], [x + k * 1.6, y - 12], [x + k * 6, y - 6], [x + 2.4, y + 0.6]], z);
    else for (let i = 0; i < 8; i++) { const a = i * 0.78, r = 5 - i * 0.44; put(b, color, ellipse(x + k * (3.4 + r * Math.sin(a)) * (b.facing === "side" ? 0.7 : 1), y + 2 - r * Math.cos(a), 2.6 - i * 0.18, 2.4 - i * 0.16), z + i * 0.02, { lift: i % 2 ? 0.16 : -0.1 }); }
  }
};
/** 고리 모양으로 묶은 머리. 자리는 정수리, 양쪽, 귀 밑이다. */
export const loops = (place: "top" | "twin" | "low", r = 5, { charm, fat = 2, tall = 1.3 }: { charm?: Charm; fat?: number; tall?: number } = {}): Deco => (b) => {
  const spots: readonly (readonly [number, number])[] = place === "top" ? (b.facing === "side" ? [[19, 6.6 - r * tall]] : [[24 - r * 0.8, 6.6 - r * tall], [24 + r * 0.8, 6.6 - r * tall]]) : place === "twin" ? (b.facing === "side" ? [[17, 10]] : [[14 - r * 0.6, 10], [34 + r * 0.6, 10]]) : b.facing === "side" ? [[18.6, 24 + r]] : [[13.4 - r * 0.2, 23 + r], [34.6 + r * 0.2, 23 + r]];
  const circle = (x: number, y: number, k: number): Point[] => Array.from({ length: 19 }, (_, i) => { const a = (i / 18) * Math.PI * 2 + Math.PI / 2; return [x + (r - k) * Math.cos(a), y + (r * tall - k) * Math.sin(a)] as const; });
  for (const [x, y] of spots) { put(b, b.colors.hair, [...circle(x, y, 0), ...circle(x, y, fat).reverse()], place === "low" ? Z.hair + 1 : Z.hair - 0.6, { grain: "silk", part: x / 1.5 }); if (charm) charm(b, place === "twin" ? x + (x < 24 ? 1 : -1) * r * 0.9 : place === "top" ? (b.facing === "side" ? x : 24) : x, place === "low" ? y - r * tall : place === "top" ? 7.4 : y + 1, Z.hair + 5); }
};

const crown = (b: Brush, n: number, low = 15): readonly (readonly [number, number])[] => Array.from({ length: n }, (_, i) => { const t = i / (n - 1); return b.facing === "side" ? ([21.4 + Math.sin(t * 3) * 1, 8 + t * (low - 6)] as const) : ([24 + 9.2 * Math.cos(Math.PI * (1 + t)), low + (low - 7.4) * Math.sin(Math.PI * (1 + t))] as const); });
/** 정수리를 따라 장식을 두른다. */
export const garland = (charms: readonly Charm[], n = 7, low = 15): Deco => (b) => crown(b, b.facing === "side" ? Math.ceil(n / 2) : n, low).forEach(([x, y], i) => charms[i % charms.length]!(b, x, y, Z.hair + 5 + i * 0.01));
export const flowers = (...colors: string[]): Deco => garland(colors.map((c, i) => petal(c, i % 2 ? 2 : 2.6)), 7);
/** 이마에 늘어뜨린 사슬과 보석 */
export const circlet = (c = "#e9c060", stone = "#58a0d8"): Deco => (b) => { if (b.facing === "back") return; const z = Z.hair + 3; if (b.facing === "side") { for (let i = 0; i < 5; i++) b.dot("head", c, 16 + i, 11 + (i > 2 ? 1 : 0), 1, 1, z); return; } for (let i = 0; i < 12; i++) b.dot("head", c, 10 + i, 10 + Math.round(Math.sin((i / 11) * Math.PI) * 2), 1, 1, z); b.dot("head", stone, 15, 13, 2, 2, z + 0.1); b.dot("head", "#ffffff", 15, 13, 1, 1, z + 0.2); };
/** 머리에 두른 두건. 뒤에서 묶는다. */
export const kerchief = (c: string, dots = "#fff4e4"): Deco => (b) => {
  const z = Z.hair + 4, shape: Point[] = b.facing === "side" ? [[14.4, 16], [15, 10.6], [18.6, 7.4], [24, 7], [28.6, 9.6], [29.6, 12.6], [22, 15.4]] : [[14.6, 15], [16, 10.6], [20, 7.6], [24, 6.8], [28, 7.6], [32, 10.6], [33.4, 15], [28, 12.4], [24, 11.6], [20, 12.4]];
  put(b, c, shape, z);
  for (const [x, y] of b.facing === "side" ? [[12, 6], [15, 7], [11, 9], [17, 5]] as const : [[13, 6], [16, 5], [19, 6], [11, 8], [20, 8]] as const) b.dot("head", dots, x, y, 1, 1, z + 0.1);
  if (b.facing !== "front") bow(c, 3.4, dots)(b, b.facing === "side" ? 14.6 : 24, 16, z + 0.2);
};
/** 리본이 달린 머리띠 */
export const bowBand = (c: string, r = 4, where: "top" | "side" = "top"): Deco => (b) => { crown(b, b.facing === "side" ? 7 : 15, 15).forEach(([x, y]) => put(b, c, ellipse(x, y, 1.1, 1.1), Z.hair + 4, { cast: false })); const side = b.facing === "side"; bow(c, r)(b, side ? 21.6 : where === "top" ? 24 : b.facing === "back" ? 17 : 31, side ? 8.6 : where === "top" ? 6.8 : 9.4, Z.hair + 5); };

/** 뿌리 쪽만 다른 색 */
export const roots = (c: string, to = 14.4): Deco => (b) => { const cx = b.facing === "side" ? 23.4 : 24, arc: Point[] = Array.from({ length: 13 }, (_, i) => { const a = Math.PI * (1.12 + (i / 12) * 0.76); return [cx + 8.6 * Math.cos(a), 17.6 + 8.6 * Math.sin(a)] as const; }); put(b, c, [...arc, [cx + 7, to - 1], [cx, to - 1.6], [cx - 7, to - 1]], Z.hair + 0.6, { grain: "silk", cast: false, fade: { to: b.colors.hair, from: 8.4, until: to - 1.4 } }); };
/** 정수리에서 내려오는 색 줄. x는 앞모습 기준이다. */
export const stripes = (c: string, xs: readonly number[] = [18, 24, 30], to = 14): Deco => (b) => { for (const x of xs) { const X = b.facing === "side" ? 14 + ((x - 14) * 14) / 20 : b.facing === "back" ? 48 - x : x, end = b.facing === "back" ? to + 8 : to, lean = (X - 24) * 0.22; put(b, c, [[X - 0.9 - lean, 9.6 + Math.abs(X - 24) * 0.16], [X + 0.9 - lean, 9.6 + Math.abs(X - 24) * 0.16], [X + 1.1, end], [X - 1.1, end]], Z.hair + 0.7, { cast: false, grain: "silk" }); } };
/** 머리를 한 바퀴 두르는 색 띠 */
export const halo = (c: string, y = 13): Deco => (b) => { const cx = b.facing === "side" ? 23 : 24, line = (d: number): Point[] => Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [cx - 8.4 + t * 16.8, y + d - Math.sin(t * Math.PI) * 2.4] as const; }); put(b, c, [...line(0), ...line(2.2).reverse()], Z.hair + 0.7, { cast: false, grain: "silk" }); };
/** 콕콕 찍은 점무늬 */
export const freckled = (c: string): Deco => (b) => { for (const [x, y] of b.facing === "side" ? [[11, 9], [14, 7], [17, 8], [13, 11], [10, 13], [16, 5]] as const : [[12, 8], [15, 6], [18, 8], [20, 10], [11, 11], [16, 9], [14, 10]] as const) b.dot("head", c, x, y, 1, 1, Z.hair + 1.5); };
/** 이마에 동그랗게 만 애교머리 */
export const kissCurl = (where: "one" | "two" = "one"): Deco => (b) => { if (b.facing === "back") return; const c = b.colors.hair; for (const x of b.facing === "side" ? [19] : where === "two" ? [11, 18] : [15]) { b.dot("head", c[1]!, x, 9, 2, 1, Z.hair + 2); b.dot("head", c[2]!, x + 2, 10, 1, 2, Z.hair + 2); b.dot("head", c[3]!, x, 12, 2, 1, Z.hair + 2); b.dot("head", c[1]!, x - 1, 11, 1, 1, Z.hair + 2); } };
/** 옆에 나란히 꽂은 색색의 똑딱핀 */
export const clips = (...colors: string[]): Deco => (b) => { if (b.facing === "back") return; colors.forEach((c, i) => { b.dot("head", c, b.facing === "side" ? 15 : 20, 8 + i * 2, 3, 1, Z.hair + 6); if (i % 2) b.dot("head", "#fffaf0", b.facing === "side" ? 15 : 20, 8 + i * 2, 1, 1, Z.hair + 6.1); }); };
/** 머리카락에 엮은 리본. 어깨 앞으로 늘어진다. */
export const streamers = (c: string, to = 32): Deco => (b) => { for (const [x, , k] of eachSide(b, [14.6, 0], [20, 0])) { bow(c, 2.8)(b, x, 14, Z.hair + 5); put(b, c, [[x - 0.8, 15], [x + 0.8, 15], [x + k * 2.6 + 0.8, to - 6], [x + k * 1.4 + 1.2, to], [x + k * 1.4 - 0.4, to - 1.4], [x + k * 2.6 - 0.8, to - 6]], Z.hair + 4); } };
