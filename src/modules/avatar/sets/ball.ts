import { beast } from "../beasts";
import { hat, shoes } from "../gear";
import { held, mirrored } from "../held";
import { outfit } from "../outfits";
import { dressed, each, extra, hemline, jewel, mask, train } from "../splendor";
import { feather, plumage, wheel, wings } from "../wings";
import { both, braids, corset, cravat, cuffs, diamond, ellipse, feathered, front, gloves, GOLD, isBack, isSide, lapels, puffs, tails, tiers, Z, type ThemeSet } from "./kit";

// 예복 상자를 채우는 세트: 백조 호수의 무도회, 공작 대례
const swan: ThemeSet = { id: "swan-ball", name: "백조 호수의 무도회", pieces: [
  [outfit("outfit.swan-gown", {
    top: "#f4f8ff", sleeve: "#f4f8ff", pants: "#dce8f8", hem: 36, flare: 0, dress: true, skirt: { color: "#ecf4ff", hem: 52, flare: 8 }, dye: { main: "#f4f8ff", sub: "#a8c4ec" },
    extra(b) {
      train(b, "#f8fbff", "#a8c4ec", 8); tiers(b, ["#ffffff", "#dceafc", "#b8d0f4"], { from: 35, to: 54, flare: 8.6 }); corset(b, "#c4d8f4", "#ffffff"); feathered(b, "#ffffff", "#b8d0f4", 6, 6); gloves(b, "#ffffff"); hemline(b, "#ffffff", 8, 57, 4);
      if (front(b)) { jewel(b, "#5c9ce8", 15, 20); for (const [x, y] of [[11, 27], [20, 29], [14, 31], [17, 34], [9, 33]] as const) b.spark("torso", "#ffffff", x, y, (x % 2) as 0 | 1); }
      if (isBack(b)) both(b, "torso", "#ffffff", [[24, 33], [14, 27], [10, 33], [13, 40], [22, 37]], { z: Z.cape + 1, grain: "hair", fade: { to: "#b8d0f4", from: 30, until: 41 } });
    },
  }), "백조 드레스", "epic"],
  [hat("hat.swan-crown", (b) => { pair3(b); }, true), "백조 깃 왕관", "epic"],
  [wings("back.swan-wings", (put) => {
    // 높이 치켜든 두 겹 날개. 끝은 호수 빛으로 물든다.
    plumage(put, { long: "#f8fbff", tip: "#8cb4ec", mid: "#ffffff", short: "#ffffff", bone: "#ffffff" }, [[3, 18], [8, 31], [15, 38], [20, 38]], 0.9);
    for (const [x, y, d, l] of [[5, 14, -62, 13], [7, 15, -44, 15], [8, 17, -28, 16]] as const) put("#dceafc", feather([x, y], d, l, 1.8), { fade: { to: "#7ca8e8", from: y, until: y - 10 }, lift: 0.06 });
  }), "호수 빛 백조 날개", "epic"],
  [dressed(shoes("shoes.swan-slippers", "#f4f8ff", "#8cb4ec", 53), (b) => each(b, (leg, x, k) => { for (const y of [44, 47.6, 51]) b.shape(leg, "#b8d0f4", [[x - 2.6, y + 1.4], [x + 2.6, y - 0.6], [x + 2.6, y + 0.6], [x - 2.6, y + 2.6]], { z: Z.shoes + 1, cast: false }); b.shape(leg, "#ffffff", [[x + k * 1.6, 53], [x + k * 6, 48], [x + k * 5, 53], [x + k * 2.4, 55]], { z: Z.shoes + 1, grain: "hair" }); })), "백조 발끝 구두", "rare"],
  [held("hand.swan-fan", 38, (h) => { for (const [i, d] of [-58, -39, -20, 0, 20, 39, 58].entries()) { const a = ((90 - d) * Math.PI) / 180, at = (r: number, w: number): readonly [number, number] => [Math.cos(a) * r - Math.sin(a) * w, 3 + Math.sin(a) * r + Math.cos(a) * w]; h.put(i % 2 ? "#dceafc" : "#ffffff", [at(3, 0.6), at(10, 2.2), at(14, 2), at(16, 0), at(14, -2), at(10, -2.2), at(3, -0.6)], { lift: i % 2 ? -0.05 : 0.1, fade: { to: "#8cb4ec", from: 11, until: 19 } }); h.line("#c4d8f4", ...at(4, 0), ...at(12.4, 0), 0.7, { cast: false }); } h.put(GOLD, mirrored([[0, 7], [2.6, 5.6], [2, 1], [0, -2]]), { lift: 0.1 }); h.put("#5c9ce8", ellipse(0, 4, 1.4, 1.4), { lift: 0.2 }); }), "백조 깃 부채", "rare"],
  [beast("pet.swan", -15, 25, { w: "#ffffff", l: "#e0ecfc", d: "#a8c0e8", o: "#f0944c", k: "#1d1826", y: "#f0c45c", b: "#7cb4ec" }, ["          y y   ", "          www   ", "         wwkwoo ", "         wwwkoo ", "          www   ", "  l      wwl    ", " lwwl    wwl    ", "lwwwwwl wwwl    ", " lwwwwwwwwwl    ", " llwlwlwwwwl    ", "  ddllllllld    ", "bb bbbbbbbbb bb "], ["          y y   ", "          www   ", "         wwkwoo ", "         wwwkoo ", "  ll      www   ", " lwwl    wwl    ", "lwwwwl   wwl    ", "lwwwwwl wwwl    ", " lwwwwwwwwwl    ", " llwlwlwwwwl    ", "  ddllllllld    ", " bbb bbbbb bbbb "]), "왕관 쓴 백조", "epic"],
  [extra("accessory.pearl-strands", (b) => { const rows = isSide(b) ? [[15, 19], [16, 20], [17, 20], [18, 19], [16, 22], [17, 22]] : [[12, 19], [13, 20], [14, 21], [15, 21], [16, 21], [17, 21], [18, 20], [19, 19], [12, 21], [13, 22], [14, 23], [15, 24], [16, 24], [17, 23], [18, 22], [19, 21]]; rows.forEach(([x, y], i) => b.dot("torso", i % 2 ? "#ffffff" : "#c8d8f0", x!, y!, 1, 1, Z.head + 1)); if (front(b)) b.shape("torso", "#5c9ce8", diamond(24, 38.4, 1.9, 2.8), { z: Z.head + 1.1, lift: 0.2 }); }), "두 줄 진주 목걸이", "uncommon"],
] };
function pair3(b: Parameters<Parameters<typeof hat>[1]>[0]) {
  const s = isSide(b);
  if (s) { for (const [i, d] of [0, 1, 2].entries()) b.shape("head", i % 2 ? "#dceafc" : "#ffffff", [[22 + d, 14], [12 - d * 2, 6 - d * 4], [9 - d, -1 - d * 5], [18, 1 - d * 3], [27, 9]], { z: Z.hat - 0.1 * i, grain: "hair" }); }
  else for (const [i, d] of [0, 1, 2].entries()) both(b, "head", i % 2 ? "#dceafc" : "#ffffff", [[16, 13], [8 - d * 0.4, 10 - d * 4], [3 + d * 2, 3 - d * 6], [11 + d, 3 - d * 3], [18 + d, 9]], { z: Z.hat - 0.1 * i, grain: "hair" });
  b.shape("head", GOLD, s ? [[17, 12], [18, 3], [22, 8], [27, -3], [30, 7], [35, 3], [35, 12], [26, 13.6]] : [[14, 11.6], [14.6, 3], [18.6, 7.6], [24, -4], [29.4, 7.6], [33.4, 3], [34, 11.6], [24, 13.6]], { z: Z.hat + 0.3, lift: 0.1 });
  if (isBack(b)) return; const x = s ? 28 : 24; b.shape("head", "#5c9ce8", diamond(x, 6.6, 2.4, 3.6), { z: Z.hat + 0.5, lift: 0.2 }); for (const d of s ? [] : [-7, 7]) b.shape("head", "#c8e4ff", ellipse(x + d, 9.4, 1.3, 1.3), { z: Z.hat + 0.5 }); b.spark("head", "#ffffff", Math.round(x / 1.5) - 1, 2, 0);
}

const TEAL = "#1f6c74", BLUE = "#3c5cc0", LIME = "#8cc860";
const peacock: ThemeSet = { id: "peacock-court", name: "공작 대례", pieces: [
  [outfit("outfit.peacock-court", {
    top: TEAL, sleeve: TEAL, pants: "#22304c", inner: "#f8f0dc", trim: GOLD, collar: GOLD, hem: 42, flare: 1.6, dye: { main: TEAL, sub: BLUE },
    extra(b) {
      lapels(b, BLUE, 38); tails(b, TEAL, BLUE, 56, 4.4, GOLD); braids(b, GOLD, 3, 3); puffs(b, BLUE, 3.8, GOLD); cuffs(b, GOLD); cravat(b, "#fbf4e4", "#58d0b0");
      if (isBack(b)) for (const [x, y] of [[18, 46], [30, 46], [24, 40], [20, 53], [28, 53]] as const) { b.shape("torso", LIME, ellipse(x, y, 2.6, 3), { z: Z.cape + 1 }); b.shape("torso", GOLD, ellipse(x, y + 0.2, 1.7, 2), { z: Z.cape + 1.1, cast: false }); b.shape("torso", BLUE, ellipse(x, y + 0.4, 0.9, 1.1), { z: Z.cape + 1.2, cast: false }); }
    },
  }), "공작 대례복", "epic"],
  [hat("hat.peacock-tricorn", (b) => {
    const s = isSide(b), k = isBack(b) ? -1 : 1, x = 24 + 9 * k;
    for (const [dx, dy, l] of [[2, -2, 13], [7, 0, 13], [11, 4, 11]] as const) { const u = (s ? 18 - dx * 0.8 : x + dx * k * 0.6), y = 2 + dy - l; b.shape("head", TEAL, [[s ? 24 : x - 2 * k, 8], [u - 1, y + 4], [u, y], [u + 2, y + 4]], { z: Z.hat - 0.2 }); b.shape("head", LIME, ellipse(u, y + 1.6, 3.2, 3.6), { z: Z.hat - 0.1 }); b.shape("head", GOLD, ellipse(u, y + 1.8, 2.1, 2.4), { z: Z.hat, cast: false }); b.shape("head", BLUE, ellipse(u, y + 2, 1.2, 1.5), { z: Z.hat + 0.1, cast: false }); }
    b.shape("head", "#22304c", s ? [[9, 7], [18, 2], [27, 0], [39, 9], [34, 13.4], [24, 14], [13, 13.4]] : [[8, 5.6], [17, 3], [24, -1], [31, 3], [40, 5.6], [35, 13], [24, 15], [13, 13]], { z: Z.hat + 0.2 }); b.shape("head", GOLD, s ? [[9, 7], [18, 2], [27, 0], [39, 9], [38, 10.6], [27, 2.4], [18, 4.2], [10, 8.8]] : [[8, 5.6], [17, 3], [24, -1], [31, 3], [40, 5.6], [39, 7.4], [31, 5.2], [24, 1.4], [17, 5.2], [9, 7.4]], { z: Z.hat + 0.3, cast: false }); if (!isBack(b)) b.shape("head", "#58d0b0", diamond(s ? 29 : 24, 7.4, 2, 2.8), { z: Z.hat + 0.4, lift: 0.2 });
  }), "공작 깃 삼각모", "rare"],
  [wheel("back.peacock-train", (put, side) => {
    // 부채처럼 펼친 꽁지깃 두 겹
    for (const [r, n, w] of [[29, 11, 2.6], [22, 9, 2.4]] as const) for (let i = 0; i < n; i++) {
      const deg = 90 + ((i / (n - 1)) * 2 - 1) * 100, a = (deg * Math.PI) / 180, x = Math.cos(a) * r, y = 23 + Math.sin(a) * r * 0.98;
      put(i % 2 ? TEAL : "#2c8c84", feather([0, 20], deg, r + 1.4, w), { lift: i % 2 ? -0.05 : 0.08 }); if (side && Math.abs(x) > 26) continue;
      put(LIME, ellipse(x * 0.9, 23 + (y - 23) * 0.9, 2.9, 3.1)); put(GOLD, ellipse(x * 0.9, 23 + (y - 23) * 0.9, 2, 2.2), { cast: false, lift: 0.1 }); put(BLUE, ellipse(x * 0.88, 23 + (y - 23) * 0.88, 1.2, 1.3), { cast: false });
    }
  }), "활짝 편 공작 꽁지깃", "epic"],
  [dressed(shoes("shoes.court-heels", TEAL, GOLD, 52, "#fbf4e4"), (b) => each(b, (leg, x) => { b.shape(leg, "#fbf4e4", [[x - 2, 44], [x + 2, 44], [x + 2, 52], [x - 2, 52]], { z: Z.shoes - 0.1 }); b.shape(leg, GOLD, [[x - 2, 52.6], [x + 2, 52.6], [x + 2, 55], [x - 2, 55]], { z: Z.shoes + 1 }); b.shape(leg, "#58d0b0", ellipse(x, 53.8, 0.9, 0.9), { z: Z.shoes + 1.1, cast: false }); })), "금장식 대례 구두", "uncommon"],
  [held("hand.court-scepter", 14, (h) => { h.line("#22304c", 0, -9, 0, 20, 1.7); for (const y of [-6, 3.6, 12, 18]) h.line(GOLD, -1.3, y, 1.3, y, 1.4, { cast: false }); for (const [d, l] of [[-40, 11], [40, 11], [-20, 13.6], [20, 13.6], [0, 15]] as const) { const a = ((90 - d) * Math.PI) / 180, tip = [Math.cos(a) * l, 20 + Math.sin(a) * l] as const; h.line(TEAL, 0, 20, tip[0], tip[1], 2.4); h.put(LIME, ellipse(tip[0], tip[1], 2.8, 3)); h.put(GOLD, ellipse(tip[0], tip[1] - 0.2, 1.9, 2), { cast: false }); h.put(BLUE, ellipse(tip[0], tip[1] - 0.4, 1, 1.1), { cast: false }); } h.put("#58d0b0", ellipse(0, 21, 2.4, 2.4), { lift: 0.2 }); h.put("#ffffff", ellipse(-0.7, 21.8, 0.7, 0.7), { cast: false }); }), "공작 깃 왕홀", "epic"],
  [beast("pet.peacock", -15, 20, { t: TEAL, b: BLUE, l: "#7c9cf0", g: LIME, y: GOLD, k: "#1d1826", w: "#ffffff" }, ["  g  gg  g      ", " gyg gyg gyg    ", " gbg gbg gbg y y", "  t g t g t   bb", "gyg tgytgt   bbb", "gbgt gbg t  bbkb", " t tt t tt  bbbyy", "gygttttttt  bb  ", "gbgtttttttbbbb  ", " tttttttbbbbbb  ", "  tttttllbbbb   ", "    ttttbbb     ", "       y y      ", "      yy yy     "].map((r) => r.slice(0, 16).padEnd(16)), ["   g  gg  g     ", "  gyg gyg gyg   ", "  gbg gbg gbgy y", "  t g t g t   bb", " gygtgytgt   bbb", " gbg gbg t  bbkb", "  ttt t tt  bbby", " gygtttttt  bb  ", " gbgttttttbbbb  ", " tttttttbbbbbb  ", "  tttttllbbbb   ", "    ttttbbb     ", "       y y      ", "      yy yy     "]), "아기 공작", "rare"],
  [mask("glasses.peacock-mask", (b) => { const s = isSide(b); b.shape("head", TEAL, s ? [[23, 19], [33, 18], [36, 14], [35, 22], [30, 24.4], [24, 23]] : [[15, 19], [9, 14.6], [13, 23], [18, 24.6], [22, 23], [24, 21.4], [26, 23], [30, 24.6], [35, 23], [39, 14.6], [33, 19], [24, 20]], { z: Z.glasses - 1, lift: 0.1 }); for (const x of s ? [18] : [12, 18]) { b.dot("head", "#f8f0dc", x, 14, 2, 1); b.dot("head", "#22304c", x + (s ? 1 : 0), 14, 1, 1); } if (!s) b.dot("head", GOLD, 15, 13, 2, 1); }), "공작 무도회 가면", "uncommon"],
] };
export const BALL = [swan, peacock] as const satisfies readonly ThemeSet[];
