import { beast } from "../beasts";
import { hat, shoes } from "../gear";
import { cut } from "../hairbook";
import { crownlet, dangle, flowers, garland, loops, pearl, rose, shell } from "../hairpins";
import { gem, grip, held, mirrored } from "../held";
import { outfit } from "../outfits";
import { at, coif, feather as plume, gem as stone, glint, petal, pinStar, type Cut } from "../salon";
import { dressed, each, train, hemline } from "../splendor";
import { plated } from "../wings";
import { band, bell, belt, bloom, both, capelet, crescent, diamond, ellipse, front, GOLD, highCollar, INK, isBack, isSide, pair, PALE, petals, pleats, scales, star, tiers, Z, type Brush, type Piece, type Point, type ThemeSet } from "./kit";

// 신화 세트: 달의 여제, 해의 봉황, 심연의 용왕, 천 년 벚꽃, 흑장미 군주, 별의 인도자.
// 등 장식과 효과는 그림판(plates.ts)이, 반짝임은 effects.ts가 그린다. 한 상자에 한 세트씩 숨겨 둔다.

const hair = (id: string, name: string, color: string, look: Cut): Piece => [coif(`hair.${id}`, look), name, "mythic", color];
/** 옷자락에 수놓은 별. 번갈아 깜빡인다. 좌표는 앞모습 기준이다. */
const sewn = (b: Brush, color: string, spots: readonly (readonly [number, number])[]) => { if (isSide(b)) return; spots.forEach(([x, y], i) => b.spark("torso", color, isBack(b) ? 31 - x : x, y, (i % 2) as 0 | 1)); };
const midX = (b: Brush) => (isSide(b) ? 29 : 24);
/** 이마 앞에 세우는 보석. 뒤에서는 보이지 않는다. */
const browGem = (b: Brush, color: string, y = 12, r = 2.2) => { if (isBack(b)) return; const x = midX(b); b.shape("head", GOLD, diamond(x, y, r + 1.2, r + 1.8), { z: Z.hat + 1 }); b.shape("head", color, diamond(x, y, r * 0.8, r), { z: Z.hat + 1.1, cast: false, lift: 0.2 }); b.dot("head", "#ffffff", Math.round(x / 1.5) - 1, Math.round(y / 1.5) - 1, 1, 1, Z.hat + 1.2); };

const lunar: ThemeSet = { id: "lunar-empress", name: "달의 여제", effect: ["effect.moon-court", "여덟 달의 행차"], pieces: [
  [outfit("outfit.lunar-empress", {
    top: "#f4f2ff", sleeve: "#d4d6fa", pants: "#d4d6fa", hem: 36, flare: 0, dress: true, skirt: { color: "#6460bc", hem: 56, flare: 7.4 }, dye: { main: "#6460bc", sub: "#f4f2ff" },
    extra(b) {
      const s = isSide(b);
      train(b, "#4c489c", "#24204c", 10); hemline(b, "#f0cc78", 10, 58);
      b.shape("torso", "#6460bc", s ? [[20.4, 35], [27.4, 35], [31, 55], [15, 55]] : [[19, 35], [29, 35], [37.6, 55], [24, 58], [10.4, 55]], { z: Z.coat - 0.6, grain: "cloth", fade: { to: "#2c2868", from: 40, until: 58 } });
      petals(b, ["#c4c6f4", "#f4f2ff"], 49, 9.4, { half: 3, tip: "#a8b0f0" });
      both(b, "torso", "#f0cc78", s ? [[15.4, 54], [31, 54], [31, 56], [15, 56]] : [[10.4, 53.6], [24, 57], [24, 58.6], [10, 55.4]], { z: Z.coat + 0.1, cast: false });
      bell(b, "#e8e8ff", "#f0cc78", 6, 49); capelet(b, "#fbfaff", { to: 35, wide: 3, trim: "#f0cc78", points: 3 }); belt(b, "#f0cc78", "#8ca0ff");
      if (front(b)) b.shape("torso", "#ffe8a0", crescent(24, 31.4, 3.2), { z: Z.neck + 3, lift: 0.15 });
      if (isBack(b)) b.shape("torso", "#ffe8a0", crescent(24, 46, 6), { z: Z.coat + 3, lift: 0.1 });
      sewn(b, "#fff4c0", [[10, 34], [21, 35], [8, 37], [23, 37], [13, 36], [18, 37]]);
    },
  }), "달빛을 두른 여제의 예복", "mythic"],
  [hat("hat.lunar-crown", (b) => {
    const s = isSide(b), x = s ? 25 : 24;
    band(b, "#e4e8ff", 9.6, 3); both(b, "head", "#f0cc78", s ? [[14, 9], [15, 2], [18, 8]] : [[15, 10], [12.6, 1.6], [18.4, 7.6]], { z: Z.hat + 0.1 }); both(b, "head", "#e4e8ff", s ? [[18, 9], [20, 0], [22, 8]] : [[18, 9], [17.6, -1], [21.4, 8]], { z: Z.hat + 0.2 });
    b.shape("head", "#ffe49a", crescent(x, 0.4, 8), { z: Z.hat + 0.6, lift: 0.18 }); b.shape("head", "#fffbe8", ellipse(x + 2.6, 1, 2.8, 2.8), { z: Z.hat + 0.7, lift: 0.25 });
    for (const [u, v] of s ? [[16, 14], [16, 17], [16, 20]] : [[12.4, 14], [12, 17], [11.8, 20], [35.6, 14], [36, 17], [36.2, 20]]) b.shape("head", "#fffdf4", ellipse(u!, v!, 1.2, 1.3), { z: Z.hat + 0.5, lift: 0.2 });
    browGem(b, "#7c94ff");
  }, true), "초승달을 얹은 은관", "mythic"],
  hair("lunar-empress", "달그림자 여제 머리", "#4c4888", cut("arch", 0.4, ["thin", 31], ["point", 57, 12.6], { tip: "#c8ccff", deco: [loops("top", 5, { charm: stone("#8ca4ff", 2), fat: 2 }), at("two", dangle(pearl(1.6), "#f0cc78")), glint("#ffffff", [[9, 24], [22, 28], [8, 33], [23, 35], [12, 5], [19, 7]])] })),
  [plated("back.lunar-throne"), "달의 옥좌와 하늘 옷자락", "mythic"],
  [held("hand.lunar-scepter", 10, (h) => {
    h.line("#e4e8ff", 0, -10, 0, 20, 1.9); for (const y of [-7, -1, 5, 11, 17]) h.line("#f0cc78", -1.2, y, 1.2, y + 1, 1.4, { cast: false });
    h.put("#f0cc78", mirrored([[0, 22], [3.4, 20], [6.6, 22.6], [4.4, 18], [0, 17]])); h.put("#f0cc78", ellipse(0, 30, 10, 10)); h.put("#343074", ellipse(0, 30, 8.4, 8.4), { cast: false });
    h.put("#fff4c4", [...Array.from({ length: 17 }, (_, i): Point => { const a = ((60 + i * 15) * Math.PI) / 180; return [Math.cos(a) * 7.4, 30 + Math.sin(a) * 7.4]; }), ...Array.from({ length: 13 }, (_, i): Point => { const a = ((290 - i * 18.4) * Math.PI) / 180; return [2.4 + Math.cos(a) * 5.4, 30 + Math.sin(a) * 5.4]; })], { lift: 0.2 });
    h.put("#ffffff", star(2.6, 30, 2.6, 1), { cast: false, lift: 0.3 }); h.put("#e4e8ff", mirrored([[0, 47], [1.6, 41], [0, 39.6]]), { lift: 0.2 }); for (const k of [-1, 1]) { h.put("#e4e8ff", [[k * 10, 33], [k * 14.6, 37], [k * 9.4, 27]]); h.line("#f0cc78", k * 6, 21, k * 7, 13, 0.9); gem(h, "#a8b8ff", k * 7, 11.6, 1.4); }
  }), "보름을 부르는 왕홀", "mythic"],
  [dressed(shoes("shoes.lunar-slippers", "#dcdefc", "#f0cc78", 52), (b) => each(b, (leg, x, k) => { b.shape(leg, "#ffe49a", crescent(x + k, 52.6, 2.4), { z: Z.shoes + 1 }); b.shape(leg, "#f0cc78", [[x - 3, 49], [x + 3, 49], [x + 3, 50.4], [x - 3, 50.4]], { z: Z.shoes + 1 }); })), "달맞이 비단신", "rare"],
  [beast("pet.moon-hare", -15, 24, { w: "#fbfaff", l: "#dcdcf8", d: "#a8a8dc", p: "#f8b8d0", k: INK, y: "#ffe08c", b: "#7c88e8" }, ["     ww  ww   ", "     wp  wp   ", "     wp  wp   ", "     ww  ww   ", "    wwwwwww   ", "    wwywwww   ", "    wkwwwkw   ", "    pwwkwwp   ", "  w bbbbbbb   ", " www wwwyww   ", " wwwwwwwwww   ", "  wwwwwwwww   ", "  dwwdwdwwd   ", "   lll lll    "], ["              ", "     ww  ww   ", "    ww   www  ", "    wp   wpw  ", "    wwwwwww   ", "    wwywwww   ", "    wkwwwkw   ", "    pwwkwwp   ", "  w bbbbbbb   ", " www wwwyww   ", " wwwwwwwwww   ", "  wwwwwwwww   ", "  dwwdwdwwd   ", "   lll lll    "]), "달을 이마에 단 옥토끼", "epic"],
] };

const solar: ThemeSet = { id: "solar-phoenix", name: "해의 봉황", effect: ["effect.firebirds", "쌍둥이 푸른 불새의 춤"], pieces: [
  [outfit("outfit.solar-phoenix", {
    top: "#d03830", sleeve: "#f08038", pants: "#8c1c34", hem: 36, flare: 0, dress: true, skirt: { color: "#d03830", hem: 55, flare: 7 }, dye: { main: "#d03830", sub: "#f08038" },
    extra(b) {
      const s = isSide(b);
      train(b, "#a82434", "#f8a040", 11); hemline(b, "#ffe08c", 11, 58);
      b.shape("torso", "#d03830", s ? [[20.4, 35], [27.4, 35], [31, 55], [15, 55]] : [[19, 35], [29, 35], [37, 55], [24, 58], [11, 55]], { z: Z.coat - 0.6, grain: "cloth", fade: { to: "#ffc850", from: 42, until: 59 } });
      petals(b, ["#ffd868", "#f08038"], 48, 9, { half: 3.4, tip: "#fff0b0" }); bell(b, "#f08038", "#ffe08c", 7, 49); capelet(b, "#ffd060", { to: 34.6, wide: 3, points: 5 }); belt(b, "#fff0b8", "#48c0d8");
      if (front(b)) { b.shape("torso", "#fffbe0", star(24, 31, 3.8, 2.2, 8), { z: Z.head + 0.6 }); b.shape("torso", "#48c0d8", ellipse(24, 31, 1.7, 1.7), { z: Z.head + 0.8, lift: 0.2 }); }
      if (isBack(b)) b.shape("torso", "#ffe08c", star(24, 46, 6, 3.4, 8), { z: Z.coat + 3, lift: 0.1 });
    },
  }), "타오르는 깃의 대례복", "mythic"],
  [hat("hat.solar-crown", (b) => {
    const s = isSide(b), x = s ? 24 : 24;
    for (const [i, deg] of [-64, -42, -21, 0, 21, 42, 64].entries()) { const a = (deg * Math.PI) / 180, l = 17 - Math.abs(i - 3) * 1.7, u = x + Math.sin(a) * l * (s ? 0.7 : 1), v = 8 - Math.cos(a) * l, nx = Math.cos(a) * 2.3, ny = Math.sin(a) * 2.3, m = 0.66; b.shape("head", i % 2 ? "#f08038" : "#d8382c", [[x + Math.sin(a) * 4 - nx * 0.4, 8], [x + (u - x) * m - nx, 8 + (v - 8) * m - ny], [u, v], [x + (u - x) * m + nx, 8 + (v - 8) * m + ny], [x + Math.sin(a) * 4 + nx * 0.4, 8]], { z: Z.hat - 0.3 + (i % 2) * 0.1, fade: { to: "#ffe080", from: 2, until: -8 } }); b.shape("head", "#2c98a8", ellipse(x + (u - x) * 0.8, 8 + (v - 8) * 0.8, 1.2, 1.4), { z: Z.hat, cast: false }); }
    band(b, GOLD, 9, 3.6, Z.hat + 0.3); pair(b, GOLD, [[14, 11], [8, 9], [3.6, 2], [9, 5], [9, 0], [14, 6]], { z: Z.hat + 0.2, lift: 0.1 }, 5); browGem(b, "#ff4c38", 11, 2.6);
  }, true), "일곱 깃의 태양관", "mythic"],
  hair("solar-phoenix", "불새 깃 휘날리는 머리", "#b82c2c", cut("plume", 0.9, ["flame", 29], ["jag", 55, 13.4], { tip: "#ffc850", spikes: [[14, 12, 5, 4, 3], [34, 12, 43, 4, 3]], deco: [at("L", plume("#ffd868")), at("R", plume("#f07834"), 0, 1), glint("#fff4b0", [[9, 30], [22, 33], [7, 25], [24, 27]])] })),
  [plated("back.solar-wings"), "해를 품은 봉황 날개", "mythic"],
  [held("hand.solar-blade", 17, (h) => {
    h.put("#a8242c", [[-3, 7], [-5, 13], [-3.4, 16], [-5.4, 23], [-3, 27], [-3.4, 33], [1, 45], [3.4, 33], [5.4, 28], [3.4, 23], [5, 15], [3, 7]]);
    h.put("#f07834", [[-2, 7], [-3.4, 13], [-2, 16.6], [-3.6, 23], [-1.6, 28], [-1.6, 33], [0.8, 41], [2, 33], [3.6, 27.6], [2, 23], [3.4, 15], [2, 7]], { cast: false, fade: { to: "#ffe070", from: 14, until: 42 } }); h.put("#fffbe0", [[0, 7], [-1, 16], [0.4, 24], [-0.4, 32], [0.8, 38], [1.2, 30], [0.4, 22], [1, 14]], { cast: false, lift: 0.4 });
    grip(h, "#7c1c34", GOLD, "#ff5c3c", -5); h.put(GOLD, mirrored([[0, 8], [2.6, 7], [5.4, 9.4], [8.4, 8.6], [6, 5.6], [2.4, 4], [0, 3.4]]), { lift: 0.12 }); gem(h, "#38b0b8", 0, 5.8, 2);
  }), "새벽을 가르는 불꽃검", "mythic"],
  [dressed(shoes("shoes.solar-greaves", "#c42c30", "#7c1c34", 45), (b) => each(b, (leg, x, k) => { b.shape(leg, GOLD, [[x - 3.4, 45], [x + 3.4, 45], [x + 2.6, 51], [x, 53.6], [x - 2.6, 51]], { z: Z.shoes + 1, lift: 0.1 }); b.shape(leg, "#ffb840", [[x + k * 2.4, 50], [x + k * 8.4, 43], [x + k * 6, 49], [x + k * 8, 50], [x + k * 3, 54]], { z: Z.shoes + 0.9, fade: { to: "#e0402c", from: 50, until: 43 } }); })), "불깃 장화", "rare"],
  [beast("pet.sun-crow", -15, 12, { k: "#5c1c34", r: "#a82c38", o: "#f08038", y: "#ffd868", w: "#ffffff", d: "#34101c" }, ["      y y y   ", "       yyy    ", "      kkkkk   ", "     kkkkkkk  ", "     kkwkkky  ", "  oo krrkkkyy ", " orrkkkrkkk   ", "orrkkrrrrkk   ", "rrkkkkrrkkk   ", " kkkkkkkkk    ", "okk kkkkk     ", "oo   y y y    ", "o    y y y    "], ["       y y y  ", "       yyy    ", "      kkkkk   ", "o    kkkkkkk  ", "ro   kkwkkky  ", "rro  krrkkkyy ", " rrokkkrkkk   ", " krrkkrrrkk   ", "  kkkkkrkkk   ", " kkkkkkkkk    ", "okk kkkkk     ", "oo   y y y    ", "     y y y    "]), "세 발 해 까마귀", "epic"],
] };

const abyss: ThemeSet = { id: "abyss-sovereign", name: "심연의 용왕", effect: ["effect.deep-shoal", "빛나는 물고기 떼"], pieces: [
  [outfit("outfit.abyss-sovereign", {
    top: "#244c94", sleeve: "#3c78c0", pants: "#3c78c0", hem: 36, flare: 0, dress: true, skirt: { color: "#58c8dc", hem: 55, flare: 7 }, dye: { main: "#58c8dc", sub: "#244c94" },
    extra(b) {
      ragged(b, "#3c5cb8"); tiers(b, ["#7ce0e8", "#5ca8e8", "#6c80e0", "#9470dc", "#c878d8"], { from: 35, to: 56, flare: 8.4, lace: "#e8ffff" });
      scales(b, "#2c6cb0", "#3c94c8", { from: 31, to: 37, size: 1.6 }); highCollar(b, "#2c5ca8", "#f0a0d8", 9, 6); bell(b, "#3c78c0", "#a8f4f4", 6, 48); belt(b, "#c8f8f8", "#ff9cd0");
      if (front(b)) { b.shape("torso", "#c8f8f8", ellipse(24, 31.6, 3.2, 3.2), { z: Z.neck + 3 }); b.shape("torso", "#fffaf4", ellipse(24, 31.6, 2.1, 2.1), { z: Z.neck + 3.1, lift: 0.25 }); }
      sewn(b, "#e8ffff", [[12, 27], [19, 28], [10, 31], [21, 32], [13, 35], [18, 36]]);
    },
  }), "해파리 자락의 용포", "mythic"],
  [hat("hat.abyss-crown", (b) => {
    const s = isSide(b), x = s ? 27 : 24;
    // 산호 뿔
    pair(b, "#f07898", [[14, 12], [9, 7], [3, 5], [7, 4.6], [5, -2], [9, 2], [10, -7], [13, 1], [16, -3], [15.6, 4], [18, 9]], { z: Z.hat, fade: { to: "#ffd0d8", from: 6, until: -7 } }, 5);
    band(b, "#a8f0f0", 9.6, 3, Z.hat + 0.2); for (const [i, u] of (s ? [-6, 0, 5] : [-7, -3.6, 0, 3.6, 7]).entries()) { const h = s ? 6 : [4, 7, 11, 7, 4][i]!; b.shape("head", i % 2 ? "#58c0e0" : "#d0fcfc", [[x + u - 2.2, 10], [x + u - 2.4, 10 - h * 0.6], [x + u, 9 - h], [x + u + 2.4, 10 - h * 0.6], [x + u + 2.2, 10]], { z: Z.hat + 0.3 + i * 0.01, lift: 0.1 }); }
    if (!isBack(b)) { b.shape("head", "#f0f8ff", ellipse(x, 6, 2.8, 2.8), { z: Z.hat + 0.8, lift: 0.3 }); b.shape("head", "#ffc0e0", ellipse(x + 0.6, 7, 1.2, 1), { z: Z.hat + 0.9, cast: false }); } browGem(b, "#ff80c0", 13, 1.8);
  }, true), "산호 뿔과 여의주 관", "mythic"],
  hair("abyss-sovereign", "심해로 번지는 긴 머리", "#3878b8", cut("ripple", 0.7, ["wave", 31], ["jelly", 57, 13.6, 1.2], { tip: "#d88ce0", deco: [at("L", shell), at("R", stone("#f8f4ff", 2.2)), garland([pearl(1.4)], 7, 14), glint("#d8ffff", [[8, 26], [23, 29], [7, 33], [24, 36]])] })),
  [plated("back.abyss-jelly"), "춤추는 대왕 해파리", "mythic"],
  [held("hand.abyss-trident", 11, (h) => {
    h.line("#2c5ca8", 0, -10, 0, 25, 2); for (const y of [-7, 0, 7, 14, 21]) h.line("#a8f0f0", -1.2, y, 1.2, y + 1.4, 1.2, { cast: false });
    h.put("#3c94c8", mirrored([[0, 47], [2.4, 40], [1.4, 30], [4.6, 30], [6, 34], [4.6, 37.4], [8.6, 43.4], [10, 34], [7.4, 27.6], [2.4, 25], [0, 25]])); h.put("#c8fcfc", [[0, 47], [-2.4, 40], [-1.4, 30], [-4.6, 30], [-6, 34], [-4.6, 37.4], [-8.6, 43.4], [-9.4, 34], [-6.6, 28.6], [-2, 26.4], [0, 26.4]], { cast: false, lift: 0.25 });
    h.put("#f07898", mirrored([[0, 26], [5, 27], [9.4, 24.6], [6, 23], [7.4, 19.4], [3, 21.6], [0, 20]]), { lift: 0.1 }); gem(h, "#ffc8ec", 0, 25.6, 2.4); h.line("#9470dc", 1.4, 21, 5.4, 11, 1.4); h.line("#58c8dc", -1.4, 21, -4, 12, 1.3);
  }), "파도를 가르는 삼지창", "mythic"],
  [dressed(shoes("shoes.abyss-fins", "#3c78c0", "#244c94", 50), (b) => each(b, (leg, x, k) => { b.shape(leg, "#7ce0e8", [[x + k * 2, 54], [x + k * 9, 45], [x + k * 7.4, 50], [x + k * 9.6, 52], [x + k * 3, 56]], { z: Z.shoes - 0.1, fade: { to: "#d88ce0", from: 52, until: 45 } }); b.shape(leg, "#f4fcff", ellipse(x, 53, 1.3, 1.3), { z: Z.shoes + 1 }); })), "물결 지느러미 구두", "rare"],
  [beast("pet.pearl-seahorse", -14, 14, { b: "#58b0e0", l: "#b8f0f4", d: "#3468b0", p: "#f08cc0", k: INK, w: "#ffffff", y: "#ffe08c" }, ["     y y      ", "    pyyyb     ", "   pbbbbbb    ", "   pbbkbbbll  ", "  pbbbbbbbll  ", "  pbbbb       ", " pdbblll      ", " pbbblll      ", "  bbbllll     ", "  dbbblll     ", "   dbbbl      ", "    dbb   w   ", "  b  db  www  ", "  bbbbd   w   ", "   ddd        "], ["     y y      ", "     yyyb     ", "  p bbbbbb    ", "  ppbbkbbbll  ", "  pbbbbbbbll  ", " ppbbbb       ", " pdbblll   w  ", "  bbblll  www ", "  bbbllll  w  ", "  dbbblll     ", "   dbbbl      ", "    dbb       ", "  b  db       ", "  bbbbd       ", "   ddd        "]), "진주를 쫓는 해마", "epic"],
] };
function ragged(b: Brush, color: string) { train(b, color, "#241c5c", 9); hemline(b, "#a8f4f4", 9, 58, 4); }

const spring: ThemeSet = { id: "thousand-spring", name: "천 년 벚꽃", effect: ["effect.thousand-spring", "발밑에 피는 천 년의 봄"], pieces: [
  [outfit("outfit.thousand-spring", {
    top: "#fff8fa", sleeve: "#fbd0dc", pants: "#f8dce4", hem: 34, flare: 0, dress: true, skirt: { color: "#f490b0", hem: 56, flare: 8 }, dye: { main: "#f490b0", sub: "#fff8fa" },
    extra(b) {
      const s = isSide(b);
      train(b, "#fbc0d0", "#e0588c", 9); pleats(b, "#f490b0", "#d86890", 56, 8.4, 5); petals(b, ["#fbc4d4", "#fff4f8"], 50, 10, { half: 3.2, tip: "#f8a0bc" });
      bell(b, "#fff4f8", "#e8648c", 7, 50); both(b, "torso", "#e8648c", s ? [[24, 28.6], [27.6, 28.6], [27, 34], [25.6, 34]] : [[20.4, 28.4], [22.6, 28.4], [25.4, 34.6], [23.4, 34.6]], { z: Z.neck + 0.4 });
      belt(b, "#5c9c78", "#ffe08c", 34); if (!isBack(b)) { const x = s ? 27 : 27; b.shape("torso", "#5c9c78", [[x - 1.6, 36], [x + 1.4, 36], [x + 3, 50], [x - 0.6, 51]], { z: Z.coat + 2.6, grain: "cloth" }); bloom(b, "torso", "#fff4f8", x, 36.4, 3, Z.coat + 3); }
      for (const [x, y, r] of s ? [[18, 52, 2.6], [28, 54, 2.4]] : [[13, 53, 3], [35, 53.4, 3], [20, 55.4, 2.4], [29, 55.6, 2.4]]) bloom(b, "torso", "#ffffff", x!, y!, r!, Z.coat + 3, "#f06c94");
      sewn(b, "#ffffff", [[9, 34], [22, 34], [14, 31], [18, 33]]);
    },
  }), "꽃잎을 겹겹이 두른 천의", "mythic"],
  [hat("hat.blossom-crown", (b) => {
    const s = isSide(b);
    both(b, "head", GOLD, s ? [[14, 10], [5, 5], [14, 7.6]] : [[14, 11], [2, 4], [1.4, 2.4], [15, 8]], { z: Z.hat - 0.1 }); for (const [x, y] of s ? [[6, 8], [6, 12], [6, 16]] : [[3, 7], [3, 11], [3, 15], [45, 7], [45, 11], [45, 15]]) b.shape("head", y! > 14 ? "#f06c94" : "#fff0b8", ellipse(x!, y!, 1.1, 1.4), { z: Z.hat, lift: 0.15 });
    band(b, GOLD, 10, 2.2); for (const [x, y, r, c] of s ? [[30, 8, 3.6, "#fff4f8"], [23, 5, 4.6, "#f8a8c0"], [15, 7, 4, "#fff4f8"]] as const : [[13, 10, 3.6, "#fff4f8"], [18, 5.4, 4, "#f8a8c0"], [24, 2.4, 5.4, "#fff8fb"], [30, 5.4, 4, "#f8a8c0"], [35, 10, 3.6, "#fff4f8"]] as const) bloom(b, "head", c, x, y, r, Z.hat + 0.4, "#f06c94");
    if (!s) for (const [x, y] of [[21, -3], [27, -3], [24, -6]] as const) b.shape("head", "#f490b0", ellipse(x, y, 1.6, 1.8), { z: Z.hat + 0.3 });
  }, true), "만개한 벚꽃 떨잠관", "mythic"],
  hair("thousand-spring", "꽃비 내리는 긴 머리", "#f6b4c8", cut("arch", 0.7, ["wave", 32], ["layer", 58, 13, 1.4], { tip: "#fff4f8", deco: [flowers("#ffffff", "#f07ca0"), at("L", dangle(petal("#ffffff", 3), "#e8648c")), at("back", petal("#ffffff", 4)), glint("#ffffff", [[8, 27], [23, 31], [7, 35], [24, 24]])] })),
  [plated("back.blossom-wings"), "벚나무 가지 날개", "mythic"],
  [held("hand.blossom-parasol", 12, (h) => {
    h.line("#7c4438", 0, -7, 0, 36, 1.5); h.line(GOLD, 0, -7, 0, -4, 2); const y = 26;
    for (let i = 0; i < 6; i++) { const a = -15.6 + i * 5.2, c = a + 5.2; h.put(i % 2 ? "#fff0f4" : "#f48cac", [[a, y - Math.abs(a + 3) * 0.1], [a * 0.84, y + 7], [a * 0.4, y + 12.6], [0, y + 14.6], [c * 0.4, y + 12.6], [c * 0.84, y + 7], [c, y - Math.abs(c - 3) * 0.1]], { cast: false, lift: 0.1 - Math.abs(i - 2) * 0.05 }); }
    for (let x = -14.6; x <= 14.8; x += 3.25) h.put("#e8648c", ellipse(x, y - 1.4, 1.8, 1.4), { cast: false }); for (const [x, v] of [[-8.6, 32], [1, 33.6], [9.4, 31]] as const) { for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + 0.3; h.put("#ffffff", ellipse(x + Math.cos(a) * 1.8, v + Math.sin(a) * 1.8, 1.4, 1.4), { cast: false, lift: 0.2 }); } h.put("#f06c94", ellipse(x, v, 0.9, 0.9), { cast: false }); }
    h.put(GOLD, [[-1.2, y + 14], [0, y + 18], [1.2, y + 14]]); for (const x of [-15, 15]) { h.line("#e8648c", x, y - 2, x, y - 8, 0.9); gem(h, "#fff0b8", x, y - 9, 1.2); }
  }, { behind: true }), "꽃비를 부르는 양산", "mythic"],
  [dressed(shoes("shoes.blossom-steps", "#fff4f8", "#e8648c", 52), (b) => each(b, (leg, x) => { bloom(b, leg, "#f8a8c0", x, 53, 2.6, Z.shoes + 1, "#ffe08c"); b.shape(leg, "#5c9c78", [[x - 2.6, 48.6], [x + 2.6, 48.6], [x + 2.6, 50], [x - 2.6, 50]], { z: Z.shoes + 1 }); })), "꽃잎 밟는 당혜", "rare"],
  [beast("pet.blossom-fawn", -15, 22, { w: "#fff8f8", l: "#fbd8e0", p: "#f48cac", d: "#c87c90", k: INK, b: "#8c5c54", g: "#7cb868" }, ["       p g p  ", "      pp  pp  ", "       b  b p ", "       bb b   ", "      wwwww   ", "     lwwwwwl  ", "      wkwwk   ", "      wwwwp   ", "  p   www     ", " wwwwwwww     ", " wpwwpwww     ", " wwwwwwwl     ", " ww ww wl     ", " w  w  w      ", " l  l  l      ", " d  d  d      "], ["       g p p  ", "      pp  pp  ", "       b  b g ", "       bb b   ", "      wwwww   ", "     lwwwwwl  ", "      wwwww   ", "      wkwwk   ", "      wwwwp   ", "  p   www     ", " wwwwwwww     ", " wpwwpwww     ", " wwwwwwwl     ", "  ww  wl      ", "  l   l       ", "  d   d       "]), "꽃뿔 아기 사슴", "epic"],
] };

const thorn: ThemeSet = { id: "rose-monarch", name: "흑장미 군주", effect: ["effect.raven-court", "까마귀와 가시덩굴의 밤"], pieces: [
  [outfit("outfit.rose-monarch", {
    top: "#3c2850", sleeve: "#5c4070", pants: "#2c1e38", hem: 36, flare: 0, dress: true, skirt: { color: "#a81c40", hem: 55, flare: 7 }, dye: { main: "#a81c40", sub: "#3c2850" },
    extra(b) {
      const s = isSide(b);
      train(b, "#4c3464", "#a81c40", 11); hemline(b, "#f0c070", 11, 58);
      b.shape("torso", "#4c3464", s ? [[20, 35], [26, 35], [28, 56], [14, 56]] : [[18.6, 35], [22, 35], [16.6, 57], [10.4, 55.4]], { z: Z.coat - 0.4, grain: "cloth" }); if (!s) b.shape("torso", "#4c3464", [[29.4, 35], [26, 35], [31.4, 57], [37.6, 55.4]], { z: Z.coat - 0.4, grain: "cloth" });
      b.shape("torso", "#d02c50", s ? [[25, 36], [28, 36], [31, 55], [27, 56]] : [[21.6, 36], [26.4, 36], [31, 55], [24, 57], [17, 55]], { z: Z.coat - 0.5, grain: "cloth", fade: { to: "#5c0c30", from: 42, until: 58 } });
      highCollar(b, "#4c3464", "#f03c60", 11, 7); bell(b, "#5c4070", "#f0c070", 6, 48); belt(b, "#f0c070", "#ff5074");
      if (!isBack(b)) { bloom(b, "torso", "#f03c60", s ? 27 : 24, 32, 3.4, Z.neck + 3, "#7c0c30"); for (const [x, y] of s ? [[22, 46]] : [[13.6, 51], [34.4, 51]]) bloom(b, "torso", "#f03c60", x!, y!, 2.8, Z.coat + 3, "#7c0c30"); } else bloom(b, "torso", "#e02c54", 24, 45, 5.6, Z.cape + 2, "#6c0c30");
      sewn(b, "#ffb0c0", [[9, 34], [22, 34], [11, 37], [20, 37]]);
    },
  }), "검은 장미의 군주복", "mythic"],
  [hat("hat.thorn-crown", (b) => {
    const s = isSide(b);
    for (const [i, x] of (s ? [15, 21, 27, 32] : [14, 19, 24, 29, 34]).entries()) { const h = s ? [8, 12, 12, 8][i]! : [9, 12, 17, 12, 9][i]!; b.shape("head", "#5c4070", [[x - 2.6, 11], [x - 1.4, 11 - h * 0.5], [x - 2.6, 11 - h * 0.62], [x, 11 - h], [x + 2.6, 11 - h * 0.62], [x + 1.4, 11 - h * 0.5], [x + 2.6, 11]], { z: Z.hat, lift: 0.12 }); b.shape("head", "#f02c54", diamond(x, 11 - h * 0.58, 1.1, 1.7), { z: Z.hat + 0.1, cast: false, lift: 0.2 }); }
    band(b, "#d8a850", 9.8, 3, Z.hat + 0.2); for (const [x, y, r] of s ? [[29, 11.4, 2.8], [17, 11, 3]] : [[15, 11.6, 3.2], [20, 13, 2.2], [33, 11.6, 3.2]]) bloom(b, "head", "#e02c50", x!, y!, r!, Z.hat + 0.6, "#6c0c28"); if (!s) for (const x of [11.6, 36.4]) b.shape("head", "#3c7850", [[x, 12], [x - 2, 15.6], [x + 1.4, 16.4]], { z: Z.hat + 0.5 });
  }, true), "가시와 장미의 왕관", "mythic"],
  hair("rose-monarch", "밤으로 짠 장미 머리", "#34243c", cut("arch", 0.7, ["flame", 29], ["notch", 54, 13], { tip: "#d02850", deco: [at("L", rose("#e02c50", 3.6)), at("L", rose("#8c1838", 2.6), 1, 5), glint("#ff9cb0", [[9, 28], [22, 32], [8, 34], [19, 6]])] })),
  [plated("back.rose-wings"), "장미가 핀 핏빛 날개", "mythic"],
  [held("hand.rose-scythe", 9, (h) => {
    h.line("#3c2c44", 0, -10, 0, 39, 2.1); for (const y of [-6, 2, 10, 18, 26]) h.put("#6c4c74", [[-1, y], [y % 4 ? 3.4 : -3.4, y + 2.4], [1, y + 2]]);
    h.put("#5c1030", [[3, 38], [-2, 44], [-10, 47], [-19, 45], [-25.6, 37], [-28, 27], [-21, 34.6], [-13, 38], [-5, 37], [3, 33]], { fade: { to: "#d02850", from: 44, until: 28 } }); h.put("#ffd8e0", [[-1, 38], [-8, 39.6], [-15, 39.4], [-22, 35], [-28, 27], [-21, 34.6], [-13, 38], [-5, 37], [0, 35.4]], { cast: false, lift: 0.3 }); for (const [x, y] of [[-6, 42], [-13, 43], [-19, 40]] as const) h.put("#d8a850", diamond(x, y, 1, 1.4), { cast: false });
    h.put("#3c7850", [[2, 34], [7, 31], [5, 36]]); h.put("#3c7850", [[1, 42], [5.6, 45], [4, 40]]); h.put("#c82048", ellipse(1, 38, 4.4, 4.4)); h.put("#ff7c94", [[-1.6, 39], [1, 41], [3.6, 39], [1.4, 37]], { cast: false }); h.put("#7c0c30", ellipse(1.2, 38.4, 1, 0.9), { cast: false });
  }), "장미가 감긴 큰 낫", "mythic"],
  [dressed(shoes("shoes.rose-boots", "#2c1e38", "#b01c40", 44), (b) => each(b, (leg, x, k) => { for (const y of [46, 49]) b.shape(leg, "#d8a850", [[x - 3, y], [x + 3, y], [x + 3, y + 1.2], [x - 3, y + 1.2]], { z: Z.shoes + 1 }); bloom(b, leg, "#e02c50", x + k * 1.6, 52, 2.2, Z.shoes + 1.2, "#6c0c28"); })), "가시덩굴 장화", "rare"],
  [beast("pet.velvet-bat", -15, 10, { k: "#4c3458", d: "#2c1c38", r: "#d02850", p: "#f890a8", w: "#ffffff", y: "#ffd868", e: "#ff5070" }, ["    k    k    ", "    kk  kk    ", "    kpkkpk    ", "kk  kkkkkk  kk", "krk kekkek krk", "krrkkkkkkkkrrk", "krrrkwkkwkrrrk", " krrkkkkkkrrk ", " k krddddrk k ", "    kdrrdk    ", "     kkkk     ", "      kk      "], ["    k    k    ", "    kk  kk    ", "    kpkkpk    ", "    kkkkkk    ", "    kekkek    ", " kkkkkkkkkkkk ", "krrrkwkkwkrrrk", "krrrkkkkkkrrrk", "krrkkddddkkrrk", "krk kdrrdk krk", "kk   kkkk   kk", "      kk      "]), "벨벳 날개 박쥐", "epic"],
] };

const astral: ThemeSet = { id: "astral-guide", name: "별의 인도자", effect: ["effect.star-system", "나를 도는 작은 별계"], pieces: [
  [outfit("outfit.astral-guide", {
    top: "#2c2c74", sleeve: "#4840a0", pants: "#24245c", inner: "#d8e8ff", trim: "#f0cc78", hem: 48, flare: 3, belt: "#f0cc78", dye: { main: "#2c2c74", sub: "#7c60e0" },
    extra(b) {
      const s = isSide(b);
      b.shape("torso", "#4840a0", s ? [[20, 29], [14, 40], [6, 58], [22, 57], [25, 34]] : [[16, 29], [32, 29], [40, 44], [46, 58], [24, 60], [2, 58], [8, 44]], { z: isBack(b) ? Z.cape : Z.behind, grain: "cloth", fade: { to: "#e078d0", from: 34, until: 60 } }); b.shape("torso", "#f0cc78", s ? [[6, 58], [22, 57], [22, 58.4], [5.6, 59.4]] : [[2, 57], [24, 59], [46, 57], [46.4, 58.6], [24, 60.8], [1.6, 58.6]], { z: (isBack(b) ? Z.cape : Z.behind) + 0.1, cast: false });
      capelet(b, "#3c3890", { to: 37, wide: 5, trim: "#f0cc78", points: 4 }); bell(b, "#7c60e0", "#a8f0ff", 5, 47); tabards(b);
      if (front(b)) { b.shape("torso", "#f0cc78", star(24, 31, 4.6, 1.6, 4), { z: Z.head + 0.7 }); b.shape("torso", "#a8f0ff", diamond(24, 31, 1.3, 1.6), { z: Z.head + 0.8, lift: 0.2 }); }
      if (isBack(b)) { b.shape("torso", "#fff0b0", star(24, 45, 7, 2.2, 8), { z: Z.cape + 2, lift: 0.15 }); }
      sewn(b, "#ffffff", [[8, 32], [23, 33], [6, 36], [25, 36], [10, 37], [21, 37]]);
    },
  }), "밤하늘을 재단한 도포", "mythic"],
  [hat("hat.astral-crown", (b) => {
    const s = isSide(b), x = s ? 23.4 : 24, arc = (rx: number, ry: number, from: number, to: number) => Array.from({ length: 17 }, (_, i): Point => { const a = ((from + ((to - from) * i) / 16) * Math.PI) / 180; return [x + Math.cos(a) * rx, 0 + Math.sin(a) * ry]; });
    for (const [from, to, z] of [[180, 360, Z.behind + 1], [0, 180, Z.hat + 0.4]] as const) b.shape("float", "#f0cc78", [...arc(16, 5, from, to), ...arc(13.6, 3.2, to, from)], { z, lift: 0.12 });
    for (const [i, deg] of [20, 65, 115, 160].entries()) { const a = (deg * Math.PI) / 180; b.shape("float", i % 2 ? "#a8f0ff" : "#fff4c0", star(x + Math.cos(a) * 14.8, Math.sin(a) * 4.2, 3, 1.1, 4), { z: Z.hat + 0.6, lift: 0.2 }); }
    b.shape("float", "#fffbe0", star(x, -8, 5.6, 1.7, 4), { z: Z.hat + 0.5, lift: 0.25 }); band(b, "#f0cc78", 10.4, 2.2); browGem(b, "#8c78ff", 11.4, 2);
  }, true), "궤도를 도는 별관", "mythic"],
  hair("astral-guide", "은하수를 빗은 머리", "#4c44a8", cut("fangs", 0.8, ["step", 31], ["jelly", 58, 13, 1], { tip: "#e888d8", deco: [at("L", pinStar("#ffe89c", 3.4)), at("L", pinStar("#a8f0ff", 2.2), 1, 6), at("top", crownlet("#f0cc78", "#a8f0ff"), 0, 0), glint("#ffffff", [[9, 22], [22, 25], [7, 29], [24, 33], [9, 36], [12, 6], [20, 8]])] })),
  [plated("back.astral-wings"), "은하를 깎은 유리 날개", "mythic"],
  [held("hand.astral-staff", 10, (h) => {
    h.line("#3c3890", 0, -10, 0, 22, 2); for (const y of [-7, -1, 5, 11, 17]) h.line("#f0cc78", -1.2, y, 1.2, y + 1.2, 1.4, { cast: false }); h.put("#f0cc78", mirrored([[0, 24], [2.6, 22], [6.4, 24], [4.4, 19.6], [0, 19]]));
    for (const [rx, ry] of [[10.4, 10.4], [10, 3.8], [3.8, 10]] as const) for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2, c = ((i + 1.1) / 28) * Math.PI * 2; h.line(rx === ry ? "#f0cc78" : "#a8c8ff", Math.cos(a) * rx, 32 + Math.sin(a) * ry, Math.cos(c) * rx, 32 + Math.sin(c) * ry, rx === ry ? 1.8 : 1.1, { cast: rx === ry }); }
    h.put("#fffbe0", star(0, 32, 6.4, 2, 4), { lift: 0.25 }); h.put("#8c78ff", ellipse(0, 32, 2, 2), { lift: 0.2 }); h.put("#ffffff", star(0, 45.4, 3.6, 1.2, 4), { lift: 0.2 }); for (const k of [-1, 1]) h.put("#a8f0ff", diamond(k * 11, 32, 1.4, 2.4), { lift: 0.2 });
  }), "천체를 돌리는 지팡이", "mythic"],
  [dressed(shoes("shoes.astral-walkers", "#3c3890", "#a8f0ff", 46), (b) => each(b, (leg, x) => { b.shape(leg, "#f0cc78", [[x - 3.4, 46], [x + 3.4, 46], [x + 3.4, 47.6], [x - 3.4, 47.6]], { z: Z.shoes + 1 }); b.shape(leg, "#fff4c0", star(x, 51.4, 2.8, 1, 4), { z: Z.shoes + 1, lift: 0.2 }); })), "별길 걷는 장화", "rare"],
  [beast("pet.star-fennec", -15, 25, { n: "#4c48a8", l: "#8c84e8", p: "#e888d8", c: "#a8f0ff", y: "#ffe89c", k: INK, w: "#ffffff" }, ["    nn    nn  ", "    npn  npn  ", "    nppnnppn  ", "     nnnnnn   ", "  y  nnynnn   ", " ppp nknnkn   ", "pplp lnnnnl   ", "pllnn lwkl    ", "plnnnnnnn     ", " nnnynnnn     ", "  nnnnnynn    ", "  nn n nn     ", "  cc c cc     "], ["    n     nn  ", "    nn   npn  ", "    npnnnppn  ", "     nnnnnn   ", " y   nnynnn   ", "ppp  nknnkn   ", "plpp lnnnnl   ", "plln  lwkl    ", " plnnnnnn     ", "  nnynnnn     ", "  nnnnnynn    ", "  nn n nn     ", "  cc c cc     "]), "별먼지 사막여우", "epic"],
] };
function tabards(b: Brush) { if (isSide(b) || isBack(b)) return; b.shape("torso", "#7c60e0", [[21, 37], [27, 37], [28.6, 53], [24, 56], [19.4, 53]], { z: Z.coat + 1.5, grain: "cloth", fade: { to: "#a8f0ff", from: 42, until: 57 } }); b.shape("torso", PALE, star(24, 45, 3.4, 1.2, 4), { z: Z.coat + 1.7, cast: false }); }

export const DIVINE = { lunar, solar, abyss, spring, thorn, astral } as const;
