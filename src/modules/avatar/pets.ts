import { ellipse } from "./shading";
import { Z, type Brush, type DrawnPart } from "./sprite";

// 함께 다니는 친구. 작아서 점을 하나씩 찍는다. 글자 하나가 점 하나고, 빈칸은 비운다.
type Palette = Readonly<Record<string, string>>;
interface Art { rows: readonly string[]; colors: Palette; x: number; y: number; z?: number }

/** 앞에서는 왼쪽, 뒤에서는 오른쪽, 옆에서는 등 뒤를 따라온다. */
function stamp(b: Brush, { rows, colors, x, y, z = Z.accessory }: Art) {
  const flip = b.facing === "back";
  rows.forEach((row, dy) => [...row].forEach((key, dx) => { if (key !== " ") b.dot("float", colors[key]!, flip ? 31 - x - dx : x + dx, y + dy, 1, 1, z); }));
}
const pet = (id: string, art: Art, extra?: (b: Brush, at: (x: number) => number) => void): DrawnPart => ({ id, slot: "pet", draw(b) { stamp(b, art); extra?.(b, (x) => (b.facing === "back" ? 31 - x : x)); } });

export const babyDragon = pet("pet.baby-dragon", {
  x: 0, y: 10, colors: { g: "#5fa88c", G: "#3f7f74", l: "#9ad8ac", y: "#f3dfa0", h: "#f0c868", r: "#d9705a", k: "#1d141c", w: "#fff8e8" },
  rows: [
    "  h  h   ",
    "  glllg  ",
    " gllllgg ",
    " gwkgwkg ",
    " glgggyyg",
    "rGggyyyG ",
    "rrGyyyGr ",
    " rGyyyGr ",
    "  GgGgG  ",
    "   G  gG ",
    "      hG ",
  ],
}, (b, at) => { b.spark("float", "#ffb070", at(8), 12, 0); });
export const wispFlame = pet("pet.wisp", {
  x: 1, y: 11, colors: { d: "#3f6fb0", b: "#6fb0dc", l: "#b6e4ee", w: "#f6fff8", k: "#1d2a4a", p: "#e8a0b0" },
  rows: ["    d  ", "  d bd ", "  bdbb ", " dbbbbd", " blllbb", "dblwwlb", "dlkwkwl", "dlpwwpl", " dlwwld", "  dbbd "],
}, (b, at) => { b.spark("float", "#d8f6ff", at(1), 9, 0); b.spark("float", "#9ad0f0", at(7), 10, 1); });
export const littleGhost = pet("pet.ghost", {
  x: 0, y: 13, colors: { w: "#f3f1f6", s: "#c9c4dc", d: "#a59fc4", k: "#2a2238", p: "#e8a9b4", r: "#b8485a" },
  rows: ["   www  ", "  wwwww ", " wwwwwws", " wkwkwws", " wkwkwws", "wpwwwpws", " wwrwwws", " wwwwwsd", "  wwwsd ", "   wsd  ", "    dd  "],
});
export const honeyPup = pet("pet.puppy", {
  x: 0, y: 28, colors: { c: "#d9a05a", d: "#a86e3c", l: "#f3d5a0", k: "#1d141c", r: "#b8433f", y: "#f2c868", w: "#fff4de" },
  rows: ["  ccccc  ", " dclllcd ", " dkclkcd ", " dllkllc ", "  lrllc d", "  rryrcdc", "  wllccc ", "  llcccc ", "  l l c c"],
});
export const snowBunny = pet("pet.bunny", {
  x: 1, y: 26, colors: { w: "#fbf6f2", s: "#d5cbdc", p: "#eaa9b4", k: "#3a2434", r: "#c4586e" },
  rows: [" ws  ws", " wp  wp", " wp  wp", " wwwwws", "wwwwwww", "wkwwkws", "pwwpwwp", " rrrrr ", " wwwwws", "wwwwwws", " ww ww "],
});
export const chubbyPenguin = pet("pet.penguin", {
  x: 0, y: 28, colors: { n: "#3a4a78", d: "#28305a", w: "#f6f2ea", s: "#d3d0dc", y: "#f0b04a", k: "#141226", p: "#f0b4b0", r: "#c8505a" },
  rows: ["  nnnnn ", " nnnnnnd", " nwwnwwd", " nkwykwd", " npyyypd", " rrrrrrr", "nnwwwwnd", "dnwwwwnd", " dwwwsd ", "  yy yy "],
});
export const starPhoenix = pet("pet.fire-chick", {
  x: 0, y: 11, colors: { r: "#c8443a", o: "#ee8a3a", y: "#f8c860", w: "#fff4cc", k: "#2a1420", b: "#a8602c" },
  rows: ["   r r   ", "   oro   ", "  oyyyo  ", " oykyko  ", " oyybyyo ", "royyyyoor", "rooyyooor", " roowooor", "  roooorr", "   b b rr", "        r"],
}, (b, at) => { b.spark("float", "#ffd070", at(1), 9, 0); b.spark("float", "#ff9a50", at(8), 13, 1); });
export const scholarOwl = pet("pet.owl", {
  x: 0, y: 12, colors: { b: "#8a5f44", d: "#5c3d38", l: "#c99a68", w: "#fbf0d6", k: "#1d141c", y: "#f0b04a", n: "#33406e", g: "#f2c868" },
  rows: ["  nnnnn  ", " nnnnnnng", "  bbbbb g", " bwwbwwb ", " bwkbkwb ", " bwwywwb ", "dblllllbd", "dbwlwlwbd", "dblwlwlbd", " dbllllb ", "  yy yy  "],
});
/** 둘레를 나는 나비 떼 */
export const butterflies = ((): DrawnPart => ({
  id: "pet.butterflies", slot: "pet",
  draw(b) {
    const one = (x: number, y: number, a: string, c: string) => { for (const [dx, dy, col] of [[0, 0, a], [1, 1, a], [0, 1, c], [2, 1, "#33242b"], [2, 2, "#33242b"], [3, 1, a], [4, 0, a], [4, 1, c], [1, 2, c], [3, 2, c]] as const) b.dot("float", col, x + dx, y + dy, 1, 1, Z.accessory); };
    const side = b.facing === "side";
    one(1, 9, "#7fb4e0", "#4a78b8"); one(side ? 3 : 26, side ? 24 : 14, "#f0b0c0", "#c8647e"); one(side ? 25 : 1, side ? 3 : 27, "#f7d880", "#d9983e");
    for (const [x, y, beat] of [[4, 14, 0], [side ? 7 : 25, 20, 1], [6, 25, 1]] as const) b.spark("float", "#fff4d0", x, y, beat);
  },
}))();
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
