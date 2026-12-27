import { beast } from "../beasts";
import { hat } from "../gear";
import { held } from "../held";
import { arc, wheel } from "../wings";
import { band, bloom, dome, ellipse, GOLD, heart, heldArt, INK, isBack, isSide, pack, star, Z, type Piece, type Point } from "./kit";

// 이벤트에서만 받는 기념품. 상점이나 상자에서는 나오지 않는다. 어느 이벤트에서 주는지는 modules/events/catalog.ts에 있다.

const sunrise = hat("hat.first-sunrise", (b) => {
  const s = isSide(b), x = s ? 22 : 24, z = Z.hat - 0.5;
  for (let i = 0; i < 7; i++) { const a = ((-168 + i * 26) * Math.PI) / 180, w = 0.17, r = i % 2 ? 14.6 : 19, at = (q: number, k: number): Point => [x + Math.cos(a + q) * k * (s ? 0.8 : 1), 7 + Math.sin(a + q) * k]; b.shape("head", i % 2 ? "#ffd86c" : "#ff9a54", [at(-w, 9), at(0, r), at(w, 9)], { z, cast: false }); }
  b.shape("head", "#f0502c", ellipse(x, 7, s ? 8 : 10, 9.6), { z: z + 0.1 });
  b.shape("head", "#ff8c3c", ellipse(x, 8, s ? 6 : 7.4, 7), { z: z + 0.2, cast: false });
  b.shape("head", "#ffe08c", ellipse(x, 9, s ? 3.6 : 4.6, 4.4), { z: z + 0.3, cast: false });
  band(b, "#38508c", 9.6, 3.4);
  for (const [i, u] of (s ? [17, 24, 31] : [15.6, 21.2, 26.8, 32.4]).entries()) { b.shape("head", "#f8f0e4", ellipse(u, 11.6 + (i % 2) * 0.5, 3, 1.3), { z: Z.hat + 0.3, cast: false }); b.shape("head", "#8cb4e0", ellipse(u + 1, 13.4, 2.2, 0.8), { z: Z.hat + 0.2, cast: false }); }
});

const rosette = wheel("back.opening-rosette", (put) => {
  const colors = ["#e8584c", "#ffe2a0", "#4c8cc8", "#fff6e4", "#5cae78", "#ffc24c"], n = 18, cy = 24;
  for (const [k, c] of [[-1, "#e8584c"], [1, "#4c8cc8"]] as const) put(c, [[k * 4, 14], [k * 13, 13], [k * 18, -2], [k * 14, 0.6], [k * 11, -3]], { grain: "cloth" });
  for (let i = 0; i < n; i++) { const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2, m = (a0 + a1) / 2, at = (a: number, r: number): Point => [Math.cos(a) * r, cy + Math.sin(a) * r]; put(colors[i % 6]!, [at(a0, 9), at(a0, 20), at(m, 22.6), at(a1, 20), at(a1, 9)], { lift: i % 2 ? 0.05 : -0.05 }); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; put(i % 2 ? "#fff6e4" : GOLD, arc(3.4, Math.cos(a) * 12.4, cy + Math.sin(a) * 12.4, 0, 340, 12)); }
  put("#c83c44", arc(11, 0, cy, 0, 350, 28));
  put("#ffd860", star(0, cy, 8.4, 3.8, 5, 90), { cast: false });
});

const partyCat = beast("pet.party-cat", -15, 21, { r: "#e8584c", y: "#ffd860", w: "#fffaf0", g: "#8c94ac", d: "#5c6480", k: INK, p: "#f49cac", b: "#38508c", l: "#5878b8", o: "#ffb43c" }, [
  "      y       ", "      r       ", "     rwr      ", "    rrrwr     ", "  g wrrrrr g  ", "  gg      gg  ", " ggggggggggg  ", " gdggggggdgg  ", "ggkkgggkkggg  ", "ggkwgggkwggg d", "gwwwwppwwwgg d", "wwwwkwkwwwwg g", " wwwwwwwwww dg", "  bbbyybbb  g ", " bbbyyyybbbgg ", " blbbyybbbbb  ", " bwwb  bwwb   ", "  ww    ww    ",
], [
  "      y       ", "      r       ", "     rwr      ", "    rrrwr     ", "  g wrrrrr g  ", "  gg      gg  ", " ggggggggggg  ", " gdggggggdgg  ", "ggggggggggggg ", "ggkkgggkkgggdd", "gwwwwppwwwgg d", "wwwwkwkwwwwg d", " wwwwwwwwww gg", "  bbbyybbb gg ", " bbbyyyybbbg  ", " blbbyybbbbb  ", " bwwb  bwwb   ", "  ww    ww    ",
]);

const letters = heldArt("hand.letter-basket", [
  "     hhhhh     ", "   hh     hh   ", "  h  www    h  ", " h  wwwww rr h ", " h wwrwww  rrh ", " h wrrrwwbbb h ", " hwwwrwwbbbbbh ", " hwwwwwwbyybbh ", "ccccccccccccccc", "cdcdcdcdcdcdcdc", " dcdcdcdcdcdcd ", " cdcdcdcdcdcdc ", "  cdcdcdcdcdc  ", "  dddddddddd   ",
], { h: "#8c5838", w: "#fffaf0", r: "#e8586c", b: "#7cb4dc", y: "#ffd860", c: "#e0a85c", d: "#b87840" }, 5, 5);

const cake = hat("hat.fifty-cake", (b) => {
  const s = isSide(b), x = 24, k = s ? 0.86 : 1, tier = (y0: number, y1: number, w: number, c: string, z: number) => b.shape("head", c, [[x - w * k, y0], [x + w * k, y0], [x + w * k, y1], [x, y1 + 1.6], [x - w * k, y1]], { z });
  tier(2, 12, 13, "#fff2dc", Z.hat);
  for (let i = 0; i < 7; i++) b.shape("head", "#f490a8", ellipse(x + (i - 3) * 4.1 * k, 3.6 + (i % 2) * 1.2, 2.3, 2.6), { z: Z.hat + 0.2, cast: false });
  for (let i = 0; i < 6; i++) b.shape("head", "#e8486c", ellipse(x + (i - 2.5) * 4.6 * k, 12, 1.6, 1.5), { z: Z.hat + 0.3, cast: false });
  tier(-7, 2.4, 8.4, "#ffd0dc", Z.hat + 0.4);
  for (let i = 0; i < 5; i++) b.shape("head", "#fffaf0", ellipse(x + (i - 2) * 3.8 * k, -5.8 + (i % 2), 2.1, 2.2), { z: Z.hat + 0.5, cast: false });
  // 숫자 초 50
  const five = ["###", "#  ", "## ", "  #", "## "], zero = [" ##", "# #", "# #", "# #", "## "];
  if (!s) for (const [g, gx] of (isBack(b) ? [[zero, 11], [five, 16]] : [[five, 12], [zero, 16]]) as [string[], number][]) g.forEach((row, j) => [...row].forEach((c, i) => { if (c === "#") b.dot("head", j < 2 ? "#ffe08c" : "#f0a030", gx + (isBack(b) ? 2 - i : i), -11 + j, 1, 1, Z.hat + 1); }));
  else b.dot("head", "#f0a030", 15, -11, 2, 6, Z.hat + 1);
  for (const u of s ? [16] : [12, 18]) { b.dot("head", "#ff8c3c", u, -14, 1, 2, Z.hat + 1.2); b.dot("head", "#fff0a0", u, -13, 1, 1, Z.hat + 1.3); }
});

const yut = pack("back.yut-bundle", (b, put) => {
  for (const [i, [dx, top, bottom]] of ([[-15, 4, 46], [-5.4, 0, 49], [5.4, 0, 49], [15, 4, 46]] as const).entries()) {
    const at = (y: number, w: number): Point => [24 + dx * (1 - (y - top) / 74) + w, y], side = i % 2 === 0;
    put(side ? "#f4d49c" : "#a86838", [at(top + 2, -3.4), at(top, -1.6), at(top, 1.6), at(top + 2, 3.4), at(bottom - 2, 3.2), at(bottom, 0), at(bottom - 2, -3.2)], i * 0.05, { grain: "smooth" });
    if (side) for (const y of [top + 7, top + 13, top + 30]) { put("#7c3c2c", [at(y, -2.4), at(y + 1, -2.4), at(y + 4, 2.4), at(y + 3, 2.4)], i * 0.05 + 0.02, { cast: false }); put("#7c3c2c", [at(y + 3, -2.4), at(y + 4, -2.4), at(y + 1, 2.4), at(y, 2.4)], i * 0.05 + 0.02, { cast: false }); }
  }
  put("#c83c50", [[9, 25], [39, 25], [38, 30], [10, 30]], 0.4); put("#ffd860", [[9, 27], [39, 27], [38.8, 28.4], [9.2, 28.4]], 0.45, { cast: false });
  if (isBack(b)) { for (const k of [-1, 1]) { put("#c83c50", [[24, 28], [24 + k * 9, 22], [24 + k * 10, 32]], 0.5); put("#a82c40", [[24, 29], [24 + k * 8, 45], [24 + k * 3, 43]], 0.48); } put("#ffd860", ellipse(24, 28, 2.4, 2.4), 0.6); }
});

const boppers = hat("hat.heart-boppers", (b) => {
  const s = isSide(b); band(b, "#e8486c", 8.6, 2.4);
  for (const [x, k] of (s ? [[20, -1], [28, 1]] : [[17, -1], [31, 1]]) as [number, number][]) {
    b.shape("head", "#7c2c48", [[x - 0.7, 9], [x + 0.7, 9], [x + k * 4 + 0.7, -3], [x + k * 4 - 0.7, -3]], { z: Z.hat - 0.2, cast: false });
    b.shape("head", "#f0486c", heart(x + k * 4.4, -6, 5.6), { z: Z.hat + (k > 0 ? 0.5 : 0.4), cast: false }); b.dot("head", "#ffd0dc", Math.round((x + k * 4.4) / 1.5) - 2, -7, 1, 1, Z.hat + 1); b.dot("head", "#ffd0dc", Math.round((x + k * 4.4) / 1.5) - 1, -7, 1, 1, Z.hat + 1);
  }
}, true);

const cherry = held("hand.cherry-lantern", 9, (h) => {
  h.line("#6c4438", 0, -9, 1, 20, 2.2); h.line("#6c4438", 1, 19, 8, 31, 1.8); h.line("#6c4438", 1, 16, -7, 27, 1.6); h.line("#6c4438", 6, 28, 14, 29, 1.2);
  const petal = (x: number, y: number, r: number, c: string) => { for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + x; h.put(c, ellipse(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, r * 0.56, r * 0.56), { cast: false }); } h.put("#f8d060", ellipse(x, y, r * 0.3, r * 0.3), { cast: false }); };
  for (const [x, y, r, c] of [[9, 33, 4.6, "#ffc4d8"], [-7, 28, 4.4, "#ffd8e4"], [3, 26, 3.8, "#f8a0c0"], [14, 26.6, 3.6, "#ffd8e4"], [-3, 21, 3, "#ffc4d8"], [1.6, 33, 3.4, "#fff0f4"]] as const) petal(x, y, r, c);
  h.line("#7c3c2c", 14, 23, 14, 18, 0.8, { cast: false }); h.put("#f0605c", ellipse(14, 12.6, 4.6, 5.4)); h.put("#ffe090", ellipse(14, 12.6, 2, 3.4), { cast: false }); h.put(GOLD, [[11.6, 18], [16.4, 18], [16.4, 16.8], [11.6, 16.8]], { cast: false }); h.put(GOLD, [[12, 8.2], [16, 8.2], [15.4, 7], [12.6, 7]], { cast: false }); h.line("#f0605c", 14, 7, 14, 3, 1, { cast: false });
});

const pinwheel = held("hand.pinwheel", 10, (h) => {
  h.line("#fffaf0", 0, -9, 0, 26, 1.8); for (let y = -6; y < 22; y += 6) h.line("#7cc0e8", -0.9, y, 0.9, y + 2.4, 1.2, { cast: false });
  const colors = ["#f0605c", "#ffc24c", "#5cae78", "#4c8cc8", "#a878d0"];
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + 0.3, at = (q: number, r: number): Point => [Math.cos(a + q) * r, 26 + Math.sin(a + q) * r]; h.put(colors[i]!, [at(0, 0), at(-0.1, 13.4), at(0.75, 12), at(0.95, 5)]); h.put("#fffaf0", [at(0, 0), at(0.95, 5), at(0.75, 12), at(0.62, 5)], { cast: false }); }
  h.put("#ffe490", ellipse(0, 26, 2.2, 2.2));
});

const melon = hat("hat.watermelon", (b) => {
  const s = isSide(b), z = Z.hat, dark = "#2c7844";
  dome(b, "#5cb858", { top: 0, wide: 2, y: 12.6, paint: { grain: "smooth" } });
  for (const x of s ? [17, 24, 31] : [14.4, 20, 28, 33.6]) { const k = (x - 24) / 10; b.shape("head", dark, [[24 + k * 3 - 0.6, 0.6], [24 + k * 3 + 0.6, 0.6], [x + 1.6, 5], [x + 0.6, 8], [x + 1.7, 12.6], [x - 1.4, 12.6], [x - 1.2, 8], [x - 0.6, 5]], { z: z + 0.1, cast: false }); }
  b.shape("head", "#fff4ec", [[11, 11.4], [24, 13], [37, 11.4], [37, 13.4], [24, 15.4], [11, 13.4]], { z: z + 0.3 });
  if (!isBack(b)) {
    // 한 조각 베어 낸 자리
    b.shape("head", "#fff4ec", s ? [[26, 2], [36, 5], [36, 12], [27, 12]] : [[14.6, 2.4], [33.4, 2.4], [32, 12.8], [16, 12.8]], { z: z + 0.4, cast: false }); b.shape("head", "#f0505c", s ? [[27, 3.4], [35, 6], [35, 11], [28, 11]] : [[16.6, 4], [31.4, 4], [30.4, 11.4], [17.6, 11.4]], { z: z + 0.5, cast: false });
    for (const [x, y] of s ? [[19, 4], [21, 5]] : [[13, 4], [16, 5], [19, 4]]) b.dot("head", INK, x!, y!, 1, 1, z + 0.6);
  }
  b.shape("head", "#7c9c3c", [[23, 1], [25, 1], [26.6, -5], [30, -6], [29, -7.4], [24.6, -6.6]], { z: z - 0.1, cast: false }); b.shape("head", "#5cb858", [[25, -2], [31, -4], [33, 0], [28, 1.4]], { z: z + 0.2, cast: false });
});

const songpyeon = beast("pet.songpyeon", -15, 24, { w: "#fffaf0", s: "#e0d8cc", p: "#f8b0c0", q: "#d87c94", g: "#9ccc84", e: "#6c9c5c", k: INK, r: "#f08090", c: "#d8a860", d: "#a87440", n: "#4c7c48" }, [
  "     wwwww     ", "   wwwwwwwww   ", "  wwkwwwkwwww  ", "  wwwwkwwwwws  ", " wrwwwwwwrwwss ", " sswwwwwwwsss  ", "  pppp ss gggg ", " ppppppp gggggg", "ppkppkpp gkggkg", "pppkkpppqggkkge", "qqppppqqqeggggee", " nnnqqnnnneeennn", "ccccccccccccccc", "dcdcdcdcdcdcdcd", " ccccccccccccc ",
], [
  "               ", "     wwwww     ", "   wwwwwwwww   ", "  wwkwwwkwwww  ", " wrwwwkwwwrwwss", " sswwwwwwwsss  ", "  pppp ss gggg ", " ppppppp gggggg", "ppkppkpp gkggkg", "pppppppqqggggge", "qqppppqqqeggggee", " nnnqqnnnneeennn", "ccccccccccccccc", "dcdcdcdcdcdcdcd", " ccccccccccccc ",
]);

const pail = heldArt("hand.pumpkin-pail", [
  "    hhhhhh     ", "   h      h    ", "  h  p  y  h   ", "  h ppp yy h   ", " ghvvppwyywhg  ", " oooooooooooo  ", "olooooolooooood", "olokooooolkoood", "olkkkoolokkkood", "oloooookkoooood", "olkokooooookood", "olokkkkkkkkoood", " oookkookkoood ", "  ooooooooodd  ",
], { h: INK, o: "#f0843c", l: "#ffb464", d: "#c0582c", k: "#4c2430", g: "#5c9048", p: "#f490c0", y: "#ffd860", v: "#a878d0", w: "#fffaf0" }, 4, 4);

const tree = hat("hat.tiny-tree", (b) => {
  const s = isSide(b), k = s ? 0.86 : 1, x = 24;
  for (const [i, [top, bottom, w]] of ([[-2, 12.6, 14.6], [-10, 5, 11], [-17, -3.6, 7.4]] as const).entries()) {
    const edge = Array.from({ length: 9 }, (_, j): Point => [x + (w - (j * w) / 4) * k, bottom + (j % 2 ? 0 : 2.2)]);
    b.shape("head", i % 2 ? "#4c9c60" : "#3c8854", [[x, top], [x + w * k, bottom], ...edge, [x - w * k, bottom]], { z: Z.hat + i * 0.3, grain: "hair" });
    for (let j = 0; j < 4; j++) b.shape("head", "#fffaf4", ellipse(x + (j - 1.5) * w * 0.52 * k, bottom - 0.6 + (j % 2), 1.7, 1), { z: Z.hat + i * 0.3 + 0.1, cast: false });
  }
  for (const [px, py, c] of [[13, 6, "#e8584c"], [18, 5, "#ffd860"], [11, 3, "#7cc0f0"], [20, 2, "#e8584c"], [15, 1, "#7cc0f0"], [13, -2, "#ffd860"], [18, -3, "#e8584c"], [16, -7, "#ffd860"]] as const) { const u = s ? 16 + Math.round((px - 16) * 0.86) : px; b.dot("head", c, u, py, 2, 2, Z.hat + 1); b.dot("head", "#ffffff", u, py, 1, 1, Z.hat + 1.1); }
  b.shape("head", "#ffd860", star(x, -20, 5.4, 2.5), { z: Z.hat + 1.4, cast: false });
  bloom(b, "head", "#e8584c", s ? 31 : 34, 12, 2.4, Z.hat + 1.2);
});

export const KEEPSAKES: readonly Piece[] = [
  [sunrise, "첫 해돋이 머리띠", "limited"],
  [rosette, "개장 축하 꽃종이", "limited"],
  [partyCat, "고깔 쓴 순찰 고양이", "limited"],
  [letters, "이웃의 편지 바구니", "limited"],
  [cake, "쉰 번째 날의 케이크", "limited"],
  [yut, "등에 멘 큰 윷가락", "limited"],
  [boppers, "하트 더듬이 머리띠", "limited"],
  [cherry, "꽃등 단 벚나무 가지", "limited"],
  [pinwheel, "오색 바람개비", "limited"],
  [melon, "수박 한 통 모자", "limited"],
  [songpyeon, "송편 삼형제", "limited"],
  [pail, "호박 사탕 바구니", "limited"],
  [tree, "머리에 심은 성탄 나무", "limited"],
];
