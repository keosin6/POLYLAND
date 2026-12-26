import { beast } from "../beasts";
import { hat, shoes } from "../gear";
import { held, mirrored } from "../held";
import { outfit } from "../outfits";
import { dressed, each, extra, mask, pauldron } from "../splendor";
import { back } from "../wings";
import { belt, both, braids, cuffs, ellipse, front, gloves, GOLD, heldArt, highCollar, INK, isBack, isSide, lapels, pack, PALE, ragged, star, stripes, tails, wideHat, Z, type Point, type ThemeSet } from "./kit";

// 출동 상자를 채우는 세트: 기마 순찰대, 항공 구조대, 비밀 수사관
const cavalry: ThemeSet = { id: "mounted-patrol", name: "기마 순찰대", pieces: [
  [outfit("outfit.mounted-patrol", {
    top: "#2f4f94", sleeve: "#2f4f94", pants: "#f0ead8", collar: GOLD, belt: "#f4f0e4", hem: 41, flare: 1.4, dye: { main: "#2f4f94", sub: "#b83c4c" },
    extra(b) {
      ragged(b, "#b83c4c", 56, 5, { deep: "#7c2440", teeth: 4 }); braids(b, GOLD, 4, 3); tails(b, "#2f4f94", "#b83c4c", 50, 1.6, GOLD); pauldron(b, "#f0c45c", "#a8702f", 1); cuffs(b, "#b83c4c"); gloves(b, "#f8f4ea");
      for (const leg of ["legL", "legR"] as const) b.dot(leg, "#b83c4c", isSide(b) ? 15 : leg === "legL" ? 11 : 20, 28, 1, 5, Z.legs + 1);
      if (isBack(b)) { b.shape("torso", GOLD, star(24, 38, 5), { z: Z.cape + 1 }); b.shape("torso", PALE, star(24, 38, 2.2), { z: Z.cape + 1.1, cast: false }); }
    },
  }), "기마대 예복", "epic"],
  [hat("hat.plumed-shako", (b) => {
    const s = isSide(b), x = s ? 27 : 24;
    b.shape("head", "#24386c", s ? [[14, 12], [15.4, -2], [33, -3], [34.4, 11], [24, 13]] : [[14, 12], [15, -2.4], [24, -4], [33, -2.4], [34, 12], [24, 13.8]], { grain: "cloth" }); b.shape("head", GOLD, [[15.2, -3.4], [24, -5], [32.8, -3.4], [33, 0], [24, -1.4], [15, 0]], { z: Z.hat + 0.2 }); b.shape("head", GOLD, [[14, 9], [24, 11], [34, 9], [34, 11.4], [24, 13.4], [14, 11.4]], { z: Z.hat + 0.2 });
    for (const [dx, y, r] of [[0, -8, 3], [1, -12, 3.6], [2.4, -16, 3.4]] as const) b.shape("head", "#c83c4c", ellipse(x + dx * (isBack(b) ? -1 : 1), y, r, r * 0.95), { z: Z.hat + 0.3, grain: "hair" });
    if (isBack(b)) return; b.shape("head", "#141c38", s ? [[26, 11], [36, 10.6], [38.6, 13.6], [28, 14]] : [[14.6, 12], [24, 13.8], [33.4, 12], [32, 16], [24, 17.2], [16, 16]], { z: Z.hat + 0.4 }); b.shape("head", "#f0c45c", star(x, 4, 4.6, 2.6, 8), { z: Z.hat + 0.5 }); b.shape("head", "#58a0dc", ellipse(x, 4, 1.7, 1.7), { z: Z.hat + 0.6 });
  }), "붉은 깃 군모", "rare"],
  [dressed(shoes("shoes.riding-spurs", "#2c2434", "#a8702f", 42, "#4c3c50"), (b) => each(b, (leg, x, k) => { b.shape(leg, "#6c5c74", [[x - 1.4, 44], [x - 0.4, 44], [x - 0.4, 51], [x - 1.4, 51]], { z: Z.shoes + 1, cast: false }); b.shape(leg, GOLD, [[x - 3, 53], [x + 3, 53], [x + 3, 54.4], [x - 3, 54.4]], { z: Z.shoes + 1 }); b.shape(leg, "#f0c45c", star(isSide(b) ? x - 4.6 : x + k * 4.8, 53.6, 2.4), { z: Z.shoes + 1.1 }); })), "박차 달린 승마 장화", "rare"],
  [heldArt("hand.cavalry-saber", ["         ww", "        wwl", "       wwl ", "       wwl ", "      wwl  ", "      wwl  ", "     wwl   ", "     wwl   ", "     wwl   ", "    wwl    ", "    wwl    ", "    wwl    ", " gggggg    ", " g rrg     ", " g rr      ", " g rr      ", " ggrr      ", "   gg      ", "   yy      ", "  yyyy     "], { w: "#f4f8ff", l: "#90a8d0", g: "#e9b659", r: "#b83c4c", y: "#f8d880" }, 3, 14), "기병도", "rare"],
  [beast("pet.patrol-horse", -15, 22, { b: "#9c6040", l: "#c88c60", d: "#5c3430", m: "#3a2430", w: "#fff4e4", k: INK, n: "#2f4f94", y: "#f0c45c" }, ["         m b b  ", "        mmbbbb  ", "       mmbbkbbb ", "       mmbbbbwww", "       mbbbb www", " m    nnbbbd    ", "mmbbbnyynbbb    ", "mmbbbnyynbbb    ", "m bbbbnnbbbb    ", "m bllllllbbb    ", "  bbbdddbbb     ", "  bb d  bbd     ", "  bd d  b d     ", "  bd d  b d     ", "  ww w  w w     ", "  kk k  k k     "], ["         m b b  ", "        mmbbbb  ", "       mmbbkbbb ", "       mmbbbbwww", "       mbbbb www", "      nnbbbd    ", " mbbbnyynbbb    ", "mmbbbnyynbbb    ", "mmbbbbnnbbbb    ", " mbllllllbbb    ", "  bbbdddbbb     ", "  bbd   dbb     ", " bb d   d bb    ", " b  d   d  b    ", " w  w   w  w    ", " k  k   k  k    "]), "순찰마", "epic"],
  [pack("back.patrol-banner", (b, put) => {
    const k = isBack(b) ? 1 : -1; const at = (p: readonly (readonly [number, number])[]) => p.map(([x, y]) => [24 + (x - 24) * k, y] as const);
    put("#8c5c3c", at([[32.6, -8], [34.4, -8], [34.4, 46], [32.6, 46]]), 0); put("#f0c45c", at([[31, -9], [33.5, -16], [36, -9]]), 0.1);
    put("#2f4f94", at([[34, -7], [44, -5], [52, -7.6], [49, 1], [52, 10], [43, 12], [34, 10]]), 0.2, { grain: "cloth" }); put(GOLD, at([[34, 7.4], [43, 9.4], [51.2, 7.4], [52, 10], [43, 12], [34, 10]]), 0.3, { cast: false }); put("#f0c45c", at(star(41.6, 1.4, 4.6)), 0.4);
  }), "순찰대 깃발", "rare"],
  [extra("accessory.medal-row", (b) => { if (isBack(b)) return; for (const [i, c] of ["#c83c4c", "#4c8cd0", "#5cac74"].slice(0, isSide(b) ? 1 : 3).entries()) { const x = isSide(b) ? 25 : 26 + i * 2.6, y = 31.6 + i * 0.4; b.shape("torso", c, [[x - 1.1, y], [x + 1.1, y], [x + 1.1, y + 3], [x - 1.1, y + 3]], { z: Z.neck + 3 }); b.shape("torso", "#f8d880", ellipse(x, y + 4.4, 1.5, 1.5), { z: Z.neck + 3.1 }); } }), "세 줄 훈장", "uncommon"],
] };

const rescue: ThemeSet = { id: "air-rescue", name: "항공 구조대", pieces: [
  [outfit("outfit.air-rescue", {
    top: "#e4703c", sleeve: "#e4703c", pants: "#e4703c", collar: "#2c3450", hem: 40, flare: 0, puff: true, dye: { main: "#e4703c", sub: "#2c3450" },
    extra(b) {
      both(b, "torso", "#2c3450", isSide(b) ? [[21, 29], [24, 29], [24.6, 40], [21.6, 40]] : [[19.6, 29], [22, 28.8], [21.4, 40], [18.8, 40]], { z: Z.coat + 2 }); belt(b, "#2c3450", "#d8dce8"); stripes(b, "#fff4c0", [24], 5); cuffs(b, "#2c3450"); gloves(b, "#3c4668");
      for (const leg of ["legL", "legR"] as const) { const x = isSide(b) ? 14 : leg === "legL" ? 11 : 17; b.dot(leg, "#fff4c0", x, 31, 4, 1, Z.legs + 1); b.dot(leg, "#2c3450", x, 27, 4, 1, Z.legs + 1); }
      if (front(b)) { b.dot("torso", "#d8dce8", 14, 21, 1, 3, Z.coat + 4); b.dot("torso", "#f8f4ea", 18, 21, 2, 2, Z.coat + 4); }
      if (isBack(b)) { b.shape("torso", "#f8f4ea", ellipse(24, 34, 4.4, 4.4), { z: Z.cape }); b.shape("torso", "#d8484c", [[23, 31], [25, 31], [25, 33], [27, 33], [27, 35], [25, 35], [25, 37], [23, 37], [23, 35], [21, 35], [21, 33], [23, 33]], { z: Z.cape + 1, cast: false }); }
    },
  }), "구조 비행복", "epic"],
  [hat("hat.rescue-helmet", (b) => {
    const s = isSide(b); b.shape("head", "#f4f0e6", s ? [[12, 23], [10.6, 11], [15, 2], [24, -0.6], [33, 2], [37, 11], [26, 13], [23, 25]] : [[11.6, 23], [10.6, 11], [15, 2], [24, -0.8], [33, 2], [37.4, 11], [36.4, 23], [33, 24], [32, 14], [16, 14], [15, 24]]); b.shape("head", "#e4703c", s ? [[13, 5], [35, 5], [36, 8], [11.4, 9]] : [[21.4, -0.6], [26.6, -0.6], [26.6, 11], [21.4, 11]], { z: Z.hat + 0.1, cast: false });
    if (isBack(b)) { b.shape("head", "#f4f0e6", ellipse(24, 13, 13, 13), { z: Z.hat }); b.shape("head", "#e4703c", [[21.4, 0], [26.6, 0], [26.6, 25], [21.4, 25]], { z: Z.hat + 0.1, cast: false }); return; }
    b.shape("head", "#2c3450", s ? [[24, 8], [37, 6.4], [39, 13], [26, 15]] : [[13.6, 8], [24, 9.6], [34.4, 8], [34.8, 14], [24, 16], [13.2, 14]], { z: Z.hat + 0.3, fade: { to: "#58b0d8", from: 15, until: 8 } }); b.dot("head", "#e0f8ff", s ? 19 : 11, 7, 3, 1, Z.hat + 0.4);
    b.shape("head", "#2c3450", s ? [[24, 20], [33, 23], [33, 25], [24, 23]] : [[13, 20], [19, 25], [21, 24], [21, 26], [18, 27], [12, 22]], { z: Z.hat + 0.5 }); for (const x of s ? [21] : [11.6, 36.4]) b.shape("head", "#2c3450", ellipse(x, 18.6, s ? 3.4 : 2.4, 3.8), { z: Z.hat + 0.4 });
  }, true), "구조대 비행 헬멧", "rare"],
  [dressed(shoes("shoes.rescue-boots", "#3c4668", "#fff4c0", 46, "#e4703c"), (b) => each(b, (leg, x) => { b.shape(leg, "#fff4c0", [[x - 2.4, 50], [x + 2.4, 50], [x + 2.4, 51.6], [x - 2.4, 51.6]], { z: Z.shoes + 1, cast: false }); b.shape(leg, "#d8dce8", ellipse(x + 0.6, 55.4, 2.4, 1.6), { z: Z.shoes + 1 }); })), "구조대 안전화", "uncommon"],
  [back("back.rotor-pack", (b) => {
    const side = isSide(b), z = isBack(b) ? Z.cape + 0.5 : side ? Z.arm + 0.3 : Z.behind, cx = side ? 14 : 24, k = side ? 0.6 : 1, turn = [1, 0.35, -0.6, 0.8, 0.2, -0.9][b.frame]!;
    const put = (color: string, p: readonly Point[], dz = 0, paint = {}) => b.shape("float", color, p.map(([x, y]) => [cx + x * k, y] as const), { z: z + dz, ...paint });
    put("#2c3450", [[-1.4, -14], [1.4, -14], [1.8, 24], [-1.8, 24]]); put("#e4703c", [[-9, 20], [-6, 16], [6, 16], [9, 20], [9, 40], [6, 44], [-6, 44], [-9, 40]], 0.1); put("#f8f4ea", [[-9, 27], [9, 27], [9, 31], [-9, 31]], 0.2, { cast: false }); put("#d8dce8", ellipse(0, 36, 4, 4), 0.2); put("#58b0d8", ellipse(0, 36, 2.4, 2.4), 0.3, { cast: false });
    for (const [n, w] of [[1, turn], [-1, turn], [1, turn * 0.42 - 0.3], [-1, turn * 0.42 - 0.3]] as const) { const r = 27 * Math.abs(w) + 6, dy = (1 - Math.abs(w)) * 4 * n; put("#d8dce8", [[0, -13.4], [n * r * 0.3, -14.6 + dy * 0.3], [n * r, -13.8 + dy], [n * r, -11.6 + dy], [n * r * 0.3, -11.4 + dy * 0.3]], 0.3, { lift: n * 0.12 }); put("#e4703c", [[n * r * 0.86, -13.8 + dy], [n * r, -13.8 + dy], [n * r, -11.6 + dy], [n * r * 0.86, -11.6 + dy]], 0.4, { cast: false }); }
    put("#2c3450", ellipse(0, -13, 3, 2.4), 0.5); put("#d8484c", ellipse(0, -15.6, 1.4, 1.4), 0.6);
  }, true), "회전 날개 배낭", "epic"],
  [heldArt("hand.search-light", ["          yyy", "         yyyw", " kkkkkkkkcyww", "kooooooookcyw", "kowwoooookcyw", "kooooooookcyw", " kkkkkkkkcyww", "   kk    yyyw", "   kk     yyy", "   kk        ", "   kk        "], { k: "#2c3450", o: "#e4703c", w: "#ffd8b8", c: "#a8d8f0", y: "#fff0a0" }, 3, 8), "구조 탐조등", "uncommon"],
  [beast("pet.mini-copter", -15, 2, { o: "#e4703c", l: "#ffb080", d: "#9c4030", c: "#8cdcf4", w: "#f4fcff", s: "#d8dce8", k: "#2c3450", r: "#e84c50" }, ["ssssssssssssss  ", "      kk        ", "     oooo       ", "s  ooooooooo    ", "ksoooooccwco    ", "sooooollccwcc   ", "  ddooollcccc   ", "    ddoooooo    ", "     k   k      ", "   kkkkkkkkk    "], ["   sssssssss    ", "      kk        ", "     oooo       ", "k  ooooooooo    ", "ssoooooccwco    ", "kooooollccwcc   ", "  ddooollcccc   ", "    ddoooooo    ", "     k   k      ", "   kkkkkkkkk    "]), "꼬마 구조 헬기", "epic"],
  [extra("accessory.rescue-rope", (b) => { const s = isSide(b); for (const [i, r] of [6, 4.6].entries()) b.shape("torso", i ? "#fff4c0" : "#f0c45c", s ? ellipse(22, 40, r * 0.6, r) : ellipse(isBack(b) ? 32 : 16, 41, r * 0.8, r), { z: Z.hand + 2 + i * 0.1 }); b.shape("torso", "#2c3450", s ? ellipse(22, 40, 1.8, 3) : ellipse(isBack(b) ? 32 : 16, 41, 2.3, 3.2), { z: Z.hand + 2.3, cast: false }); if (!isBack(b)) b.shape("torso", "#d8dce8", s ? ellipse(26, 36, 1.4, 2) : ellipse(19.6, 36.4, 1.5, 2.1), { z: Z.hand + 2.4 }); }), "구조 밧줄", "uncommon"],
] };

const agent: ThemeSet = { id: "secret-agent", name: "비밀 수사관", pieces: [
  [outfit("outfit.secret-agent", {
    top: "#2c2c40", sleeve: "#2c2c40", pants: "#2c2c40", inner: "#f8f4ea", hem: 40, flare: 0.4, dye: { main: "#2c2c40", sub: "#a83c50" },
    extra(b) {
      lapels(b, "#403f5c", 38); tails(b, "#2c2c40", "#a83c50", 54, 3.4, "#54527c"); highCollar(b, "#2c2c40", "#a83c50", 4, 1.6); cuffs(b, "#f8f4ea");
      if (front(b)) { b.shape("torso", "#a83c50", [[22.8, 30], [25.2, 30], [25.6, 37], [24, 39.4], [22.4, 37]], { z: Z.neck + 0.6 }); b.dot("torso", "#58d8f0", 12, 22, 1, 1, Z.coat + 4); b.dot("torso", GOLD, 15, 24, 2, 1, Z.neck + 1); }
    },
  }), "비밀 수사관의 긴 외투", "epic"],
  [hat("hat.shadow-fedora", (b) => { wideHat(b, "#2c2c40", "#a83c50", 13.6, [[15.4, 11], [15, 3], [19, -2.4], [23, 0.4], [25.6, 0.4], [29.4, -2.4], [33, 3], [32.6, 11], [24, 13]]); if (!isBack(b)) b.shape("head", "#f8f4ea", isSide(b) ? [[19, 8], [22, 1], [24, 9]] : [[29, 8.6], [32.6, 1], [33.4, 8]], { z: Z.hat + 0.2 }); }), "그림자 중절모", "uncommon"],
  [dressed(shoes("shoes.silent-oxfords", "#1f1e30", "#a83c50", 52), (b) => each(b, (leg, x) => { b.shape(leg, "#f8f4ea", ellipse(x, 54.8, 2.8, 1.5), { z: Z.shoes + 1 }); b.shape(leg, "#54527c", [[x - 1, 53], [x + 1, 53], [x + 1, 54], [x - 1, 54]], { z: Z.shoes + 1.1, cast: false }); })), "소리 없는 구두", "uncommon"],
  [mask("glasses.scan-monocle", (b) => { const s = isSide(b), x = s ? 16 : 17; for (const [dx, dy, w, h] of [[0, 11, 5, 1], [0, 16, 5, 1], [-1, 12, 1, 4], [5, 12, 1, 4]] as const) b.dot("head", "#54527c", x + dx, dy, w, h); b.dot("head", "#58d8f0", x, 12, 5, 4); b.dot("head", "#c8f8ff", x + 1, 12, 2, 1); b.dot("head", "#e85c70", x + 2, 13, 1, 2); b.dot("head", "#58d8f0", x + 6, 10, 1, 2); if (!s) b.dot("head", "#54527c", 10, 13, 6, 1); b.spark("head", "#ffffff", x + 4, 15, 0); }), "분석 외눈 안경", "rare"],
  [held("hand.evidence-case", 0, (h) => { h.line("#54527c", -3, 0.6, 3, 0.6, 1.2); h.line("#54527c", -3, 0.6, -3, -2.4, 1.2); h.line("#54527c", 3, 0.6, 3, -2.4, 1.2); h.put("#b8bccc", [[-8, -2], [8, -2], [8, -9], [-8, -9]], { lift: 0.1 }); for (const x of [-7, 7]) h.put("#e4e8f4", [[x - 1, -2], [x + 1, -2], [x + 1, -9], [x - 1, -9]], { cast: false }); h.line("#54527c", -8, -4.4, 8, -4.4, 0.9, { cast: false }); h.put("#58d8f0", mirrored([[0, -3.4], [1.6, -3.8], [1.6, -5.4], [0, -5.8]]), { lift: 0.2 }); }), "은빛 증거 가방", "uncommon"],
  [pack("back.holo-map", (_, put) => {
    // 등 뒤에 뜬 도시 지도 화면
    put("#2c5c8c", [[-1, -2], [49, -2], [46, 30], [2, 30]], 0, { fade: { to: "#24305c", from: 4, until: 30 } }); const line = (x: number, y: number, u: number, v: number, c = "#4cb4d8", w = 0.75) => { const d = Math.hypot(u - x, v - y), nx = (-(v - y) / d) * w, ny = ((u - x) / d) * w; put(c, [[x + nx, y + ny], [u + nx, v + ny], [u - nx, v - ny], [x - nx, y - ny]], 0.1, { cast: false, lift: 0.2 }); };
    for (const y of [5, 14, 23]) line(1, y, 47, y); for (const x of [9, 24, 38]) line(x, -1, x, 29); line(2, 27, 22, 2, "#a8f0ff"); line(30, 29, 46, 8, "#a8f0ff");
    for (const [x, y] of [[12, 10], [41, 18]] as const) { put("#e85c70", ellipse(x, y, 2.6, 2.6), 0.2); put("#ffe0e0", ellipse(x, y, 1.1, 1.1), 0.3, { cast: false }); }
    for (const [x, y] of [[-2, -3], [50, -3], [47, 31], [1, 31]] as const) put("#a8f0ff", ellipse(x, y, 1.5, 1.5), 0.3);
  }), "수사 상황판", "epic"],
  [beast("pet.detective-hedgehog", -14, 27, { s: "#6c4c44", p: "#a07c64", f: "#f4d8b0", k: INK, h: "#c09058", d: "#8c6038", g: "#8cc8e8", w: "#ffffff", y: "#e9b659" }, ["      hh       ", "    hhhhhh     ", "   dhhddhhhd   ", " sp ffffffkk   ", "spssfkffkff    ", "pspsffffffkk   ", "spspffkkfffyyy ", "pspspffff ygggy", " spsphhhhffgwgy", "  spshhhh ygggy", "   ff  ff  yyy "], ["      hh       ", "    hhhhhh     ", "   dhhddhhhd   ", " ps ffffffkk   ", "pspsfkffkff yyy", "spssffffffkygwg", "pspsffkkffffggg", "spspsffff  yygy", " pspshhhhf yy  ", "  pshhhhh      ", "  ff    ff     "]), "탐정 고슴도치", "rare"],
] };
export const PATROL = [cavalry, rescue, agent] as const satisfies readonly ThemeSet[];
