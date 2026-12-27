import { beast } from "../beasts";
import { hat, shoes } from "../gear";
import { held } from "../held";
import { outfit } from "../outfits";
import { dressed, each, extra, hemline, mask } from "../splendor";
import { wheel } from "../wings";
import { crossCollar } from "./folklore";
import { band, bell, belt, both, bow, capelet, cowl, cuffs, dome, ellipse, front, gloves, GOLD, INK, isBack, isSide, mirror, pack, puffs, star, stripes, tails, Z, type Brush, type Point, type ThemeSet } from "./kit";

// 강호 상자: 검선, 독문의 약사, 그믐밤 자객, 호랑이 권사, 깃털 부채의 군사
const JADE = "#6cc4a0";
const pad = (rows: readonly string[]) => { const w = Math.max(...rows.map((r) => r.length)); return rows.map((r) => r.padEnd(w)); };
/** 가운데에서 바깥으로 뻗은 뾰족한 막대. 등 뒤로 펼친 검과 깃에 쓴다. */
const ray = (deg: number, from: number, to: number, w: number, point = w * 2, cy = 24): Point[] => {
  const a = (deg * Math.PI) / 180, [u, v] = [Math.cos(a), Math.sin(a)], at = (r: number, s: number) => [r * u - s * v, cy + r * v + s * u] as const;
  return [at(from, -w), at(to - point, -w), at(to, 0), at(to - point, w), at(from, w)];
};
/** 허리에서 바람에 날리는 긴 띠 */
const streamers = (b: Brush, color: string, tip: string) => {
  const z = isBack(b) ? Z.cape + 1 : Z.behind + 1;
  for (const p of isSide(b) ? [[[20, 35], [12, 36], [3, 42], [-3, 51], [1, 50], [7, 45], [14, 40], [20, 38]]] as Point[][] : [[[18, 35], [9, 37], [2, 43], [-4, 53], [1, 51], [6, 46], [12, 41], [19, 38]]] as Point[][]) { b.shape("torso", color, p, { z, soft: true, fade: { to: tip, from: 38, until: 53 } }); if (!isSide(b)) b.shape("torso", color, mirror(p), { z, soft: true, lift: -0.1, fade: { to: tip, from: 38, until: 53 } }); }
};

const immortal: ThemeSet = { id: "sword-immortal", name: "구름 위의 검선", pieces: [
  [outfit("outfit.sword-immortal", {
    top: "#f0f4fc", sleeve: "#f0f4fc", pants: "#a8c0e4", hem: 40, flare: 1, skirt: { color: "#f0f4fc", hem: 55, flare: 7, trim: "#5c90d4" }, dye: { main: "#f0f4fc", sub: "#5c90d4" },
    extra(b) {
      bell(b, "#f0f4fc", "#5c90d4", 5.6, 50); crossCollar(b, "#5c90d4"); belt(b, "#3c64ac", JADE); streamers(b, "#a8d0f4", "#5c90d4");
      if (front(b)) { b.shape("torso", "#5c90d4", [[22.4, 37], [25.6, 37], [27, 54], [21, 54]], { z: Z.coat + 2 }); for (const [x, y] of [[23.4, 49], [25.2, 51], [22, 51.6]] as const) b.shape("torso", "#f0f4fc", ellipse(x, y, 1.4, 1), { z: Z.coat + 2.1, cast: false }); }
      if (isBack(b)) for (const [x, y, r] of [[24, 45, 3], [20.6, 47, 2.2], [27.4, 47, 2.2]] as const) b.shape("torso", "#8cb8ec", ellipse(x, y, r, r * 0.7), { z: Z.cape + 0.5, cast: false });
    },
  }), "구름 무늬 백의", "epic"],
  [hat("hat.silver-topknot", (b) => {
    b.shape("head", b.colors.hair, ellipse(24, 0, 5.4, 5), { grain: "hair", z: Z.hat - 0.1 }); b.shape("head", "#c4d0e8", [[17.4, 4.6], [18.6, -2], [21.4, 0.6], [24, -8], [26.6, 0.6], [29.4, -2], [30.6, 4.6], [24, 6.6]], { lift: 0.14 }); b.shape("head", "#5c90d4", ellipse(24, 1.4, 1.8, 2.4), { z: Z.hat + 0.1 }); b.dot("head", "#ffffff", 15, 0, 1, 1, Z.hat + 0.2);
    b.shape("head", "#e8f0fc", [[10, 2], [38, 0], [38, 1.6], [10, 3.6]], { z: Z.hat - 0.05 }); b.shape("head", "#5c90d4", ellipse(39, 0.8, 1.8, 1.8), { z: Z.hat });
    const tail: Point[] = [[17, 4], [12, 8], [8, 16], [7, 27], [10, 26], [12, 17], [18, 8]]; for (const p of isSide(b) ? [tail] : [tail, mirror(tail)]) b.shape("head", "#a8d0f4", p, { z: isBack(b) ? Z.hat : Z.behind + 2, soft: true, fade: { to: "#5c90d4", from: 10, until: 27 } });
    b.spark("head", "#ffffff", 13, -3, 0); b.spark("head", "#e0f0ff", 19, -1, 1);
  }, true), "은빛 상투관", "rare"],
  [dressed(shoes("shoes.cloud-step", "#f0f4fc", "#5c90d4", 49, "#5c90d4"), (b) => each(b, (leg, x) => { for (const [d, y, r] of [[-3.4, 56, 2.4], [0, 57, 2.6], [3.6, 56, 2.4]] as const) b.shape(leg, "#d8e8fc", ellipse(x + d, y, r, r * 0.8), { z: Z.shoes + 1 }); })), "구름 딛는 신", "uncommon"],
  [wheel("back.seven-swords", (put) => { for (let i = 0; i < 7; i++) { const a = -4 + i * 31.4, mid = i === 3; put(mid ? "#e8f4ff" : "#c4dcf8", ray(a, 11, mid ? 31 : 27, 1.5, 4), { fade: { to: "#7cb0f0", from: 34, until: 10 } }); put("#ffffff", ray(a, 12, mid ? 28 : 24, 0.45), { cast: false }); put(GOLD, ray(a, 9.6, 11.6, 2.8, 0.1)); put("#3c64ac", ray(a, 5.6, 9.8, 0.9, 0.1)); } }), "하늘을 도는 일곱 검", "epic"],
  [held("hand.azure-jian", 16, (h) => { h.put("#d8ecff", [[-1.7, 5], [1.7, 5], [1.5, 34], [0, 38.4], [-1.5, 34]], { lift: 0.2, fade: { to: "#6ca4ec", from: 32, until: 4 } }); h.line("#ffffff", 0, 6, 0, 35, 0.8, { cast: false }); h.put(GOLD, [[-5, 5.6], [-2.4, 3], [2.4, 3], [5, 5.6], [2, 5.4], [-2, 5.4]]); h.put(JADE, ellipse(0, 4.2, 1.4, 1.3)); h.line("#3c64ac", 0, -4, 0, 3, 2.2); h.put(GOLD, ellipse(0, -4.6, 1.8, 1.5)); h.line("#c84458", 0, -5.6, -3, -10, 1.8); h.line("#e87080", -3, -9, -5, -12, 2.4); }), "푸른 기운의 장검", "rare"],
  [beast("pet.white-crane", -15, 14, { w: "#fbfcff", s: "#c0d0e8", k: INK, r: "#dc4450", y: "#e8b050", n: "#3c4668" }, pad(["         rrr  ", "        wwkwyy", "        nw    ", "        nw    ", "  ss    nw    ", " swwss  nww   ", "swwwwwswwww   ", " swwwwwwwww   ", "nnswwwwwww    ", "nnnnwwwww     ", "  nn  yy      ", "      y y     ", "      y y     ", "      y  y    ", "     yy  yy   "]), pad(["         rrr  ", "        wwkwyy", " s      nw    ", " ss     nw    ", " sws    nw    ", " swws   nww   ", "  swwwswwww   ", "  swwwwwwww   ", "nnswwwwwww    ", "nnnnwwwww     ", "  nn  yy      ", "      y y     ", "      yy      ", "      y       ", "     yy       "])), "붉은 이마의 학", "epic"],
  [extra("accessory.jade-pendant", (b) => { if (isBack(b)) return; const x = isSide(b) ? 25 : 19; b.shape("torso", GOLD, [[x - 0.6, 36], [x + 0.6, 36], [x + 0.6, 41], [x - 0.6, 41]], { z: Z.arm + 2, cast: false }); b.shape("torso", JADE, ellipse(x, 43, 3.4, 3.4), { z: Z.arm + 2 }); b.shape("torso", "#e8fff0", ellipse(x, 43, 1.2, 1.2), { z: Z.arm + 2.1, cast: false }); for (const d of [-1.2, 1]) b.shape("torso", "#5c90d4", [[x + d - 0.6, 46], [x + d + 0.8, 46], [x + d + 0.8, 53], [x + d - 0.8, 53]], { z: Z.arm + 1.9 }); }), "허리에 찬 옥패", "uncommon"],
] };

const poison: ThemeSet = { id: "poison-apothecary", name: "독문의 약사", pieces: [
  [outfit("outfit.poison-robe", {
    top: "#5c3c7c", sleeve: "#5c3c7c", pants: "#342850", hem: 44, flare: 3, dye: { main: "#5c3c7c", sub: "#7cc454" },
    extra(b) {
      tails(b, "#4a3068", "#7cc454", 55, 4.4, "#7cc454"); bell(b, "#5c3c7c", "#7cc454", 3.8, 47); crossCollar(b, "#7cc454"); belt(b, "#2c2040", "#b8f07c");
      capelet(b, "#3c2858", { to: 34, wide: 3, points: 5, trim: "#b8f07c" });
      if (front(b)) for (const [x, c] of [[15, "#e85c9c"], [19, "#7ce0c4"]] as const) { b.dot("torso", c, x, 25, 1, 2, Z.coat + 4); b.dot("torso", "#f8f0dc", x, 24, 1, 1, Z.coat + 4); }
    },
  }), "보랏빛 약사복", "rare"],
  [hat("hat.veiled-conical", (b) => {
    b.shape("head", "#7c5c9c", [[4, 11], [18, -1], [24, -5.6], [30, -1], [44, 11], [34, 13.6], [24, 14.4], [14, 13.6]]); for (const x of [10, 17, 31, 38]) b.shape("head", "#4a3068", [[24 + (x - 24) * 0.12, -4], [24 + (x - 24) * 0.12 + 0.8, -4], [x + 0.9, 12.6], [x - 0.6, 12.6]], { z: Z.hat + 0.1, cast: false });
    b.shape("head", "#b8f07c", ellipse(24, -5.6, 2.2, 2), { z: Z.hat + 0.2 });
    const cloth: Point[] = isSide(b) ? [[8, 12], [20, 13], [19, 34], [7, 36]] : [[5.4, 11.6], [12.6, 13], [13.4, 34], [6, 36]]; for (const p of isSide(b) ? [cloth] : [cloth, mirror(cloth)]) { b.shape("head", "#a884d0", p, { z: Z.hat - 0.2, grain: "cloth", fade: { to: "#e0ccf4", from: 14, until: 36 } }); }
    if (isBack(b)) b.shape("head", "#a884d0", [[8, 12], [40, 12], [42, 35], [24, 37], [6, 35]], { z: Z.hat - 0.1, grain: "cloth", fade: { to: "#e0ccf4", from: 14, until: 37 } });
  }), "너울 드리운 삿갓", "epic"],
  [dressed(shoes("shoes.viper-boots", "#3c2858", "#7cc454", 45, "#7cc454"), (b) => each(b, (leg, x) => { for (const y of [47.6, 50, 52.4]) b.shape(leg, "#7cc454", [[x - 2.6, y + 1], [x, y], [x + 2.6, y + 1], [x, y + 1.6]], { z: Z.shoes + 1, cast: false }); })), "뱀이 감긴 장화", "uncommon"],
  [pack("back.herb-cabinet", (b, put) => {
    put("#4c2c34", [[8, 8], [40, 8], [40, 46], [8, 46]], 0); put("#8c5444", [[5, 4], [43, 4], [40, 9], [8, 9]], 0.1);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = 10 + i * 7.2, y = 11 + j * 8.6; put((i + j) % 3 ? "#a8684c" : "#c48458", [[x, y], [x + 6.2, y], [x + 6.2, y + 7.2], [x, y + 7.2]], 0.1); put(GOLD, ellipse(x + 3.1, y + 4, 0.9, 0.9), 0.2, { cast: false }); }
    for (const [x, c] of [[4, "#7cc454"], [44, "#e85c9c"]] as const) { put(c, ellipse(x, 24, 3.6, 4.2), 0.3); put(c, ellipse(x, 18.4, 2.2, 2.4), 0.3); put("#8c5444", [[x - 0.9, 14], [x + 0.9, 14], [x + 0.9, 17], [x - 0.9, 17]], 0.4); }
    for (const [x, h, c] of [[13, 10, "#5c9c48"], [20, 14, "#7cc454"], [28, 11, "#5c9c48"], [35, 15, "#b870d8"]] as const) { put(c, [[x - 3, 5], [x - 2.4, 5 - h * 0.7], [x, 5 - h], [x + 2.4, 5 - h * 0.6], [x + 3, 5]], -0.1, { soft: true }); }
  }), "약초 궤짝", "epic"],
  [held("hand.serpent-cane", 10, (h) => { h.line("#4c2c34", 0, -8, 0, 30, 2.2); for (let i = 0; i < 6; i++) { const y = -2 + i * 5; h.line("#7cc454", i % 2 ? 2.6 : -2.6, y, i % 2 ? -2.6 : 2.6, y + 5, 2.6); } h.put("#7cc454", [[-3, 28], [-6, 33], [-3, 38], [3, 39], [8, 35], [7, 31], [2, 30]], { lift: 0.1 }); h.put("#b8f07c", [[2, 31], [7, 31.6], [6.4, 33], [2, 33]], { cast: false }); h.put("#f05c84", ellipse(3.4, 35.6, 1.2, 1.2), { cast: false }); h.line("#f05c84", 7.6, 32.4, 11, 31, 0.9); }), "독사 지팡이", "rare"],
  [beast("pet.jade-scorpion", -15, 28, { g: "#5cb878", l: "#b0f0a8", d: "#2c6c58", p: "#d070e8", k: INK }, pad(["   ddd         ", "  dg gd    gg  ", "  g   p   g  g ", " dg       gg   ", " gg      gg  g ", " gdg  ggggg  gg", "  ggdglglgkg  g", "   ggglglglggg ", "   d d d d     ", "  d d d d      "]), pad(["    ddd        ", "   dg gd    gg ", "   g   p   g  g", "  dg       gg  ", "  gg      gg  g", " gdg  ggggg  gg", "  ggdglglgkg  g", "   ggglglglggg ", "    d d d d    ", "   d d d d     "])), "비취 전갈", "rare"],
  [mask("glasses.sheer-veil", (b) => { const s = isSide(b); b.shape("head", "#b890dc", s ? [[24, 24], [31.6, 23.6], [32, 30], [26, 34], [22, 31]] : [[15.6, 24], [32.4, 24], [32, 30], [24, 35], [16, 30]], { z: Z.glasses, grain: "cloth", fade: { to: "#f0e0fc", from: 24, until: 35 } }); b.dot("head", "#b8f07c", s ? 19 : 15, 16, 2, 1, Z.glasses + 1); }), "입가의 비단 너울", "uncommon"],
] };

const assassin: ThemeSet = { id: "moonless-assassin", name: "그믐밤 자객", pieces: [
  [outfit("outfit.night-garb", {
    top: "#2c3050", sleeve: "#2c3050", pants: "#22243c", hem: 41, flare: 1.4, dye: { main: "#2c3050", sub: "#c43848" },
    extra(b) {
      crossCollar(b, "#4c5480"); belt(b, "#c43848", "#d8dce8"); gloves(b, "#1c1e34"); puffs(b, "#4c5480", 3.6);
      for (const leg of ["legL", "legR"] as const) for (const y of [29, 31]) b.dot(leg, "#4c5480", isSide(b) ? 14 : leg === "legL" ? 12 : 17, y, 3, 1, Z.legs + 1);
      if (!isBack(b)) { b.shape("torso", "#8c94bc", isSide(b) ? [[24, 31], [27.6, 31], [27, 35], [24, 35]] : [[20, 31.6], [28, 31.6], [27, 36], [21, 36]], { z: Z.coat + 1 }); stripes(b, "#5c6490", [22], 2); }
      both(b, "torso", "#c43848", isSide(b) ? [[21, 37], [24, 37], [21, 50], [18, 49]] : [[19, 37], [21.4, 37], [19, 50], [16, 48]], { z: Z.coat + 2, grain: "cloth" });
    },
  }), "어둠에 녹는 야행복", "rare"],
  [hat("hat.ninja-hood", (b) => { cowl(b, "#2c3050", { deep: 28, trim: "#4c5480" }); if (!isBack(b)) { const x = isSide(b) ? 27 : 24; b.shape("head", "#c4cce0", [[x - 6, 9], [x + 6, 9], [x + 5, 13], [x, 14.6], [x - 5, 13]], { z: Z.hat + 1 }); b.shape("head", "#c43848", star(x, 11.4, 2.3), { z: Z.hat + 1.1, cast: false }); } const k = isBack(b) ? -1 : 1; for (const [x, y, u, v] of [[9, 14, -2, 20], [10, 16, 1, 29]] as const) { const p: Point[] = [[14, y], [x, y], [u, v], [u + 3, v + 1.6], [x + 2, y + 4], [14, y + 3]]; b.shape("head", "#c43848", k < 0 ? mirror(p) : p, { z: Z.hat - 0.3, soft: true, grain: "cloth" }); } }), "은빛 이마 가리개", "rare"],
  [dressed(shoes("shoes.silent-tabi", "#22243c", "#c43848", 46, "#4c5480"), (b) => each(b, (leg, x) => { for (const y of [48, 50.6]) b.shape(leg, "#c43848", [[x - 2.6, y], [x + 2.6, y - 1], [x + 2.6, y], [x - 2.6, y + 1]], { z: Z.shoes + 1, cast: false }); b.shape(leg, "#8c94bc", [[x - 0.4, 54.4], [x + 0.6, 54.4], [x + 0.6, 57], [x - 0.4, 57]], { z: Z.shoes + 1, cast: false }); })), "발소리 없는 버선신", "uncommon"],
  [wheel("back.great-shuriken", (put) => { for (let i = 0; i < 4; i++) { const a = 45 + i * 90, at = (r: number, d: number) => { const t = ((a + d) * Math.PI) / 180; return [Math.cos(t) * r, 24 + Math.sin(t) * r] as const; }; put("#5c6484", [at(6, -45), at(17, -16), at(29, 0), at(19, 12), at(6, 45)], { lift: 0.05 }); put("#c8d0e4", [at(7, 10), at(18, 9), at(29, 0), at(16, -4)], { cast: false, lift: 0.1 }); } put("#2c3050", ellipse(0, 24, 7.4, 7.4)); put("#c43848", ellipse(0, 24, 5, 5), { cast: false }); put("#22243c", ellipse(0, 24, 2.6, 2.6), { cast: false }); }), "등에 멘 거대 수리검", "epic"],
  [held("hand.chain-sickle", 12, (h) => { h.line("#4c3040", 0, -6, 0, 18, 2.4); h.put("#c43848", [[-1.5, 9], [1.5, 9], [1.5, 13], [-1.5, 13]], { cast: false }); h.put("#c8d0e4", [[-2, 16], [-2, 20.4], [6, 24], [14, 22], [19, 13], [13, 17.4], [6, 18.6]], { lift: 0.12 }); h.line("#ffffff", 3, 22, 13, 21, 0.8, { cast: false }); for (let i = 0; i < 8; i++) { const t = i / 7; h.put(i % 2 ? "#8c94b0" : "#c8d0e4", ellipse(-1 + Math.sin(t * 4) * 7, -7 - t * 1.5 + Math.cos(t * 5) * 1.4, 1.3, 1)); } }), "사슬 달린 낫", "epic"],
  [beast("pet.night-weasel", -15, 30, { k: "#343a5c", l: "#6c78a8", y: "#ffd850", r: "#d84458", w: "#d8dcf0", n: INK }, pad(["           kk k ", "          kkkkkk", "kk        kykkyk", "kkk      rrkwwk ", " kkk  kkkkrrw   ", "  kkkkllkkkkr   ", "   kkkkllkkkk   ", "    k  k  k k   ", "   kk kk kk kk  "]), pad(["           kk k ", "          kkkkkk", "          kykkyk", "kkk      rrkwwk ", "kkkk  kkkkrrw r ", "  kkkkllkkkk    ", "   kkkkllkkkk   ", "     k k   kk   ", "    kk kk   kk  "])), "복면 족제비", "uncommon"],
  [extra("accessory.crimson-muffler", (b) => { const c = "#c43848", z = Z.head + 1, k = isBack(b) ? -1 : 1; b.shape("torso", c, isSide(b) ? [[17.6, 25], [30.6, 25], [30, 32], [19, 33.4]] : [[14.6, 28], [19, 25], [29, 25], [33.4, 28], [31.4, 33], [24, 34.6], [16.6, 33]], { z, grain: "cloth" }); for (const [p, l] of [[[[17, 28], [6, 27], [-6, 32], [-16, 30], [-22, 34], [-14, 37], [-4, 37], [8, 33], [17, 32]], 0], [[[17, 30], [8, 33], [0, 40], [-9, 43], [-5, 47], [4, 45], [12, 38], [18, 34]], -0.15]] as const) b.shape("float", c, k < 0 ? mirror(p) : p, { z: isBack(b) ? z : Z.behind + 1, soft: true, grain: "cloth", lift: l, fade: { to: "#6c2040", from: 28, until: 46 } }); }), "바람 가르는 붉은 목도리", "epic"],
] };

const tiger: ThemeSet = { id: "tiger-fist", name: "호랑이 권사", pieces: [
  [outfit("outfit.tiger-gi", {
    top: "#e08438", sleeve: "#e08438", pants: "#f4ead4", hem: 40, flare: 1.6, short: true, dye: { main: "#e08438", sub: "#f4ead4" },
    extra(b) {
      crossCollar(b, "#f4ead4"); belt(b, "#3c2838", "#3c2838"); cuffs(b, "#f4ead4");
      if (front(b)) for (const d of [0, 2.6]) b.shape("torso", "#3c2838", [[23 + d, 37], [25 + d, 37], [23 + d * 1.6, 48], [21.4 + d * 1.6, 47]], { z: Z.coat + 3 });
      for (const [x, y] of isSide(b) ? [[13, 23], [13, 25], [16, 26]] : [[12, 21], [13, 24], [18, 21], [18, 24]]) b.dot("torso", "#3c2838", x!, y!, 2, 1, Z.coat + 1);
      if (isBack(b)) { b.shape("torso", "#f4ead4", ellipse(24, 34, 4.6, 4.6), { z: Z.cape }); for (const [x, y, w, h] of [[14, 20, 4, 1], [14, 22, 4, 1], [14, 24, 4, 1], [15, 20, 1, 5]] as const) b.dot("torso", "#3c2838", x, y, w, h, Z.cape + 1); }
    },
  }), "호랑이 무늬 도복", "rare"],
  [hat("hat.fighter-band", (b) => { band(b, "#f4ead4", 11, 3); if (!isBack(b)) { const x = isSide(b) ? 29 : 24; b.shape("head", "#c83c3c", ellipse(x, 13.4, 2, 1.8), { z: Z.hat + 0.1, cast: false }); } const k = isBack(b) || isSide(b) ? 1 : 1; for (const p of [[[14, 12], [6, 11], [-3, 16], [-7, 23], [-3, 23], [3, 18], [14, 15]], [[14, 13], [8, 17], [3, 26], [2, 33], [5, 32], [9, 22], [15, 16]]] as const) b.shape("head", "#f4ead4", k > 0 && isBack(b) ? mirror(p) : p, { z: isBack(b) ? Z.hat + 0.2 : Z.behind + 3, soft: true, grain: "cloth" }); both(b, "head", "#e08438", isSide(b) ? [[16, 12], [18, 3], [23, 9]] : [[13.4, 12], [12.6, 2], [19.4, 7.6]], { z: Z.hat - 0.1 }); both(b, "head", "#f8c8a0", isSide(b) ? [[17.6, 10], [18.6, 5.4], [21, 9]] : [[14.8, 10], [14.4, 5.4], [17.8, 8]], { z: Z.hat, cast: false }); }, true), "펄럭이는 이마띠와 귀", "uncommon"],
  [dressed(shoes("shoes.kungfu-slippers", "#2c2434", "#f4ead4", 54), (b) => each(b, (leg, x) => { b.shape(leg, "#f4ead4", [[x - 2.6, 45], [x + 2.6, 45], [x + 2.2, 54], [x - 2.2, 54]], { z: Z.shoes - 0.2 }); for (const y of [46.4, 49, 51.6]) b.shape(leg, "#e08438", [[x - 2.6, y], [x + 2.6, y + 1.2], [x + 2.6, y + 2], [x - 2.6, y + 0.8]], { z: Z.shoes - 0.1, cast: false }); })), "행전 두른 무술화", "uncommon"],
  [wheel("back.tiger-spirit", (put) => {
    const both2 = (c: string, p: readonly Point[], paint = {}) => { put(c, p, paint); put(c, p.map(([x, y]) => [-x, y] as const).reverse(), paint); };
    both2("#e8903c", [[-22, 36], [-25, 46], [-20, 50], [-12, 45]]); both2("#f8c8a0", [[-20.6, 40], [-22, 45.4], [-19.4, 47], [-15, 44]], { cast: false });
    put("#e8903c", [[-24, 32], [-22, 41], [-12, 46], [0, 47], [12, 46], [22, 41], [24, 32], [21, 20], [12, 11], [0, 8], [-12, 11], [-21, 20]], { fade: { to: "#f8d870", from: 30, until: 8 } });
    both2("#3c2838", [[-25, 32], [-17, 31], [-24, 28.6]], { cast: false }); both2("#3c2838", [[-24, 25], [-16, 26], [-22, 21]], { cast: false }); both2("#3c2838", [[-19, 43.6], [-12, 38], [-14.6, 45]], { cast: false }); for (const x of [-4, 0, 4]) put("#3c2838", [[x - 1.2, 47], [x + 1.2, 47], [x * 0.7, 40]], { cast: false });
    both2("#fff8d0", [[-16, 35], [-9, 37], [-6.4, 32], [-13, 31]]); both2("#c83c3c", ellipse(-10.6, 34, 1.5, 2), { cast: false });
  }), "등 뒤의 호랑이 기운", "epic"],
  [held("hand.tiger-claw", 0, (h) => { h.put("#e08438", [[-4.4, -4], [-5, 4], [-2, 7], [4, 7], [6, 3], [5, -4], [0, -6]], { grain: "hair" }); for (const y of [-2, 1]) h.line("#3c2838", -4.4, y, 0, y + 0.6, 1.2, { cast: false }); h.put(GOLD, [[-5, 5], [6, 5], [6, 8], [-5, 8]]); for (const x of [-3.4, 0.4, 4.2]) h.put("#e8f0fc", [[x - 1.2, 7], [x + 1.2, 7], [x + 2, 14], [x + 4, 20], [x - 0.4, 15]], { lift: 0.16 }); h.put("#c83c3c", ellipse(0.5, 6.4, 1.3, 1.2), { cast: false }); }), "강철 호랑이 발톱", "epic"],
  [beast("pet.kungfu-monkey", -15, 25, { b: "#8c5838", d: "#5c3830", l: "#f4c898", k: INK, r: "#d84440", y: "#f0c050", w: "#fff4e0" }, pad(["   bbbbb      ", "  bbbbbbb   y ", " brrrrrrrb y  ", " lblllllbly   ", " lblklkkbyl   ", "  bllkllby    ", "   llrll y    ", "  bbyybby     ", " bbbyybyb     ", " b bbbyb d    ", "  bbbybb d    ", "  dyb bd  d   ", " yd    d dd   ", "  dd  dd d    "]), pad(["   bbbbb   y  ", "  bbbbbbb  y  ", " brrrrrrrb y  ", " lblllllbl y  ", " lblklklblby  ", "  bllkllbbby  ", "   llrll   y  ", "  bbyybb   y  ", " bbbyybb   y  ", " b bbbb  d y  ", "  bbbbbb d    ", "  db  bd  d   ", "  d   d  dd   ", " dd   dd d    "])), "봉술 익힌 원숭이", "rare"],
  [extra("accessory.prayer-beads", (b) => { const n = isSide(b) ? 5 : 9; for (let i = 0; i < n; i++) { const k = i / (n - 1), x = isSide(b) ? 19.6 + k * 8.6 : 16 + k * 16, y = 29 + Math.sin(k * Math.PI) * (isBack(b) ? 1 : 8.6); b.shape("torso", i === (n - 1) / 2 ? "#e8b84c" : "#a8483c", ellipse(x, y, i === (n - 1) / 2 ? 2.4 : 2, i === (n - 1) / 2 ? 2.4 : 2), { z: Z.head + 1 + i * 0.01, lift: 0.1 }); } }), "굵은 염주", "uncommon"],
] };

const strategist: ThemeSet = { id: "feather-strategist", name: "깃털 부채의 군사", pieces: [
  [outfit("outfit.strategist-robe", {
    top: "#2c7c80", sleeve: "#2c7c80", pants: "#24485c", hem: 54, flare: 5.6, inner: "#f4f0e0", dye: { main: "#2c7c80", sub: "#e8c878" },
    extra(b) {
      bell(b, "#2c7c80", "#e8c878", 5, 50); crossCollar(b, "#f4f0e0"); belt(b, "#e8c878", "#c85048"); hemline(b, "#e8c878", 5, 55, 3.4);
      both(b, "torso", "#e8c878", isSide(b) ? [[26, 30], [28, 30], [28, 53], [26, 53]] : [[20, 29], [22, 29], [21, 53], [18.6, 53]], { z: Z.coat + 1.4 });
      if (isBack(b)) { b.shape("torso", "#e8c878", ellipse(24, 41, 5, 5), { z: Z.cape }); b.shape("torso", "#f4f0e0", ellipse(24, 41, 4, 4), { z: Z.cape + 0.1, cast: false }); b.shape("torso", "#24485c", [[24, 37], [28, 39], [28, 43], [24, 45], [26, 43], [24, 41], [22, 39]], { z: Z.cape + 0.2, cast: false }); }
    },
  }), "군사의 청록 도포", "rare"],
  [hat("hat.strategist-cap", (b) => { dome(b, "#24485c", { top: -2, y: 12 }); for (const x of [18, 24, 30]) b.shape("head", "#e8c878", [[24 + (x - 24) * 0.6 - 0.6, -1.6], [24 + (x - 24) * 0.6 + 0.6, -1.6], [x + 0.7, 11.6], [x - 0.7, 11.6]], { z: Z.hat + 0.1, cast: false }); band(b, "#f4f0e0", 10, 3, Z.hat + 0.2); if (!isBack(b)) { const x = isSide(b) ? 29 : 24; b.shape("head", JADE, [[x, 9], [x + 2.6, 12], [x, 15.4], [x - 2.6, 12]], { z: Z.hat + 0.3 }); } both(b, "head", "#f4f0e0", isSide(b) ? [[15, 13], [18, 13], [14, 30], [11, 29]] : [[13, 13], [15.6, 13], [13, 30], [10, 29]], { z: Z.hat - 0.2, grain: "cloth" }); }), "비단 윤건", "uncommon"],
  [dressed(shoes("shoes.scholar-boots", "#24485c", "#f4f0e0", 47, "#e8c878"), (b) => each(b, (leg, x) => { b.shape(leg, "#e8c878", [[x + 0.6, 53.6], [x + 3.6, 52.4], [x + 4, 55.6], [x + 0.6, 56]], { z: Z.shoes + 1 }); })), "코가 들린 목화", "uncommon"],
  [wheel("back.eight-trigrams", (put) => {
    put("#24485c", ellipse(0, 24, 24, 24)); put("#e8c878", ellipse(0, 24, 22.4, 22.4), { cast: false }); put("#1c3448", ellipse(0, 24, 21, 21), { cast: false });
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, [u, v] = [Math.cos(a), Math.sin(a)]; for (let j = 0; j < 3; j++) { const r = 12.6 + j * 2.9, half = 3.2 + j * 0.5; const seg = (s: number, e: number): Point[] => [[u * r - v * s, 24 + v * r + u * s], [u * (r + 1.7) - v * s, 24 + v * (r + 1.7) + u * s], [u * (r + 1.7) - v * e, 24 + v * (r + 1.7) + u * e], [u * r - v * e, 24 + v * r + u * e]]; if ((i * 5 + j * 3) % 4 > 1) put("#a8f0d8", seg(-half, half), { cast: false }); else { put("#a8f0d8", seg(-half, -0.9), { cast: false }); put("#a8f0d8", seg(0.9, half), { cast: false }); } } }
    put("#f4f0e0", ellipse(0, 24, 9.6, 9.6)); put("#24485c", [[0, 33], [-6, 31], [-9, 24], [-6, 17], [0, 15], [4, 19.6], [0, 24], [-4, 28.4]], { soft: true, cast: false }); put("#24485c", ellipse(4.4, 27, 1.5, 1.5), { cast: false }); put("#f4f0e0", ellipse(-4.4, 21, 1.5, 1.5), { cast: false });
  }), "팔괘진", "epic"],
  [held("hand.feather-fan", 34, (h) => { h.line("#8c5438", 0, -7, 0, 5, 2); h.line("#c85048", 0, -7, -1.4, -14, 1.8); for (let i = 0; i < 9; i++) { const a = ((168 - i * 19.4) * Math.PI) / 180, [u, v] = [Math.cos(a), Math.sin(a)], r = 16.5 - Math.abs(i - 4) * 0.7; h.put(i % 2 ? "#fbfaf4" : "#e4ece8", [[0, 4], [u * r * 0.6 - v * 2.4, 6 + v * r * 0.6 + u * 2.4], [u * r, 6 + v * r], [u * r * 0.6 + v * 2.4, 6 + v * r * 0.6 - u * 2.4]], { soft: true, fade: { to: "#2c7c80", from: 16, until: 28 } }); } h.put(GOLD, ellipse(0, 6, 3.6, 3)); h.put(JADE, ellipse(0, 6, 1.6, 1.5), { cast: false }); }), "백 가지 꾀의 깃부채", "epic"],
  [beast("pet.paper-cranes", -15, 4, { w: "#fbf8ee", s: "#c4d4d4", r: "#e87c74", p: "#f8c0b4", g: "#6cb8ac", l: "#b8e8dc" }, pad(["    w          ", "   ww     g    ", "s  wws   gg    ", "sswwwss  llg   ", "  wwwwsw gllgg ", "   sww  g ll   ", "    s     g    ", "               ", "      r        ", "     rr        ", "  r  ppr       ", "  rrpppprr     ", "    ppr        ", "     r         "]), pad(["               ", "               ", "s  www    g    ", "sswwwwss  gg   ", "  wwwwsw  llg  ", "  wwws   gllgg ", "  ww    g ll   ", "   w      g    ", "               ", "  r            ", "  rrppprr      ", "    pppr       ", "    prr        ", "    rr         "])), "종이학 세 마리", "rare"],
  [extra("accessory.war-scrolls", (b) => { const x = isSide(b) ? 18 : isBack(b) ? 31 : 17; for (const [d, c, h] of [[-3.4, "#c85048", 0], [0, "#2c7c80", -2], [3.4, "#8c5438", 0.6]] as const) { b.shape("torso", "#f4ead0", [[x + d - 1.5, 36 + h], [x + d + 1.5, 36 + h], [x + d + 1.5, 46], [x + d - 1.5, 46]], { z: Z.arm + 2 }); b.shape("torso", c, [[x + d - 1.6, 39.4 + h], [x + d + 1.6, 39.4 + h], [x + d + 1.6, 41.4 + h], [x + d - 1.6, 41.4 + h]], { z: Z.arm + 2.1, cast: false }); b.shape("torso", GOLD, ellipse(x + d, 35.6 + h, 1.2, 1), { z: Z.arm + 2.2 }); } bow(b, "torso", "#e8c878", x, 43, 3, Z.arm + 3, 4); }), "비단 주머니와 계책", "uncommon"],
] };

export const WUXIA = [immortal, poison, assassin, tiger, strategist] as const satisfies readonly ThemeSet[];
