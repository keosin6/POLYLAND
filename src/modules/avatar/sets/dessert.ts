import { beast } from "../beasts";
import { hat, shoes } from "../gear";
import { held } from "../held";
import { outfit } from "../outfits";
import { dressed, each, extra, hemline, mask } from "../splendor";
import type { Anchor } from "../sprite";
import { arc, wheel } from "../wings";
import { backBow, bell, belt, bow, capelet, chestBow, corset, cuffs, ellipse, front, GOLD, heart, INK, isBack, isSide, lapels, pack, puffs, ruff, star, tiers, Z, type Brush, type Point, type ThemeSet } from "./kit";

// 디저트 상자: 딸기 케이크, 멜론 소다, 초콜릿 상자, 붕어빵, 별사탕 아이스크림
const pad = (rows: readonly string[]) => { const w = Math.max(...rows.map((r) => r.length)); return rows.map((r) => r.padEnd(w)); };
const CREAM = "#fff6e8", BERRY = "#e0485c", LEAF = "#6cae58";
/** 꼭지와 씨가 있는 딸기 */
const berry = (b: Brush, anchor: Anchor, x: number, y: number, r: number, z: number) => {
  b.shape(anchor, BERRY, [[x - r, y - r * 0.5], [x - r * 0.6, y - r], [x + r * 0.6, y - r], [x + r, y - r * 0.5], [x + r * 0.6, y + r * 0.6], [x, y + r * 1.25], [x - r * 0.6, y + r * 0.6]], { z, soft: true });
  b.shape(anchor, LEAF, star(x, y - r, r * 0.95, r * 0.4), { z: z + 0.1, cast: false });
  if (r > 3) for (const [u, v] of [[-0.4, -0.2], [0.4, 0], [-0.1, 0.5]] as const) b.shape(anchor, "#ffe0a0", ellipse(x + u * r, y + v * r, 0.7, 0.7), { z: z + 0.1, cast: false });
};
/** 짜 올린 크림이 흘러내리는 가장자리 */
const drips = (b: Brush, anchor: Anchor, color: string, l: number, r: number, y: number, z: number, long: readonly number[] = [3, 6, 4, 7, 3, 5]) => {
  const w = (r - l) / long.length; b.shape(anchor, color, [[l, y - 2.4], [r, y - 2.4], [r, y + 1], [l, y + 1]], { z });
  long.forEach((h, i) => b.shape(anchor, color, [[l + i * w, y], [l + (i + 1) * w - 0.3, y], [l + (i + 1) * w - 0.5, y + h - 1], [l + (i + 0.5) * w, y + h], [l + i * w + 0.3, y + h - 1]], { z, soft: true, cast: i % 2 === 0 }));
};

const shortcake: ThemeSet = { id: "strawberry-shortcake", name: "딸기 생크림 케이크", pieces: [
  [outfit("outfit.shortcake-dress", {
    top: BERRY, sleeve: CREAM, pants: CREAM, hem: 38, flare: 0, puff: true, dress: true, skirt: { color: "#f7c0c4", hem: 52, flare: 8 }, dye: { main: "#f7c0c4", sub: BERRY },
    extra(b) {
      tiers(b, [CREAM, "#f7c0c4", CREAM, "#f7c0c4"], { from: 35, to: 53, flare: 9 }); corset(b, BERRY, CREAM); puffs(b, CREAM, 4.6, BERRY); backBow(b, BERRY, 9); chestBow(b, CREAM, 5, 31, BERRY);
      const z = isBack(b) ? Z.cape : Z.coat + 3; for (const x of isSide(b) ? [22, 28] : [16, 24, 32]) berry(b, "torso", x, x === 24 ? 45 : 43, 2.4, z);
    },
  }), "생크림 층층 드레스", "epic"],
  [hat("hat.whole-cake", (b) => {
    b.shape("head", CREAM, [[8, 11], [40, 11], [38, 15], [24, 17], [10, 15]]); b.shape("head", "#f4d49c", [[12, 0], [36, 0], [36.4, 12.6], [24, 14.4], [11.6, 12.6]], { z: Z.hat + 0.1 }); b.shape("head", BERRY, [[11.8, 5.4], [24, 7], [36.2, 5.4], [36.2, 7.6], [24, 9.2], [11.8, 7.6]], { z: Z.hat + 0.2, cast: false });
    drips(b, "head", CREAM, 11, 37, -0.4, Z.hat + 0.3); b.shape("head", CREAM, ellipse(24, -2, 13, 3), { z: Z.hat + 0.31, lift: 0.1 });
    for (const x of [14.6, 33.4]) b.shape("head", CREAM, [[x - 3, -2], [x - 1.6, -5], [x, -7], [x + 1.6, -5], [x + 3, -2]], { z: Z.hat + 0.4, soft: true }); berry(b, "head", 24, -8, 5, Z.hat + 0.5); b.spark("head", "#ffffff", 14, -7, 0);
  }), "통째로 얹은 케이크 모자", "epic"],
  [dressed(shoes("shoes.cream-pumps", BERRY, CREAM, 54), (b) => each(b, (leg, x) => { b.shape(leg, "#fff0f0", [[x - 2.2, 42], [x + 2.2, 42], [x + 2, 54], [x - 2, 54]], { z: Z.shoes - 0.2 }); for (const y of [45, 49]) b.shape(leg, "#f7a8b0", [[x - 2.2, y], [x + 2.2, y], [x + 2.2, y + 1.4], [x - 2.2, y + 1.4]], { z: Z.shoes - 0.1, cast: false }); b.shape(leg, CREAM, ellipse(x, 54, 1.8, 1.6), { z: Z.shoes + 1 }); })), "생크림 구두", "uncommon"],
  [wheel("back.strawberry-vine", (put) => {
    put(LEAF, [...arc(23.4, 0, 24, 200, -20), ...arc(21, 0, 24, -20, 200)]);
    for (let i = 0; i < 8; i++) { const a = ((-14 + i * 29.7) * Math.PI) / 180, [u, v] = [Math.cos(a), Math.sin(a)], x = u * 22, y = 24 + v * 22; if (i % 2) { const r = 5.6; put(BERRY, [[x - r, y + r * 0.4], [x - r * 0.6, y + r], [x + r * 0.6, y + r], [x + r, y + r * 0.4], [x + r * 0.5, y - r * 0.7], [x, y - r * 1.3], [x - r * 0.5, y - r * 0.7]], { soft: true }); put(LEAF, star(x, y + r, 4.6, 2), { cast: false }); for (const [p, q] of [[-2.4, 1.6], [2, 1], [-0.2, -2]] as const) put("#ffe0a0", ellipse(x + p, y + q, 0.7, 0.7), { cast: false }); } else { for (let j = 0; j < 5; j++) { const t = (j / 5) * Math.PI * 2 + 0.3; put("#ffffff", ellipse(x + Math.cos(t) * 2.7, y + Math.sin(t) * 2.7, 2.3, 2.3)); } put("#ffd860", ellipse(x, y, 1.7, 1.7), { cast: false }); } }
  }), "딸기 덩굴 고리", "rare"],
  [held("hand.dessert-fork", 12, (h) => { h.line("#e8c8d0", 0, -9, 0, 22, 2.4); h.put(GOLD, ellipse(0, -9, 2, 1.8)); h.put("#e4e8f4", [[-5, 22], [5, 22], [6, 27], [-6, 27]]); for (const x of [-5, -1.7, 1.7, 5]) h.put("#f4f6ff", [[x - 1, 26], [x + 1, 26], [x + 0.6, 36], [x - 0.6, 36]]); h.put(BERRY, [[-4.4, 34], [-2.6, 38], [2.6, 38], [4.4, 34], [2.4, 29], [0, 26], [-2.4, 29]], { soft: true, lift: 0.1 }); h.put(LEAF, star(0, 38, 4, 1.7), { cast: false }); h.put(CREAM, [[-2.6, 39.4], [0, 42.4], [2.6, 39.4]], { soft: true }); }), "거대 디저트 포크", "rare"],
  [beast("pet.berry-bunny", -15, 25, { w: "#fff4f0", p: "#f8b8c0", r: BERRY, g: LEAF, k: INK, y: "#ffe0a0", s: "#e8c8cc" }, pad(["  w     w  ", " wpw   wpw ", " wpw   wpw ", " wpwgggwpw ", "  wgrrrgw  ", " wwrryrrww ", " wwwwwwwww ", " wkwwwwwkw ", " wpwwkwwpw ", "  wwwwwww  ", " rrwwwwwrr ", " ryrrrrryr ", "  rrryrrr  ", "  ww   ww  "]), pad(["           ", "  w     w  ", " wpw   wpw ", " wpwgggwpw ", " wwgrrrgww ", " wwrryrrww ", " wwwwwwwww ", " wkwwwwwkw ", " wpwwkwwpw ", "  wwwwwww  ", " rrwwwwwrr ", " ryrrrrryr ", "  rrryrrr  ", "  ww   ww  "])), "딸기 속 토끼", "uncommon"],
  [extra("accessory.cream-choker", (b) => { ruff(b, CREAM, 2.6, 9.4); if (!isBack(b)) berry(b, "torso", isSide(b) ? 28 : 24, 32, 2.8, Z.head + 1); }), "크림 목장식", "uncommon"],
] };

const soda: ThemeSet = { id: "melon-soda", name: "멜론 소다", pieces: [
  [outfit("outfit.soda-uniform", {
    top: "#f4fff4", sleeve: "#f4fff4", pants: "#3c8c6c", hem: 38, flare: 0, puff: true, dress: true, skirt: { color: "#54c48c", hem: 48, flare: 7, trim: "#e8fff0" }, dye: { main: "#54c48c", sub: "#f4fff4" },
    extra(b) {
      if (!isBack(b)) for (const x of isSide(b) ? [22, 25] : [20.6, 24, 27.4]) b.shape("torso", "#54c48c", [[x - 0.7, 30], [x + 0.7, 30], [x + 0.7, 36], [x - 0.7, 36]], { z: Z.coat + 0.5, cast: false });
      if (front(b)) { b.shape("torso", "#ffffff", [[20, 36], [28, 36], [30, 44], [24, 46], [18, 44]], { z: Z.coat + 1 }); for (const [x, y] of [[21.6, 41], [25, 43], [27, 40]] as const) b.shape("torso", "#90e4b8", ellipse(x, y, 1, 1), { z: Z.coat + 1.1, cast: false }); }
      belt(b, "#2c7858", "#e8485c"); cuffs(b, "#54c48c"); chestBow(b, "#e8485c", 5); backBow(b, "#ffffff", 7);
    },
  }), "소다 가게 제복", "rare"],
  [hat("hat.cherry-float", (b) => { b.shape("head", "#fffaf0", [[10, 13], [12, 5], [17, 0], [24, -2.4], [31, 0], [36, 5], [38, 13], [34, 15.4], [30, 13.6], [24, 16], [18, 13.6], [14, 15.4]], { soft: true, fade: { to: "#f4e4c0", from: 6, until: 16 } }); for (const [x, y] of [[17, 6], [22, 3], [29, 8]] as const) b.shape("head", "#c8a070", ellipse(x, y, 0.8, 0.8), { z: Z.hat + 0.1, cast: false }); b.shape("head", "#e03c50", ellipse(25, -5, 4.4, 4.2), { z: Z.hat + 0.2 }); b.dot("head", "#ffffff", 15, -4, 1, 1, Z.hat + 0.4); b.shape("head", "#5c8c40", [[25, -8.6], [28, -15], [33, -18], [33.4, -16.8], [29.4, -14], [26.2, -8.4]], { z: Z.hat + 0.1 }); b.shape("head", "#54c48c", [[36, 6], [38.4, -14], [41, -14.4], [39, 7]], { z: Z.hat - 0.2 }); for (const y of [-11, -6, -1]) b.shape("head", "#ffffff", [[37.6, y], [40.8, y - 1], [40.6, y + 1], [37.4, y + 2]], { z: Z.hat - 0.1, cast: false }); }), "체리 얹은 아이스크림 모자", "rare"],
  [dressed(shoes("shoes.fizz-rollers", "#f4fff4", "#54c48c", 50, "#e8485c"), (b) => each(b, (leg, x) => { for (const d of [-2.4, 2.4]) b.shape(leg, "#e8485c", ellipse(x + d, 58, 1.7, 1.7), { z: Z.shoes + 1 }); b.shape(leg, "#54c48c", [[x - 2.4, 46], [x + 2.4, 46], [x + 2.4, 48], [x - 2.4, 48]], { z: Z.shoes + 1, cast: false }); })), "톡톡 롤러스케이트", "uncommon"],
  [pack("back.giant-soda", (b, put) => {
    put("#dffcee", [[9, -4], [39, -4], [36, 47], [12, 47]], 0, { lift: 0.1 }); put("#4cc888", [[10.4, 4], [37.6, 4], [35, 45], [13, 45]], 0.1, { cast: false, fade: { to: "#1c8c64", from: 8, until: 46 } });
    for (const [x, y, s] of [[14, 10, 5.4], [30, 12, 5.8], [20, 21, 4.8]] as const) put("#c4f8dc", [[x, y], [x + s, y - 1.4], [x + s + 1.4, y + s - 1.4], [x + 1.4, y + s]], 0.2, { cast: false });
    for (const [x, y] of [[16, 36], [31, 31], [26, 39], [33, 41], [18, 28], [24, 32]] as const) put("#e8fff4", ellipse(x, y, 1.2, 1.2), 0.3, { cast: false });
    put("#fffaf0", [[10, 3], [12, -5], [18, -10], [24, -11.6], [30, -10], [36, -5], [38, 3], [30, 5], [18, 5]], 0.4, { soft: true, fade: { to: "#f4e4c0", from: -4, until: 6 } }); put("#e03c50", ellipse(17, -12, 4, 3.8), 0.5);
    put("#e8485c", [[29, -8], [33, -24], [36, -23.4], [32, -7]], -0.1); put("#ffffff", [[31, -16], [34.4, -15.4], [34, -13.4], [30.4, -14]], 0, { cast: false });
  }), "등에 멘 대왕 소다", "epic"],
  [held("hand.bubble-blaster", 0, (h) => { h.line("#2c7858", 0, -5, 0, 4, 3); h.put("#54c48c", [[-6, 3], [9, 3], [11, 6], [9, 11], [-6, 11]]); h.put("#c4f8dc", [[-4, 10.6], [4, 10.6], [5, 18], [-5, 18]], { fade: { to: "#4cc888", from: 16, until: 10 } }); h.put("#e8485c", [[-3, 18], [3, 18], [3, 20.4], [-3, 20.4]]); h.put("#ffffff", [[9, 2.6], [13, 1.4], [13, 12.6], [9, 11.4]]); h.put("#e8485c", ellipse(13.6, 7, 1.8, 5)); for (const x of [-3, 1, 5]) h.put("#e8fff0", ellipse(x, 7, 1.2, 1.2), { cast: false }); }), "탄산 방울총", "epic"],
  [beast("pet.melon-slime", -14, 26, { g: "#5cd094", l: "#c8f8dc", d: "#2c9c6c", k: INK, r: "#e03c50", w: "#ffffff", t: "#5c8c40", p: "#f08ca0" }, pad(["      tt  ", "     t    ", "    rr    ", "    rr    ", "  wwwwww  ", " wwwwwwww ", " gllwwllg ", "ggglgglggg", "gkggggggkg", "gpggkkggpg", "glgggggggg", "dgggglgggd", " dddddddd "]), pad(["      tt  ", "     t    ", "          ", "    rr    ", "    rr    ", "  wwwwww  ", " wwwwwwww ", " gllwwllgg", "gkggggggkg", "gpggkkggpg", "glggggglgg", "dggggggggd", " dddddddd "])), "멜론 소다 슬라임", "uncommon"],
  [mask("glasses.straw-shades", (b) => { const s = isSide(b); for (const x of s ? [30] : [18.6, 29.4]) { b.shape("head", "#e8485c", ellipse(x, 22, s ? 3.4 : 5, 4.4), { z: Z.glasses }); b.shape("head", "#a8f0c8", ellipse(x, 22, s ? 2 : 3.4, 2.8), { z: Z.glasses + 0.1, cast: false }); b.shape("head", "#ffffff", ellipse(x - 1, 20.8, 1, 0.8), { z: Z.glasses + 0.2, cast: false }); } if (!s) b.dot("head", "#e8485c", 15, 14, 2, 1, Z.glasses); }), "동그란 소다 안경", "uncommon"],
] };

const choco: ThemeSet = { id: "chocolatier", name: "초콜릿 상자", pieces: [
  [outfit("outfit.chocolatier", {
    top: "#5c3428", sleeve: "#5c3428", pants: "#f4e4cc", hem: 44, flare: 3, inner: "#f4e4cc", trim: GOLD, dye: { main: "#5c3428", sub: "#c83c54" },
    extra(b) {
      lapels(b, "#8c5438"); belt(b, "#c83c54"); bell(b, "#5c3428", GOLD, 2.6, 43); puffs(b, "#8c5438", 3.8, GOLD);
      const z = isBack(b) ? Z.cape : Z.coat + 1.6; for (const [x, y] of isSide(b) ? [[21, 41], [26, 41]] : isBack(b) ? [[20, 41], [24, 42], [28, 41]] : [[17.4, 40], [30.6, 40]]) { b.shape("torso", "#8c5438", [[x! - 1.8, y! - 1.6], [x! + 1.8, y! - 1.6], [x! + 1.8, y! + 1.6], [x! - 1.8, y! + 1.6]], { z }); }
      hemline(b, "#f4e4cc", 3, 45, 2.4); chestBow(b, "#c83c54", 5.4, 31, GOLD); if (isBack(b)) bow(b, "torso", "#c83c54", 24, 36, 6, Z.cape + 1, 9, GOLD);
    },
  }), "쇼콜라티에 연미복", "rare"],
  [hat("hat.chocolate-top", (b) => { b.shape("head", "#5c3428", [[8, 12], [15, 10], [33, 10], [40, 12], [34, 15.6], [24, 16.6], [14, 15.6]]); b.shape("head", "#5c3428", [[14.6, -9], [33.4, -9], [32.6, 11.4], [24, 13], [15.4, 11.4]], { z: Z.hat + 0.1 }); drips(b, "head", "#fff0dc", 14, 34, -8, Z.hat + 0.3, [4, 8, 5, 9, 4]); b.shape("head", "#fff0dc", ellipse(24, -9.6, 10.4, 2.6), { z: Z.hat + 0.31 }); b.shape("head", "#c83c54", [[15, 6], [24, 7.6], [33, 6], [33, 10], [24, 11.6], [15, 10]], { z: Z.hat + 0.4 }); for (const [x, y, c] of [[17, -11, "#f08ca0"], [22, -10, "#8cd0f0"], [28, -11, "#f8d860"], [31, -9, "#90d890"], [25, -8.6, "#f08ca0"]] as const) b.shape("head", c, [[x - 1, y - 0.6], [x + 1, y - 1], [x + 1.2, y + 0.2], [x - 0.8, y + 0.6]], { z: Z.hat + 0.5, cast: false }); if (!isBack(b)) b.shape("head", "#e84c68", heart(isSide(b) ? 30 : 30.4, 8, 3.2), { z: Z.hat + 0.6 }); }), "녹아내리는 초콜릿 실크해트", "epic"],
  [dressed(shoes("shoes.truffle-boots", "#5c3428", "#f4e4cc", 46, GOLD), (b) => each(b, (leg, x) => { b.shape(leg, "#c83c54", heart(x, 50, 2), { z: Z.shoes + 1, cast: false }); })), "트러플 부츠", "uncommon"],
  [pack("back.chocolate-bar", (b, put) => {
    put("#c83c54", [[8, 20], [40, 20], [40, 50], [8, 50]], 0.1); put("#e8b8c0", [[7, 20], [10, 17.4], [14, 20.6], [18, 17.4], [22, 20.6], [26, 17.4], [30, 20.6], [34, 17.4], [38, 20.6], [41, 18], [41, 24], [7, 24]], 0.2, { lift: 0.2 }); put(GOLD, [[8, 33], [40, 33], [40, 38], [8, 38]], 0.2, { cast: false });
    put("#5c3428", [[10, -11], [29, -11], [31, -7], [35, -8], [38, -4], [38, 21], [10, 21]], 0); for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) if (j || i < 2) { const x = 11.4 + i * 9, y = -9.6 + j * 10; put("#8c5438", [[x, y], [x + 7.6, y], [x + 7.6, y + 8.6], [x, y + 8.6]], 0.05); put("#6c4030", [[x + 1.6, y + 1.8], [x + 6, y + 1.8], [x + 6, y + 7], [x + 1.6, y + 7]], 0.06, { cast: false }); }
    if (isBack(b)) put("#fff0dc", heart(24, 43, 4), 0.3);
  }), "한입 베어 문 초콜릿", "rare"],
  [held("hand.cocoa-whisk", 14, (h) => { h.line("#8c5438", 0, -8, 0, 12, 2.6); h.put(GOLD, [[-2.4, 11], [2.4, 11], [2.4, 14], [-2.4, 14]]); for (const w of [7, 3.6]) { h.put("#d8dcec", [[-1.6, 13], [-w, 24], [-w * 0.8, 31], [0, 35], [w * 0.8, 31], [w, 24], [1.6, 13], [0.4, 13], [w - 1.5, 24], [w * 0.8 - 1.3, 30], [0, 33.4], [-w * 0.8 + 1.3, 30], [-w + 1.5, 24], [-0.4, 13]], { cast: false }); } h.put("#5c3428", [[-7.4, 25], [-5, 21], [0, 22.6], [5, 21], [7.4, 25], [6, 31], [0, 35.6], [-6, 31]], { z: -0.1, soft: true, fade: { to: "#a86848", from: 34, until: 22 } }); h.put("#5c3428", ellipse(4, 17.4, 1.3, 2.2)); }), "코코아 거품기 지팡이", "rare"],
  [beast("pet.choco-hedgehog", -15, 28, { c: "#5c3428", d: "#3c2420", l: "#8c5438", f: "#f0cc9c", k: INK, r: "#e84c68", b: "#8cd0f0", y: "#f8d860", p: "#f08ca0" }, pad(["     c  c     ", "  c cclcc c   ", "  cclcyclcc c ", " ccrccclccbcc ", "  clcclcccclc ", " cccyccclcfffc", "cclccbccffffff", " ccclccfffkffk", "  cccccffffff ", " dccccffpfff  ", "   ff   ff    "]), pad(["              ", "    c  c  c   ", "  c cclcccc c ", " cclcyccclccc ", "  crccclccbcc ", " ccclcccccfff ", "cclcyclcfffff ", "cccccbcfffkffk", " cclccffffffff", " dccccffpffff ", "    ff   ff   "])), "초콜릿 고슴도치", "uncommon"],
  [extra("accessory.bonbon-box", (b) => { if (isBack(b)) return; const x = isSide(b) ? 27 : 18; b.shape("armL", "#c83c54", heart(x, 42, 8), { z: Z.hand + 3 }); b.shape("armL", "#f4d8c0", heart(x, 42, 6), { z: Z.hand + 3.1, cast: false }); for (const [u, v, c] of [[-2.8, -2.6, "#5c3428"], [2.8, -2.6, "#fff0dc"], [0, 0.6, "#8c5438"], [0, 4, "#e84c68"]] as const) b.shape("armL", c, ellipse(x + u, 41.4 + v, 1.9, 1.7), { z: Z.hand + 3.2, cast: false }); }), "하트 초콜릿 상자", "epic"],
] };

const taiyaki: ThemeSet = { id: "winter-taiyaki", name: "겨울밤 붕어빵", pieces: [
  [outfit("outfit.padded-vendor", {
    top: "#c85c3c", sleeve: "#c85c3c", pants: "#4c4858", hem: 43, flare: 2.4, dye: { main: "#c85c3c", sub: "#f0c468" },
    extra(b) {
      const z = isBack(b) ? Z.cape : Z.coat + 0.6; for (const y of [32, 36, 40]) b.shape("torso", "#a84430", isSide(b) ? [[19.4, y], [28.4, y], [28.4, y + 0.9], [19.4, y + 0.9]] : [[17.6, y], [30.4, y], [30.8, y + 0.9], [17.2, y + 0.9]], { z, cast: false }); puffs(b, "#c85c3c", 4.8, "#a84430"); cuffs(b, "#fbf0dc", true);
      if (front(b)) { b.shape("torso", "#f0c468", [[20, 33], [28, 33], [30, 48], [18, 48]], { z: Z.coat + 1.4 }); b.shape("torso", "#c87838", [[20.4, 41], [22, 39.4], [25, 39.4], [27, 41], [28.6, 39.6], [28.6, 43.4], [27, 42], [25, 43.6], [22, 43.6]], { z: Z.coat + 1.5, cast: false }); b.dot("torso", INK, 15, 27, 1, 1, Z.coat + 1.6); }
      if (isBack(b)) bow(b, "torso", "#f0c468", 24, 37, 5, Z.cape + 1, 7); b.shape("torso", "#fbf0dc", isSide(b) ? ellipse(24, 29, 6.4, 3) : ellipse(24, 29.4, 9, 3), { z: Z.neck + 1, grain: "hair" });
    },
  }), "붕어빵 장수 누빔옷", "rare"],
  [hat("hat.golden-taiyaki", (b) => {
    const k = isBack(b) ? -1 : 1, m = (p: readonly Point[]): Point[] => p.map(([x, y]) => [24 + (x - 24) * k, y] as const);
    b.shape("head", "#e0a048", m([[7, 6], [10, -1], [18, -6], [28, -6.6], [36, -2], [38, 1], [45, -8], [47, -3], [43.6, 4], [47, 11], [43, 13], [37, 8], [32, 12.6], [24, 14.6], [14, 13]]), { fade: { to: "#b86c30", from: 2, until: 15 } }); b.shape("head", "#f8d088", m([[10, 3], [14, -2], [20, -4.6], [20, -3], [14, 1], [11, 5]]), { z: Z.hat + 0.1, cast: false });
    for (const [x, y] of [[22, 0], [27, 0], [32, 1], [24.6, 4], [29.6, 4.6], [22, 8], [27, 8.4], [33, 6]] as const) b.shape("head", "#a85c28", m([[x - 1.8, y - 1], [x, y + 1], [x + 1.8, y - 1], [x + 1, y + 1.8], [x - 1, y + 1.8]]), { z: Z.hat + 0.1, cast: false });
    b.shape("head", "#5c3020", m(ellipse(13.6, 2.6, 1.7, 1.7)), { z: Z.hat + 0.2, cast: false }); b.shape("head", "#5c3020", m([[7.6, 6.6], [11.6, 7.6], [11, 8.8], [7.6, 7.8]]), { z: Z.hat + 0.2, cast: false }); for (const x of [40, 43]) b.shape("head", "#a85c28", m([[x, -3], [x + 1, -3], [x + 1, 8], [x, 8]]), { z: Z.hat + 0.1, cast: false });
  }), "노릇한 붕어빵 모자", "epic"],
  [dressed(shoes("shoes.fleece-boots", "#a86840", "#fbf0dc", 48, "#5c3830"), (b) => each(b, (leg, x) => { b.shape(leg, "#fbf0dc", ellipse(x, 47.6, 3.6, 2.4), { z: Z.shoes + 1, grain: "hair" }); b.shape(leg, "#c85c3c", ellipse(x + 2.6, 50.6, 1.3, 1.3), { z: Z.shoes + 2 }); })), "방울 털장화", "uncommon"],
  [pack("back.street-stall", (b, put) => {
    for (const x of [6, 40]) put("#8c5438", [[x, -8], [x + 2.4, -8], [x + 2.4, 46], [x, 46]], 0); put("#6c4034", [[4, 24], [44, 24], [43, 46], [5, 46]], 0.1); put("#4c4858", [[4, 20], [44, 20], [44, 25], [4, 25]], 0.2);
    for (let i = 0; i < 4; i++) { const x = 8 + i * 9; put("#e0a048", [[x, 19], [x + 1.6, 17], [x + 4.6, 17], [x + 6, 18.6], [x + 7.6, 17], [x + 7.6, 21], [x + 6, 19.8], [x + 4.6, 21], [x + 1.6, 21]], 0.3); }
    for (let i = 0; i < 6; i++) { const x = 1 + i * 7.7; put(i % 2 ? "#fbf0dc" : "#d84c3c", [[x + 1.4, -13], [x + 7.6, -13], [x + 8, -3], [x + 4.4, -0.4], [x + 0.4, -3]], 0.3, { lift: 0.1 }); }
    for (const x of [10, 38]) { put("#f8b048", ellipse(x, 6, 3.4, 4), 0.2); put("#fff0b0", ellipse(x, 6, 1.4, 2), 0.3, { cast: false }); }
    if (isBack(b)) { put("#fbf0dc", [[12, 29], [36, 29], [36, 41], [12, 41]], 0.3); put("#c87838", [[16, 35], [19, 31.6], [26, 31.6], [30, 34.6], [33.6, 31.6], [33.6, 38.4], [30, 35.6], [26, 38.6], [19, 38.6]], 0.4, { cast: false }); put(INK, ellipse(19.4, 34, 0.9, 0.9), 0.5, { cast: false }); }
  }), "등에 진 포장마차", "epic"],
  [held("hand.taiyaki-bag", 0, (h) => { const put: typeof h.put = (c, points, paint) => h.put(c, points.map(([x, y]) => [x * 0.72 + 5, y * 0.72] as const), paint); for (const [x, y, t] of [[-3, 9, -0.3], [3.4, 10, 0.24]] as const) { const at = (u: number, v: number): Point => [x + u * Math.cos(t) - v * Math.sin(t), y + u * Math.sin(t) + v * Math.cos(t)]; put("#e0a048", [at(-3, 0), at(-3.6, 5), at(-2, 9), at(-3.6, 13), at(0, 11.4), at(3.6, 13), at(2, 9), at(3.6, 5), at(3, 0)], { fade: { to: "#b86c30", from: y + 12, until: y } }); for (const v of [3, 6]) put("#a85c28", [at(-1.8, v), at(1.8, v), at(1.8, v + 0.8), at(-1.8, v + 0.8)], { cast: false }); } put("#fbf0dc", [[-7, -5], [7, -5], [8.4, 9], [5.6, 7.6], [2.8, 9.4], [0, 7.6], [-2.8, 9.4], [-5.6, 7.6], [-8.4, 9]], { lift: 0.1 }); put("#d84c3c", heart(0, 1.6, 2.8).map(([x, y]) => [x, 3.2 - y] as const), { cast: false }); }), "김 나는 붕어빵 봉투", "uncommon"],
  [beast("pet.roasty-fish", -15, 18, { o: "#e0a048", l: "#f8d088", d: "#a85c28", k: INK, r: "#7c2c34", w: "#ffffff" }, pad(["     ddd       ", "   oollooo   oo", "  olooodood ooo", " oowkoddodoood ", " oowkooodoood  ", "rooooododdooo  ", "rrooodoodoooood", " ooooooddoo odo", "   oodooo    oo", "     oo        "]), pad(["      ddd     o", "   oolloo   ooo", "  olooodoo ooo ", " oowkoddodoood ", " oowkooodoood  ", "rooooododdooo  ", "rrooodoodooooo ", " ooooooddoo dod", "   oodooo    oo", "      oo      o"])), "헤엄치는 붕어빵", "epic"],
  [mask("glasses.steamed-up", (b) => { const s = isSide(b); for (const x of s ? [30] : [18.4, 29.6]) { b.shape("head", "#5c3830", ellipse(x, 21.6, s ? 3.6 : 5.2, 4.6), { z: Z.glasses }); b.shape("head", "#f4f8fc", ellipse(x, 21.6, s ? 2.2 : 3.8, 3.2), { z: Z.glasses + 0.1, cast: false, fade: { to: "#c4d4e4", from: 19, until: 25 } }); } if (!s) b.dot("head", "#5c3830", 15, 14, 2, 1, Z.glasses); }), "김 서린 안경", "uncommon"],
] };

const icecream: ThemeSet = { id: "stardust-sundae", name: "별사탕 아이스크림", pieces: [
  [outfit("outfit.sundae-dress", {
    top: "#a8c8f8", sleeve: "#fbf4ff", pants: "#fbf4ff", hem: 38, flare: 0, puff: true, dress: true, skirt: { color: "#c8b0f4", hem: 50, flare: 9 }, dye: { main: "#c8b0f4", sub: "#a8c8f8" },
    extra(b) {
      tiers(b, ["#a8c8f8", "#f8c4dc", "#c8b0f4"], { from: 35, to: 53, flare: 9 }); capelet(b, "#fbf4ff", { to: 34, wide: 3, points: 4, trim: "#ffe08c" }); belt(b, "#ffe08c", "#ffffff"); backBow(b, "#f8c4dc", 8);
    },
  }), "세 가지 맛 드레스", "epic"],
  [hat("hat.triple-scoop", (b) => {
    b.shape("head", "#e0a860", [[13, 11], [35, 11], [33.6, 15.6], [24, 17], [14.4, 15.6]]); for (const x of [17, 22, 27, 32]) b.shape("head", "#b87840", [[x - 0.5, 11], [x + 0.5, 11], [x - 1.4, 16], [x - 2.4, 16]], { z: Z.hat + 0.1, cast: false });
    for (const [x, y, r, c, i] of [[24, 6, 11, "#a8c8f8", 0], [24, -4, 8.6, "#f8c4dc", 1], [24, -12, 6.2, "#fff4d8", 2]] as const) { b.shape("head", c, ellipse(x, y, r, r * 0.78), { z: Z.hat + 0.2 + i * 0.1 }); for (let j = -2; j <= 2; j++) b.shape("head", c, ellipse(x + j * r * 0.42, y + r * 0.6 + (j % 2 ? 0 : 0.8), r * 0.26, r * 0.24), { z: Z.hat + 0.21 + i * 0.1, cast: false }); b.shape("head", "#ffffff", ellipse(x - r * 0.4, y - r * 0.36, r * 0.24, r * 0.16), { z: Z.hat + 0.25 + i * 0.1, cast: false }); }
    b.shape("head", "#ffd860", star(24.4, -19, 4.4, 2), { z: Z.hat + 0.6 }); for (const [x, y, c] of [[17, 4, "#ffe08c"], [30, 6, "#f08cb8"], [27, -4, "#8cd0f0"], [20, -6, "#ffffff"]] as const) b.shape("head", c, star(x, y, 1.6), { z: Z.hat + 0.6, cast: false }); b.spark("head", "#ffffff", 19, -14, 0); b.spark("head", "#fff4b0", 11, -6, 1);
  }), "삼단 아이스크림 모자", "epic"],
  [dressed(shoes("shoes.waffle-boots", "#e0a860", "#f8c4dc", 47, "#fbf4ff"), (b) => each(b, (leg, x) => { for (const d of [-1.6, 1.2]) { b.shape(leg, "#b87840", [[x + d - 1, 48.4], [x + d, 48.4], [x + d + 1.2, 54], [x + d + 0.2, 54]], { z: Z.shoes + 1, cast: false }); } b.shape(leg, "#f8c4dc", [[x - 3, 46], [x + 3, 46], [x + 3, 49], [x + 1.4, 48.4], [x, 50.4], [x - 1.4, 48.4], [x - 3, 49.6]], { z: Z.shoes + 1.1 }); })), "와플콘 장화", "uncommon"],
  [wheel("back.milky-swirl", (put) => {
    const swirl = (from: number, grow: number, w: number): Point[] => { const out: Point[] = [], inn: Point[] = []; for (let i = 0; i <= 40; i++) { const a = ((from + i * 9) * Math.PI) / 180, r = 7 + (i / 40) * grow, h = w * Math.sin((i / 40) * Math.PI) + 0.4; out.push([Math.cos(a) * (r + h), 25 + Math.sin(a) * (r + h)]); inn.push([Math.cos(a) * (r - h), 25 + Math.sin(a) * (r - h)]); } return [...out, ...inn.reverse()]; };
    for (const [f, c, t] of [[0, "#a8c8f8", "#7c98e8"], [120, "#f8c4dc", "#e08cc0"], [240, "#c8b0f4", "#9478dc"]] as const) put(c, swirl(f, 17, 3.8), { soft: true, fade: { to: t, from: 44, until: 6 } });
    for (const [x, y, r] of [[20, 40, 3.6], [-21, 34, 3], [13, 5, 2.6], [-9, 46, 2.6], [-20, 12, 2.4], [25, 22, 2.4]] as const) put("#ffe08c", star(x, y, r, r * 0.45, 5, 90), { cast: false });
  }), "은하수 소용돌이", "epic"],
  [held("hand.sugar-cone", 8, (h) => { h.put("#e0a860", [[-5.4, 9], [5.4, 9], [0.6, -9], [-0.6, -9]]); for (const x of [-3, 0, 3]) h.line("#b87840", x, 8.6, x * 0.2, -5, 0.7, { cast: false }); for (const [y, r, c] of [[12, 7.4, "#c8b0f4"], [20, 6.2, "#f8c4dc"], [27, 4.8, "#a8c8f8"]] as const) { h.put(c, ellipse(0, y, r, r * 0.8), { lift: 0.08 }); h.put("#ffffff", ellipse(-r * 0.4, y + r * 0.3, r * 0.22, r * 0.16), { cast: false }); } h.put("#ffd860", star(0, 33.6, 4.2, 1.9, 5, 90)); h.put("#ffe08c", star(3, 14, 1.8), { cast: false }); h.put("#ffffff", star(-2, 20, 1.6), { cast: false }); }), "별 얹은 콘 지팡이", "rare"],
  [beast("pet.sundae-bear", -15, 25, { w: "#fdf8ff", b: "#a8c8f8", p: "#f8c4dc", k: INK, y: "#ffd860", v: "#c8b0f4", o: "#e0a860", d: "#b87840" }, pad(["     y      ", " vv yyy vv  ", " vvvvyvvvv  ", "  vvvvvvv   ", " vvvvvvvvv  ", " vkvvvvvkv  ", " vpwwkwwpv  ", "  vwwwwwv   ", " pppppppppp ", " ppbpppbpp  ", "  odododo   ", "  dododod   ", "   ododo    ", "    dod     "]), pad(["            ", "     y      ", " vv yyy vv  ", " vvvvyvvvv  ", "  vvvvvvv   ", " vkvvvvvkv  ", " vpwwkwwpv  ", "  vwwwwwv   ", " ppppppppp  ", "pppbpppbppp ", "  odododo   ", "  dododod   ", "   ododo    ", "    dod     "])), "콘에 담긴 아기 곰", "rare"],
  [mask("glasses.sugar-stars", (b) => { const s = isSide(b); for (const [x, c] of s ? [[30, "#ffd860"]] as const : [[18.4, "#ffd860"], [29.6, "#f8a8cc"]] as const) { b.shape("head", c, star(x, 21.6, s ? 5 : 6.4, s ? 2.8 : 3.4), { z: Z.glasses }); b.shape("head", "#8c78d8", star(x, 21.6, s ? 3 : 4, 2), { z: Z.glasses + 0.1, cast: false }); b.dot("head", "#ffffff", s ? 19 : x < 24 ? 12 : 19, 14, 1, 1, Z.glasses + 0.2); } }), "별사탕 안경", "uncommon"],
] };

export const DESSERT = [shortcake, soda, choco, taiyaki, icecream] as const satisfies readonly ThemeSet[];
