import { beast } from "../beasts";
import { hat, shoes } from "../gear";
import { held } from "../held";
import { outfit } from "../outfits";
import { dressed, each, extra, mask } from "../splendor";
import { bow, cuffs, dome, ellipse, front, INK, isBack, isSide, poly, stamp, Z, type Brush, type DrawnPart, type ThemeSet } from "./kit";

// 번화가 상자에 더한 나들이 차림: 눈꽃을 짜 넣은 카디건과 새하얀 집업.
const G = Z.glasses, WHITE = "#fdf8f0", FUR = "#f1efec";
/** 끈 묶은 운동화 */
const trainers = (id: string, main: string, sole: string, shade: string): DrawnPart => dressed(shoes(id, main, sole, 51), (b) => each(b, (leg, x, k) => {
  const u = isSide(b) ? x + 1 : x + k;
  b.shape(leg, sole, [[u - 4.6, 56.8], [u + 4.6, 56.8], [u + 4.6, 59], [u - 4.6, 59]], { z: Z.shoes + 1 });
  if (isBack(b)) b.shape(leg, shade, [[u - 1.6, 52], [u + 1.6, 52], [u + 1.6, 54.6], [u - 1.6, 54.6]], { z: Z.shoes + 1.1, cast: false });
  else for (const y of [51.4, 54]) b.shape(leg, shade, [[u - 1.6, y], [u + 1.6, y], [u + 1.6, y + 1.2], [u - 1.6, y + 1.2]], { z: Z.shoes + 1.2, cast: false });
}));

// ---- 눈꽃 카디건 ----
/** 몸통과 소매를 한 줄로 잇는 뜨개 무늬. #은 흰 실, r은 붉은 실, .은 짙은 바탕이다. */
const KNIT = ["# # # # ", " # # # #", "        ", "rrrrrrrr", ".#...#..", "###.###.", ".#...#..", "rrrrrrrr"];
const YARN: Readonly<Record<string, string>> = { "#": WHITE, r: "#e0486c", ".": "#5068a8" };
const knit = (b: Brush) => {
  const s = isSide(b);
  KNIT.forEach((row, j) => {
    for (let x = s ? 14 : 12; x < (s ? 18 : 20); x++) { const c = YARN[row[(x + (j > 3 ? 0 : 1)) % 8]!]; if (c) b.dot("torso", c, x, 19 + j, 1, 1, Z.coat + 0.6); }
    // 소매는 어깨에서 비스듬히 내려가 무늬도 한 칸씩 물러난다.
    if (j < 2) return;
    const at = 10 + (j < 5 ? 1 : 0);
    for (const [arm, from] of s ? ([["armL", 15]] as const) : ([["armL", at - 1], ["armR", 31 - at - 1]] as const)) for (let i = 0; i < 3; i++) { const c = YARN[row[(i + 1) % 8]!]; if (c) b.dot(arm, c, from + i, 19 + j, 1, 1, Z.arm + 0.5); }
  });
};
const fireside: ThemeSet = { id: "stroll-fireside", name: "난롯가의 눈꽃 카디건", pieces: [
  [outfit("outfit.nordic-cardigan", { top: "#6078b4", pants: "#38405c", hem: 43, flare: 1.8, dye: { main: "#6078b4", sub: "#38405c" }, extra(b) {
    knit(b); cuffs(b, "#4c6098");
    const s = isSide(b);
    b.dot("torso", "#4c6098", s ? 14 : 11, 28, s ? 5 : 10, 1, Z.coat + 0.7);
    if (front(b)) {
      for (const f of [-1, 1]) poly(b, "torso", "#7c94cc", [[24 + f * 1, 34.6], [24 + f * 5, 30], [24 + f * 4.4, 27.4], [24 + f * 2, 28.6]], Z.neck + 0.4);
      b.dot("torso", "#8ca4dc", 15, 22, 2, 7, Z.coat + 0.9);
      for (const y of [23, 25, 27]) b.dot("torso", "#38486c", 16, y, 1, 1, Z.coat + 1);
    }
  } }), "나무를 짜 넣은 눈꽃 카디건", "epic"],
  [hat("hat.green-santa", (b) => {
    const s = isSide(b), green = "#2c9c58";
    poly(b, "head", green, s ? [[32, 11], [29, 3], [21, -1], [11, 2], [5, 9], [3, 17], [7, 18], [11, 11], [14, 13]] : [[14, 12], [16, 4], [23, -1], [32, 0.6], [39, 7], [41.4, 17], [38, 17.4], [34.4, 10.6], [34, 12.6]], Z.hat, { grain: "cloth", cast: false });
    poly(b, "head", "#54c47c", s ? [[26, 3], [21, 1], [13, 4], [20, 4.6]] : [[19, 5], [24, 1], [31, 2.4], [24, 4.4]], Z.hat + 0.1, { cast: false });
    poly(b, "head", FUR, s ? ellipse(23.6, 12, 10.8, 3.2) : ellipse(24, 12.2, 11.8, 3.2), Z.hat + 0.2, { grain: "hair", cast: false });
    poly(b, "head", FUR, s ? ellipse(4.6, 18.6, 3.6, 3.6) : ellipse(40, 18.6, 3.6, 3.6), Z.hat + 0.3, { grain: "hair" });
  }), "방울 달린 초록 산타 모자", "rare"],
  [trainers("shoes.sky-trainers", "#a8d8f0", WHITE, "#5c94bc"), "하늘색 끈 운동화", "uncommon"],
  [held("hand.cocoa-mug", 0, (h) => { h.put("#d84450", [[-2.6, 4], [2.6, 4], [2.4, -2.6], [-2.4, -2.6]]); h.put("#d84450", [[2.4, 3], [4.8, 2.6], [4.8, -1.4], [2.4, -1.8], [2.4, -0.6], [3.6, -0.4], [3.6, 1.6], [2.4, 1.8]]); h.put(WHITE, [[-2.5, 1.4], [2.5, 1.4], [2.4, 0.4], [-2.4, 0.4]], { cast: false }); for (const x of [-1.2, 1]) h.put(WHITE, ellipse(x, 4.4, 1.1, 1)); }), "마시멜로 띄운 코코아", "uncommon"],
  [beast("pet.knit-snowman", -14, 24, { w: "#fdfaf4", s: "#ccd8ec", k: INK, o: "#f08c3c", g: "#2c9c58", r: "#e0486c", b: "#7c5438" }, ["   ggg    ", "  ggggg   ", "  wwwww   ", " wwwwwww  ", " wkwwwkw  ", " wwwoows  ", "  wwwws   ", " rrrrrrr b", "bwwwwwrwb ", " wwkwwrws ", " wwwwwwws ", " wwkwwwws ", "  wwwwss  "], ["          ", "   ggg    ", "  ggggg   ", "  wwwww   ", " wkwwwkw  ", " wwwoows  ", "  wwwws   ", "brrrrrrrb ", " wwwwwrw  ", " wwkwwrws ", " wwwwwwws ", " wwkwwwws ", "  wwwwss  "]), "목도리 두른 눈사람", "rare"],
] };

// ---- 새하얀 산책 ----
/** 설탕으로 얼굴을 그린 생강 쿠키 가면. 얼굴 앞에 쓰는 납작한 판이라 머리카락과 모자는 그대로 보인다. */
const cookie = mask("glasses.cookie-mask", (b) => {
  if (isBack(b)) { b.dot("head", INK, 11, 12, 10, 1, G); return; }
  const s = isSide(b), DOUGH = "#c89858";
  poly(b, "head", DOUGH, s ? [[25, 14], [31, 13.6], [33.6, 18], [33.4, 24], [30.6, 28.8], [25.6, 28.4], [24.4, 21]] : ellipse(24, 21, 9.2, 8.8), G, { soft: true });
  if (s) { b.dot("head", INK, 11, 12, 6, 1, G - 0.1); b.dot("head", "#e8f4ff", 18, 12, 2, 2, G + 1); b.dot("head", "#3c78d8", 19, 12, 1, 2, G + 1.1); b.dot("head", "#6c50b8", 18, 11, 3, 1, G + 1); b.dot("head", "#f890b0", 17, 15, 1, 1, G + 1); b.dot("head", "#e84c80", 20, 16, 2, 2, G + 1); return; }
  // 이마의 소용돌이 설탕
  b.dot("head", "#f8a8c4", 15, 9, 2, 2, G + 1); b.dot("head", "#e0486c", 16, 10, 1, 1, G + 1.1);
  for (const [x, iris] of [[12, 13], [18, 18]] as const) { b.dot("head", "#6c50b8", x, 11, 2, 1, G + 1); b.dot("head", "#f4faff", x, 12, 2, 2, G + 1); b.dot("head", "#3c78d8", iris, 12, 1, 2, G + 1.1); }
  for (const x of [11, 20]) b.dot("head", "#f890b0", x, 15, 1, 1, G + 1);
  stamp(b, "head", ["pp pp", "ppppp", " ddd "].map((r) => r.slice(0, 5)), { p: "#f06c98", d: "#c83868" }, 14, 15, G + 1, { line: null });
  b.dot("head", WHITE, 15, 14, 2, 1, G + 0.9);
  bow(b, "head", "#2c9c70", 24, 29.6, 3.4, G + 2, 1.4);
});
const stroll: ThemeSet = { id: "stroll-white", name: "새하얀 산책", pieces: [
  [outfit("outfit.white-zip-set", { top: "#f8f4ec", pants: "#ece6dc", hem: 42.4, flare: 1.4, dye: { main: "#f8f4ec", sub: "#ece6dc" }, extra(b) {
    const s = isSide(b), shade = "#c4bcb4";
    if (front(b)) {
      for (const f of [-1, 1]) poly(b, "torso", "#fffdf8", [[24 + f * 0.4, 32.4], [24 + f * 6, 31.4], [24 + f * 5, 27.6], [24 + f * 1.6, 28.6]], Z.neck + 0.4);
      b.dot("torso", "#5c5868", 16, 22, 1, 6, Z.coat + 1); b.dot("torso", "#a8a4b4", 16, 21, 1, 1, Z.coat + 1.1);
      
    } else if (isBack(b)) b.dot("torso", shade, 13, 21, 6, 1, Z.coat + 0.8);
    b.dot("torso", shade, s ? 14 : 12, 27, s ? 4 : 8, 1, Z.coat + 0.7);
        for (const [leg, x] of s ? ([["legL", 16]] as const) : ([["legL", 13], ["legR", 18]] as const)) b.dot(leg, shade, x, 29, 1, 7, Z.legs + 0.5);
  } }), "새하얀 집업 한 벌", "rare"],
  [hat("hat.white-backcap", (b) => {
    const c = "#f8f4ec", z = Z.hat, s = isSide(b);
    dome(b, c, { top: 3.6, wide: 0.7, y: 12.6, paint: { cast: false } });
    b.dot("head", "#c4bcb4", 15, 2, 2, 1, z + 1);
    if (s) { poly(b, "head", "#dcd4c8", [[16, 10.4], [5, 13.4], [4.6, 16], [15, 15]], z + 0.2); return; }
    if (isBack(b)) { poly(b, "head", "#dcd4c8", [[14, 11.6], [34, 11.6], [35, 18], [24, 20], [13, 18]], z + 0.3, { soft: true }); return; }
    b.dot("head", INK, 14, 6, 4, 1, z + 1); b.dot("head", INK, 13, 7, 6, 1, z + 1); b.dot("head", "#dcd4c8", 13, 8, 6, 1, z + 1);
  }), "거꾸로 쓴 하얀 모자", "uncommon"],
  [cookie, "생강 쿠키 가면", "epic"],
  [extra("accessory.sling-bag", (b) => {
    const s = isSide(b), z = Z.head + 0.8, BLACK = "#2c2c3c";
    poly(b, "torso", BLACK, s ? [[20, 29], [23, 28.6], [28, 38], [25.6, 39.6]] : isBack(b) ? [[17.4, 29.4], [20.4, 28], [31.4, 39], [29, 41]] : [[31, 30.4], [28, 27.6], [16, 38.4], [18.6, 41.6]], z);
    if (front(b)) { b.dot("torso", "#b4bccc", 15, 22, 1, 2, z + 0.2); }
    if (isBack(b)) { poly(b, "torso", "#38405c", [[17, 33], [28, 31], [31.6, 38], [29, 43], [19, 43]], z + 0.1, { soft: true }); b.dot("torso", "#8c98b8", 13, 24, 6, 1, z + 0.2); b.dot("torso", "#58c8e8", 14, 26, 2, 1, z + 0.2); }
    if (s) poly(b, "torso", "#38405c", [[13, 32], [19.6, 31], [20, 41.4], [13.6, 41]], z + 0.1, { soft: true });
  }), "비스듬히 멘 슬링백", "uncommon"],
  [trainers("shoes.white-trainers", "#fdfaf4", "#e4e0d8", "#b4b0c0"), "새하얀 끈 운동화", "uncommon"],
  [held("hand.cookie-bag", 0, (h) => { h.put("#d8a868", [[-4, 3], [4, 3], [4.6, -7], [-4.6, -7]], { grain: "cloth" }); h.put("#f0cc94", [[-4.4, 4.4], [-2.4, 3], [-0.8, 4.4], [0.8, 3], [2.4, 4.4], [4.4, 3], [4.2, 1.6], [-4.2, 1.6]], { cast: false }); h.put("#a86c3c", ellipse(-1.6, 6, 2.2, 2.4)); h.put(WHITE, ellipse(-1.6, 6.6, 0.8, 0.6), { cast: false }); h.put("#e0486c", [[0, -0.4], [2, 1.2], [2, -3], [0, -4.8], [-2, -3], [-2, 1.2]], { cast: false }); }), "갓 구운 쿠키 봉투", "uncommon"],
] };

export const STROLL_SETS = [fireside, stroll] as const satisfies readonly ThemeSet[];
