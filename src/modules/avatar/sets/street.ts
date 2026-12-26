import { beast } from "../beasts";
import { hat, shoes } from "../gear";
import { held } from "../held";
import { outfit } from "../outfits";
import { dressed, each, extra, mask } from "../splendor";
import { band, belt, both, bow, cuffs, ellipse, front, GOLD, heldArt, INK, isBack, isSide, lapels, pack, star, tabard, vest, wideHat, Z, type ThemeSet } from "./kit";

// 의상 상자를 채우는 세트: 골목 연주자, 비 오는 날, 빵집의 아침
const rocker: ThemeSet = { id: "street-rocker", name: "골목 연주자", pieces: [
  [outfit("outfit.street-rocker", {
    top: "#f4efe6", sleeve: "#33304a", pants: "#4a4460", hem: 39, flare: 0, dye: { main: "#33304a", sub: "#c84458" },
    extra(b) {
      vest(b, "#33304a", 41, "#c0c4d4"); lapels(b, "#4c4870", 35); belt(b, "#241f30", "#d8dce8"); cuffs(b, "#4c4870");
      // 어깨와 깃의 징, 무릎의 찢어진 자리
      for (const [x, y] of isSide(b) ? [[15, 20], [16, 21]] : [[10, 20], [11, 19], [20, 19], [21, 20]]) b.dot("torso", "#e4e8f4", x!, y!, 1, 1, Z.neck + 2);
      if (front(b)) { b.shape("torso", "#c84458", [[24.6, 32], [21.8, 36.6], [23.8, 36.6], [22.6, 40.4], [27, 35.4], [25, 35.4], [26.6, 32]], { z: Z.coat + 0.8, cast: false }); for (const [x, y] of [[13, 27], [14, 28], [15, 28], [16, 27]] as const) b.dot("torso", "#d8dce8", x, y, 1, 1, Z.coat + 3); }
      if (isBack(b)) { b.shape("torso", "#c84458", star(24, 35, 5.4), { z: Z.cape }); b.shape("torso", "#ffd890", star(24, 35, 2.4), { z: Z.cape + 0.1, cast: false }); }
      for (const leg of ["legL", "legR"] as const) b.dot(leg, "#e8b88c", isSide(b) ? 15 : leg === "legL" ? 12 : 18, 31, 2, 1, Z.legs + 1);
    },
  }), "번개 무늬 가죽 재킷", "epic"],
  [hat("hat.studio-headphones", (b) => {
    const s = isSide(b);
    b.shape("head", "#33304a", s ? [[22, 16], [22, 3], [26, 3], [26, 16]] : [[10, 17], [11.4, 8.4], [17, 3.6], [24, 2.2], [31, 3.6], [36.6, 8.4], [38, 17], [35, 17], [33.6, 10], [30, 6.6], [24, 5.4], [18, 6.6], [14.4, 10], [13, 17]]);
    if (!s) b.shape("head", "#c84458", [[18, 3.2], [24, 2], [30, 3.2], [29.6, 4.8], [24, 3.6], [18.4, 4.8]], { z: Z.hat + 0.1, cast: false });
    for (const x of s ? [24] : [10.6, 37.4]) { b.shape("head", "#c84458", ellipse(x, 18, s ? 5.4 : 3.6, 5.8), { z: Z.hat + 0.2 }); b.shape("head", "#33304a", ellipse(x, 18, s ? 3.6 : 2, 3.8), { z: Z.hat + 0.3 }); b.shape("head", "#ffd890", s ? star(x, 18, 2.6) : ellipse(x, 18, 1, 1.8), { z: Z.hat + 0.4, cast: false }); }
  }, true), "연습실 헤드폰", "rare"],
  [dressed(shoes("shoes.stud-boots", "#33304a", "#c84458", 45, "#4c4870"), (b) => each(b, (leg, x) => { for (const y of [47.4, 50.6]) { b.shape(leg, "#d8dce8", [[x - 3, y], [x + 3, y], [x + 3, y + 1.4], [x - 3, y + 1.4]], { z: Z.shoes + 1 }); b.shape(leg, "#ffd890", [[x + 0.4, y - 0.4], [x + 2.4, y - 0.4], [x + 2.4, y + 1.8], [x + 0.4, y + 1.8]], { z: Z.shoes + 1.1, cast: false }); } })), "징 박힌 버클 장화", "uncommon"],
  [pack("back.speaker-stack", (b, put) => {
    for (const k of [-1, 1]) {
      const x = 24 + k * 12.4;
      put("#33304a", [[x - 7, 8], [x + 7, 8], [x + 7, 46], [x - 7, 46]], 0); put("#5c5880", [[x - 7, 8], [x + 7, 8], [x + 7, 10], [x - 7, 10]], 0.1, { cast: false }); put("#5c5880", [[x - 7, 26], [x + 7, 26], [x + 7, 27.6], [x - 7, 27.6]], 0.1, { cast: false });
      for (const [y, r] of [[17.6, 5], [36.6, 6]] as const) { put("#c84458", ellipse(x, y, r, r), 0.2); put("#241f30", ellipse(x, y, r - 1.6, r - 1.6), 0.3, { cast: false }); put("#8c88b0", ellipse(x, y, r * 0.36, r * 0.36), 0.4, { cast: false }); }
    }
    if (isBack(b)) put("#4c4870", [[20, 30], [28, 30], [28, 42], [20, 42]], -0.1);
  }), "등에 멘 스피커 탑", "epic"],
  [heldArt("hand.electric-guitar", ["  gg          ", " gwwg         ", "  ww          ", "  nn          ", "  nn          ", "  nn          ", "  nn          ", "  nn          ", "  nn          ", "  nn       rr ", " rnnr    rrrr ", "rrnnrr  rrrr  ", "rrnnrrrrrrr   ", "rlnnwwrrrr    ", "rlrrrrrrd     ", "rrwwwwrrdd    ", "rrrrrrrrrddd  ", " rrkkkrrrrddd ", " drrrrrrd  dd ", "  ddrrrd      ", "    ddd       "].map((r) => r.padEnd(14)), { r: "#d0485c", l: "#ffb0a8", d: "#8c2c48", w: "#f4efe6", n: "#7a4c34", g: "#e9b659", k: INK }, 3, 12), "붉은 전기 기타", "epic"],
  [beast("pet.walking-amp", -15, 25, { o: "#8c5c3c", l: "#c08c58", k: "#33304a", g: "#5c5880", y: "#ffd860", r: "#e85c60", w: "#ffffff", e: INK }, ["     yy      ", "   yyyyyy    ", "ooooooooooooo", "olllllllllllo", "oyoyoryoyoroo", "okkkkkkkkkkko", "okgwekgkwegko", "okgeekgkeegko", "okkkgkkkgkkko", "okgkkwwwkkgko", "okkkgkkkgkkko", "ooooooooooooo", "  kk     kk  "], ["             ", "   yyyyyy    ", "ooooooooooooo", "olllllllllllo", "ooyoyoroyoyoo", "okkkkkkkkkkko", "okgwekgkwegko", "okgeekgkeegko", "okkkwwwwwkkko", "okgkwrrrwkgko", "okkkkwwwkkkko", "ooooooooooooo", " kk       kk "]), "걸어 다니는 앰프", "rare"],
  [mask("glasses.stage-paint", (b) => { const x = isSide(b) ? 17 : 18; for (const [dx, dy, w] of [[1, 11, 2], [0, 12, 2], [1, 13, 3], [2, 14, 2], [1, 16, 2], [1, 17, 1]] as const) b.dot("head", "#c84458", x + dx, dy, w, 1, Z.face + 1); b.dot("head", "#ffd890", x + 1, 12, 1, 1, Z.face + 1.1); }), "번개 분장", "uncommon"],
] };

const rainy: ThemeSet = { id: "rainy-day", name: "비 오는 날", pieces: [
  [outfit("outfit.rain-poncho", {
    top: "#f0bc48", sleeve: "#f0bc48", pants: "#5c78a0", hem: 48, flare: 4.4, puff: true, dye: { main: "#f0bc48", sub: "#5c94bc" },
    extra(b) {
      both(b, "torso", "#f0bc48", isSide(b) ? [[19, 29], [28, 29], [30, 42], [17, 43]] : [[19, 28.8], [24, 30], [24, 44], [13, 42], [11.6, 36]], { z: Z.arm + 0.6, grain: "cloth" });
      if (front(b)) { b.shape("torso", "#d8983c", [[23.4, 30], [24.6, 30], [24.6, 47], [23.4, 47]], { z: Z.arm + 0.8, cast: false }); for (const y of [23, 26, 29]) b.dot("torso", "#fff4d0", 17, y, 1, 1, Z.arm + 1); for (const x of [10, 19]) { b.dot("torso", "#5c94bc", x, 27, 3, 3, Z.arm + 1); b.dot("torso", "#8cc4e4", x, 27, 3, 1, Z.arm + 1.1); } }
      if (isBack(b)) { b.shape("torso", "#5c94bc", [[24, 32], [28, 38.4], [27, 42], [24, 43.4], [21, 42], [20, 38.4]], { z: Z.cape + 1 }); b.dot("torso", "#d8f0fc", 14, 25, 1, 2, Z.cape + 2); }
    },
  }), "노란 비옷", "rare"],
  [hat("hat.rain-hat", (b) => { wideHat(b, "#f0bc48", "#5c94bc", 16, [[15, 12], [14.4, 4], [19, -1.4], [29, -1.4], [33.6, 4], [33, 12], [24, 13.6]], { droop: 3 }); if (!isBack(b)) { const x = isSide(b) ? 29 : 31; b.shape("head", "#7cb868", ellipse(x, 6, 3.2, 1.8), { z: Z.hat + 1 }); for (const d of [-1.6, 1.6]) { b.shape("head", "#7cb868", ellipse(x + d, 4, 1.4, 1.5), { z: Z.hat + 1.1 }); b.dot("head", INK, Math.round((x + d) / 1.5) - 1, 2, 1, 1, Z.hat + 1.2); } } }), "챙 넓은 비 모자", "uncommon"],
  [dressed(shoes("shoes.puddle-boots", "#5c94bc", "#34587c", 45, "#d8f0fc"), (b) => each(b, (leg, x) => { b.shape(leg, "#d8f0fc", [[x - 1.6, 48], [x - 0.4, 48], [x - 0.4, 53], [x - 1.6, 53]], { z: Z.shoes + 1, cast: false }); b.shape(leg, "#f0bc48", ellipse(x + 1, 52, 1.3, 1.5), { z: Z.shoes + 1 }); })), "물웅덩이 장화", "uncommon"],
  [held("hand.clear-umbrella", 8, (h) => {
    h.line("#e8ecf4", 0, -3, 0, 28, 1.3); h.line("#5c94bc", 0, -5, 3, -6, 1.8); h.line("#5c94bc", 0, -5, 0, 1, 1.8);
    const dome = (r: number, y: number) => [...Array.from({ length: 17 }, (_, i) => { const a = Math.PI - (i / 16) * Math.PI; return [Math.cos(a) * r, y + Math.sin(a) * r * 0.8] as const; })];
    const hem = Array.from({ length: 13 }, (_, i) => [15 - (i / 12) * 30, 22 + (i % 2 ? 1.8 : 0)] as const);
    h.put("#a8dcf0", [...dome(15, 22), ...hem], { lift: 0.14, fade: { to: "#6cb0dc", from: 30, until: 21 } });
    for (const x of [-8, 0, 8]) h.line("#e4f8ff", x * 1.05, 23, x * 0.24, 33.4, 0.9, { cast: false });
    for (const [x, y] of [[-10, 26.4], [-4, 29.6], [4, 26.6], [10.4, 25.6]] as const) h.put("#ffffff", ellipse(x, y, 0.9, 1.2), { cast: false }); h.line("#f0bc48", 0, 33, 0, 36.4, 1.6);
  }), "비 갠 하늘 우산", "epic"],
  [beast("pet.rain-cloud", -15, 1, { w: "#f4f8fc", l: "#d4e0ec", g: "#a0b4cc", d: "#7088ac", k: INK, p: "#f0a0a8", b: "#6cb4ec" }, ["     www       ", "   wwwwwww     ", "  wwwwwwwwwww  ", " wwwwwwwwwwwww ", "wwwwkwwwwkwwlll", "lwwwkwwwwkwllll", "llwpwwkkwwplllg", " glllllllllllg ", "  gggggggggdd  "], ["     www       ", "   wwwwwww     ", "  wwwwwwwwwww  ", " wwwwwwwwwwwww ", "wwwwwwwwwwwwlll", "lwwkkwwwkkwllll", "llwpwwkkwwplllg", " glllllllllllg ", "  gggggggggdd  "]), "따라다니는 비구름", "epic"],
  [pack("back.snail-backpack", (b, put) => {
    put("#e8c890", [[10, 40], [14, 37], [36, 39], [38, 44], [34, 47], [12, 47]], 0); put("#c8785c", ellipse(24, 32, 12, 11.4), 0.1); put("#e8a878", ellipse(24, 32, 9, 8.6), 0.2, { cast: false }); put("#c8785c", ellipse(25, 32.6, 6.4, 6), 0.3, { cast: false }); put("#f4d0a0", ellipse(24.6, 32, 3.8, 3.6), 0.4, { cast: false }); put("#c8785c", ellipse(25.2, 32.4, 1.8, 1.6), 0.5, { cast: false });
    if (!isBack(b)) return; for (const x of [35, 39]) { put("#e8c890", [[x - 0.8, 30], [x + 0.8, 30], [x + 0.6, 40], [x - 1.4, 40]], 0.1); put("#ffffff", ellipse(x, 29, 1.9, 1.9), 0.2); put(INK, ellipse(x + 0.4, 29, 0.9, 0.9), 0.3, { cast: false }); }
  }), "달팽이 배낭", "rare"],
  [extra("accessory.towel-scarf", (b) => { b.shape("torso", "#f8f4ec", isSide(b) ? [[19, 27], [29, 27], [28.6, 32], [19.4, 32]] : [[17, 28.4], [24, 27.4], [31, 28.4], [29.4, 32.6], [24, 33.6], [18.6, 32.6]], { z: Z.head + 1, grain: "cloth" }); if (!isBack(b)) { const x = isSide(b) ? 25 : 28; b.shape("torso", "#f8f4ec", [[x, 31], [x + 4, 31], [x + 4.4, 41], [x - 0.4, 41]], { z: Z.head + 0.9, grain: "cloth" }); b.shape("torso", "#5c94bc", [[x - 0.4, 37], [x + 4.4, 37], [x + 4.4, 39], [x - 0.4, 39]], { z: Z.head + 1, cast: false }); } }), "보송보송 수건 목도리", "uncommon"],
] };

const baker: ThemeSet = { id: "morning-bakery", name: "빵집의 아침", pieces: [
  [outfit("outfit.dawn-baker", {
    top: "#fbf4e8", sleeve: "#fbf4e8", pants: "#7c5444", hem: 40, flare: 1, puff: true, dye: { main: "#c8745c", sub: "#fbf4e8" },
    extra(b) {
      tabard(b, "#c8745c", "#f8e4c4", 52, 5); belt(b, "#a85444", "#f8e4c4"); cuffs(b, "#c8745c");
      if (front(b)) { b.shape("torso", "#f8e4c4", [[19.6, 40.6], [28.4, 40.6], [28, 46], [20, 46]], { z: Z.coat + 2 }); b.shape("torso", "#d8984c", ellipse(24, 43, 2.8, 1.7), { z: Z.coat + 2.1 }); bow(b, "torso", "#3f6c74", 24, 30.6, 3.4, Z.head + 0.5, 2); }
      if (isBack(b)) { both(b, "torso", "#f8e4c4", [[19, 29], [21, 29], [27, 35], [25, 35.6]], { z: Z.cape }); bow(b, "torso", "#f8e4c4", 24, 37, 5.6, Z.cape + 1, 11); }
    },
  }), "제빵사의 앞치마", "rare"],
  [hat("hat.baker-hat", (b) => { for (const [x, y, r] of isSide(b) ? [[17, -1, 6], [31, -1, 6], [24, -5, 7]] : [[14.6, -1, 6.4], [33.4, -1, 6.4], [24, -5, 8]]) b.shape("head", "#fffaf0", ellipse(x!, y!, r!, r! * 0.88), { grain: "cloth" }); b.shape("head", "#fffaf0", [[15, 0], [33, 0], [33, 11], [24, 12.6], [15, 11]], { z: Z.hat + 0.1, grain: "cloth" }); band(b, "#c8745c", 9, 3, Z.hat + 0.2); if (!isBack(b)) { const x = isSide(b) ? 30 : 24; b.shape("head", "#e0a050", ellipse(x, 5, 3.6, 2.4), { z: Z.hat + 0.4 }); for (const d of [-1.6, 0, 1.6]) b.shape("head", "#a8682c", [[x + d - 0.4, 3.4], [x + d + 0.4, 3.4], [x + d + 0.8, 6.4], [x + d, 6.4]], { z: Z.hat + 0.5, cast: false }); } }), "구름 제빵 모자", "uncommon"],
  [dressed(shoes("shoes.wooden-clogs", "#d8a060", "#8c5834", 52), (b) => each(b, (leg, x) => { b.shape(leg, "#f8f0e0", [[x - 2.2, 46], [x + 2.2, 46], [x + 2, 53], [x - 2, 53]], { z: Z.shoes - 0.1 }); b.shape(leg, "#c8745c", ellipse(x, 54.4, 1.6, 1.2), { z: Z.shoes + 1 }); })), "나무 굽 신발", "uncommon"],
  [heldArt("hand.baguette-sword", ["      ll ", "     lllo", "    llboo", "    lbloo", "   lllood", "   lbbood", "   lllood", "  llblood", "  lbbood ", "  lllood ", "  lblood ", " llbood  ", " lllood  ", " lloood  ", "wwwwwwww ", " wrrrrw  ", "  wrrw   ", "  wrrw   ", "  wwww   "], { l: "#f4c878", b: "#fff0c0", o: "#d89848", d: "#a0622c", w: "#f8f0e0", r: "#c8745c" }, 4, 15), "바게트 대검", "rare"],
  [pack("back.bread-basket", (b, put) => {
    for (const [x, y, r, c] of [[17, 14, 5.6, "#e8b060"], [31, 13, 6, "#d89848"], [24, 9, 6.4, "#f0c070"]] as const) { put(c, ellipse(x, y, r, r * 0.82), -0.1); for (const d of [-2, 1]) put("#fff0c8", [[x + d, y - 3], [x + d + 1, y - 3], [x + d + 1.6, y + 0.4], [x + d + 0.6, y + 0.4]], 0, { cast: false }); }
    for (const [x, t] of [[12, 1], [36, 4]] as const) { put("#d89848", [[x - 2.4, t], [x, t - 3], [x + 2.4, t], [x + 2.4, 24], [x - 2.4, 24]], -0.2); for (const y of [4, 9, 14]) put("#fff0c8", [[x - 1.6, t + y], [x + 1.8, t + y - 1.6], [x + 1.8, t + y - 0.4], [x - 1.6, t + y + 1.2]], -0.1, { cast: false }); }
    put("#a8683c", [[9, 20], [39, 20], [35.6, 46], [12.4, 46]], 0.1); for (const y of [24, 30, 36, 42]) put("#d09858", [[10, y], [38, y], [37.6, y + 2], [10.4, y + 2]], 0.2, { cast: false }); put("#f8f0e0", [[8, 18], [40, 18], [39, 23], [34, 26], [29, 22.6], [24, 26], [19, 22.6], [14, 26], [9, 23]], 0.3, { grain: "cloth" });
    if (isBack(b)) put("#c8745c", ellipse(24, 34, 4, 3.6), 0.4);
  }), "갓 구운 빵 바구니", "epic"],
  [beast("pet.bread-cat", -15, 28, { o: "#d89848", l: "#f4c878", b: "#fff0c8", d: "#a0622c", k: INK, p: "#f09c8c" }, ["  o   o        ", "  oo oo     ll ", " ooooooo     lo", " okoookolllll o", " oookoollblblo ", " opokoplblblblo", " oooooolllllllo", "  oooollllllloo", "  ddooooooooood", "   dddddddddd  "], ["  o   o     l  ", "  oo oo    ll  ", " ooooooo   lo  ", " oooooolllll o ", " okkokollblblo ", " opokoplblblblo", " oooooolllllllo", "  oooollllllloo", "  ddooooooooood", "   dddddddddd  "]), "식빵 굽는 고양이", "epic"],
  [extra("accessory.cookie-tag", (b) => { if (isBack(b)) return; const x = isSide(b) ? 26.6 : 24; b.shape("torso", GOLD, [[x - 5, 28.6], [x + 5, 28.6], [x + 0.8, 34], [x - 0.8, 34]], { z: Z.head + 0.8 }); b.shape("torso", "#d89848", ellipse(x, 36, 3.8, 3.6), { z: Z.head + 1 }); for (const [dx, dy] of [[-1, 23], [1, 24], [-1, 25]] as const) b.dot("torso", "#6c3c28", Math.round(x / 1.5) + dx, dy, 1, 1, Z.head + 1.1); }), "초코칩 목걸이", "uncommon"],
] };
export const STREET = [rocker, rainy, baker] as const satisfies readonly ThemeSet[];
