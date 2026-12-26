import { LEGS, legTube } from "./body";
import { bothArms, cloak, epaulettes, GAUNTLET, outfit } from "./outfits";
import { ellipse, mirror, type Point } from "./shading";
import { Z, type Brush } from "./sprite";

// 화려한 옷. 기본 틀은 outfits.ts의 outfit이 그리고, 여기서는 겹치마, 장식, 어깨를 얹는다.
const GOLD = "#e9b659", PALE = "#fff0b8", cloth = "cloth" as const;
const isSide = (b: Brush) => b.facing === "side";
/** 치마 위에 한 겹 더 두른다. from에서 to까지 내려오고 끝은 물결 모양이다. */
const tier = (b: Brush, color: string, from: number, to: number, wide: number, z: number = Z.coat, fade?: string) => {
  const [l, r] = isSide(b) ? [19.6 - wide * 0.8, 28 + wide * 0.8] : [18 - wide, 30 + wide], [tl, tr] = isSide(b) ? [20.4, 27.4] : [19.2, 28.8], n = 8;
  const hem = Array.from({ length: n + 1 }, (_, i) => [r - ((r - l) * i) / n, to + (i % 2 ? 1.6 : 0)] as const);
  b.shape("torso", color, [[tl, from], [tr, from], ...hem], { z, fade: fade ? { to: fade, from: from + 2, until: to + 2 } : undefined });
};
const bow = (b: Brush, color: string, x: number, y: number, r = 3, z: number = Z.neck + 1) => { b.shape("torso", color, [[x, y], [x - r, y - r * 0.7], [x - r, y + r * 0.7]], { z }); b.shape("torso", color, [[x, y], [x + r, y - r * 0.7], [x + r, y + r * 0.7]], { z, lift: -0.1 }); };
const gem = (b: Brush, color: string, x: number, y: number, z: number = Z.neck + 2) => { b.dot("torso", GOLD, x - 1, y, 4, 2, z); b.dot("torso", color, x, y, 2, 2, z); b.dot("torso", "#fffbe8", x, y, 1, 1, z); };
const front = (b: Brush) => b.facing === "front";

export const starGown = outfit("outfit.star-gown", {
  top: "#3a4a8c", sleeve: "#e6e2f4", pants: "#d9b48c", hem: 38, flare: 0, puff: true, dress: true, skirt: { color: "#2f3c78", hem: 53, flare: 7.4 },
  extra(b) {
    tier(b, "#3f519a", 35.4, 51, 6.2, Z.coat, "#8f7cc4"); tier(b, "#5a6ab4", 35.4, 43, 4, Z.coat, "#b7a0d8");
    b.shape("torso", GOLD, isSide(b) ? [[20.4, 34.4], [27.4, 34.4], [27.4, 36], [20.4, 36]] : [[19, 34.4], [29, 34.4], [29, 36], [19, 36]], { z: Z.coat + 1 });
    if (front(b)) gem(b, "#8fd0f0", 15, 20);
    if (b.facing === "back") bow(b, "#e6e2f4", 24, 35.6, 4.6, Z.coat + 2);
    for (const [x, y, i] of isSide(b) ? ([[13, 32, 0], [17, 29, 1], [19, 33, 0]] as const) : ([[10, 33, 0], [13, 29, 1], [16, 34, 1], [19, 30, 0], [22, 33, 1], [16, 27, 0]] as const)) b.spark("torso", i ? "#fff3c0" : "#e4ecff", x, y, i);
  },
});
export const roseGown = outfit("outfit.rose-gown", {
  top: "#c4506a", sleeve: "#fbeae4", pants: "#e8c3a4", hem: 38, flare: 0, puff: true, dress: true, skirt: { color: "#f3c9c8", hem: 53, flare: 7.2, trim: "#fff4ec" },
  extra(b) {
    // 레이스를 댄 겹치마 세 단
    for (const [color, to, wide, z] of [["#e98fa0", 47.4, 5.8, -2], ["#d86a80", 42.4, 4, -1], ["#c4506a", 38, 2.2, 0]] as const) { tier(b, "#fff4ec", 35.4, to + 1.6, wide + 0.3, Z.coat + z * 0.1 - 0.05); tier(b, color, 35.4, to, wide, Z.coat + z * 0.1); }
    for (const x of isSide(b) ? [12, 19] : [10, 15, 20]) { b.dot("torso", "#a8304c", x, 32, 2, 2, Z.coat + 1); b.dot("torso", "#f3a6b0", x, 32, 1, 1, Z.coat + 1); }
    if (front(b)) { b.shape("torso", "#fbeae4", [[20.4, 29], [27.6, 29], [24, 34.4]], { z: Z.coat + 1, cast: false }); bow(b, "#a8304c", 24, 31, 3); }
    if (b.facing === "back") { bow(b, "#a8304c", 24, 36, 5.6, Z.coat + 2); b.shape("torso", "#a8304c", [[23, 37], [20, 47], [23, 46]], { z: Z.coat + 2 }); b.shape("torso", "#a8304c", [[25, 37], [28, 47], [25, 46]], { z: Z.coat + 2 }); }
  },
});
export const nightLace = outfit("outfit.night-lace", {
  top: "#3b3048", sleeve: "#3b3048", pants: "#4a3444", collar: "#f1e6ea", hem: 38, flare: 0, puff: true, dress: true, skirt: { color: "#35293f", hem: 50, flare: 5.8, trim: "#e6d6e0" },
  extra(b) {
    if (!isSide(b)) b.shape("torso", "#9c2f44", [[22, 36], [26, 36], [29, 48.6], [24, 49.6], [19, 48.6]], { z: Z.coat, grain: cloth });
    tier(b, "#463852", 35.4, 41, 3.8, Z.coat - 0.5);
    for (const y of [38, 41, 44]) if (!isSide(b)) b.rect("torso", "#e6d6e0", 22, y, 4, 1, Z.coat + 1);
    if (front(b)) { bow(b, "#9c2f44", 24, 31.4, 3.4); gem(b, "#c8344c", 15, 21); }
    if (b.facing === "back") bow(b, "#9c2f44", 24, 35.6, 5, Z.coat + 2);
    bothArms(b, "#e6d6e0", [[11.4, 38.4], [16, 40.6], [15.4, 43], [9.6, 41]]);
  },
});
/** 한복 치마저고리 */
export const hanbokDress = outfit("outfit.hanbok-dress", {
  top: "#f6e3c4", sleeve: "#f6e3c4", pants: "#f6ead6", hem: 34.6, flare: 0, dress: true, skirt: { color: "#dc5468", hem: 53.4, flare: 7.4 },
  extra(b) {
    tier(b, "#dc5468", 33.4, 52.4, 7.2, Z.coat - 0.5, "#f09a92");
    // 색동 소매 끝
    for (const [i, c] of ["#d9566a", "#f0c25a", "#4f8f9c"].entries()) bothArms(b, c, [[12.6 - i * 0.9, 36 + i * 1.7], [17 - i * 0.9, 38.2 + i * 1.7], [16.2 - i * 0.9, 39.9 + i * 1.7], [11.7 - i * 0.9, 37.7 + i * 1.7]]);
    if (isSide(b)) { b.rect("armL", "#d9566a", 22, 37, 4, 1, Z.arm + 1); b.rect("armL", "#4f8f9c", 22, 39, 4, 1, Z.arm + 1); }
    if (front(b)) {
      b.shape("torso", "#fffaf0", [[20.4, 28.4], [22, 28.2], [25.6, 33], [24, 34]], { z: Z.neck }); b.shape("torso", "#fffaf0", [[27.6, 28.4], [26, 28.2], [23.6, 31.4], [25, 32.4]], { z: Z.neck - 0.5 });
      b.shape("torso", "#8a2f5c", [[24.4, 32.4], [27, 32.8], [27.6, 45], [25.4, 45.6]], { z: Z.neck + 1 }); b.shape("torso", "#8a2f5c", [[23.4, 33], [25, 33], [23.6, 41], [21.6, 41]], { z: Z.neck + 1 });
    }
    for (const [x, y] of isSide(b) ? [[14, 31], [18, 33]] : [[11, 33], [14, 31], [18, 32], [21, 33]]) { b.dot("torso", "#ffe09a", x!, y!, 1, 1, Z.coat); b.dot("torso", "#fff2e0", x! + 1, y!, 1, 1, Z.coat); }
  },
});
/** 도포와 술띠 */
export const scholarHanbok = outfit("outfit.hanbok-coat", {
  top: "#6f9fb8", sleeve: "#6f9fb8", pants: "#f3ead8", inner: "#f8f1e2", collar: "#fbf6ea", hem: 51, flare: 4,
  extra(b) {
    bothArms(b, "#6f9fb8", [[17.6, 32], [10.4, 38], [8.6, 45.4], [15.6, 46], [18.6, 37]], Z.arm + 1); bothArms(b, "#fbf6ea", [[8.8, 43.8], [15.8, 44.4], [15.6, 46], [8.4, 45.4]], Z.arm + 1.5);
    b.shape("torso", "#a83a4c", isSide(b) ? [[20, 33.6], [27.8, 33.6], [27.8, 35.2], [20, 35.2]] : [[19, 33.6], [29, 33.6], [29, 35.2], [19, 35.2]], { z: Z.coat + 1 });
    if (front(b)) { b.shape("torso", "#a83a4c", [[24.6, 35], [26.6, 35], [27, 46], [25, 46]], { z: Z.coat + 2 }); b.dot("torso", GOLD, 17, 30, 1, 2, Z.coat + 3); }
  },
});
/** 용 무늬 흉배를 단 붉은 곤룡포 */
export const dragonRobe = outfit("outfit.dragon-robe", {
  top: "#a8303c", sleeve: "#a8303c", pants: "#3a2f4c", trim: GOLD, collar: "#f3dfae", hem: 51, flare: 4.4,
  extra(b) {
    bothArms(b, "#a8303c", [[17.6, 31], [10.6, 37], [8.6, 45], [15.4, 46], [18.8, 37]], Z.arm + 1); bothArms(b, "#3f5a94", [[8.8, 43.2], [15.6, 44], [15.4, 46], [8.4, 45]], Z.arm + 1.5);
    const badge = (x: number, y: number, r: number, z: number, anchor: "torso" | "armL" | "armR" = "torso") => { b.shape(anchor, GOLD, ellipse(x, y, r, r), { z, lift: 0.1 }); b.shape(anchor, "#7f2434", ellipse(x, y, r - 1.3, r - 1.3), { z, cast: false }); };
    if (!isSide(b)) {
      badge(24, 34, 4.2, Z.coat + 1); badge(15.4, 31.8, 2.4, Z.arm + 2, "armL"); badge(32.6, 31.8, 2.4, Z.arm + 2, "armR");
      for (const [x, y] of [[14, 22], [15, 21], [16, 22], [17, 23], [16, 24], [15, 23]]) b.dot("torso", PALE, x!, y!, 1, 1, Z.coat + 2);
    } else badge(24, 32, 2.6, Z.arm + 2, "armL");
    b.shape("torso", "#2f2a3e", isSide(b) ? [[19.8, 39], [28, 39], [28, 41], [19.8, 41]] : [[18.4, 39], [29.6, 39], [29.8, 41], [18.2, 41]], { z: Z.coat + 1 });
    for (const x of isSide(b) ? [15, 17] : [13, 16, 18]) b.dot("torso", "#8fd0b0", x, 26, 1, 1, Z.coat + 2);
  },
});
/** 검은 바탕에 금줄을 두른 총감 정복 */
export const marshalUniform = outfit("outfit.marshal", {
  top: "#2f3450", sleeve: "#2f3450", pants: "#e6dfd2", trim: GOLD, collar: "#a8303c", belt: "#f0e6d2", hem: 45, flare: 2,
  extra(b) {
    epaulettes(b, "#f0c868");
    const side = isSide(b), z = b.facing === "back" ? Z.cape : side ? Z.arm + 2 : Z.arm + 1;
    // 한쪽 어깨에만 걸친 망토
    const cape: Point[] = side ? [[20, 29], [26, 29], [25, 40], [21, 48], [13, 47], [17, 36]] : [[30.4, 28.6], [35, 31.6], [39.6, 47], [33, 49], [29.4, 46], [28, 34]];
    b.shape("torso", "#8c2436", b.facing === "back" ? mirror(cape) : cape, { z, grain: cloth });
    if (!side) { const edge: Point[] = [[39.4, 45.4], [39.6, 47], [33, 49], [29.4, 46], [29.4, 44.6], [33, 47.4]]; b.shape("torso", GOLD, b.facing === "back" ? mirror(edge) : edge, { z: z + 0.5, cast: false }); }
    if (!front(b)) return;
    for (const [x, y] of [[12, 21], [13, 22], [14, 23], [15, 23], [12, 22], [13, 23], [14, 24]]) b.dot("torso", y! > 22 ? "#c9923c" : "#f3d27a", x!, y!, 1, 1, Z.coat + 2);
    for (const y of [22, 25, 27]) { b.dot("torso", GOLD, 14, y, 1, 1, Z.coat + 3); b.dot("torso", GOLD, 17, y, 1, 1, Z.coat + 3); }
    b.dot("torso", "#5f9fd0", 18, 21, 1, 1, Z.coat + 3); b.dot("torso", "#d95a5a", 19, 21, 1, 1, Z.coat + 3); b.dot("torso", PALE, 18, 22, 2, 1, Z.coat + 3);
  },
});
export const archmageRobe = outfit("outfit.archmage", {
  top: "#57408c", sleeve: "#57408c", pants: "#2c2444", trim: GOLD, inner: "#9fc4e0", hem: 52, flare: 5,
  extra(b) {
    bothArms(b, "#57408c", [[17.6, 31], [10, 37], [7.4, 46], [15, 47.4], [18.8, 37]], Z.arm + 1); bothArms(b, GOLD, [[7.8, 44.2], [15.2, 45.6], [15, 47.4], [7.4, 46]], Z.arm + 1.5);
    b.shape("torso", "#3c2c6c", isSide(b) ? [[19, 28], [28.4, 28], [28.6, 33], [24, 34.4], [18.6, 33.4]] : [[14.6, 32], [19, 28], [29, 28], [33.4, 32], [28, 34], [24, 37], [20, 34]], { z: Z.neck, grain: cloth });
    b.shape("torso", GOLD, isSide(b) ? [[18.8, 32.2], [24, 33.4], [28.6, 32], [28.6, 33.4], [24, 34.8], [18.6, 33.6]] : [[14.8, 31], [20, 32.8], [24, 35.8], [28, 32.8], [33.2, 31], [33.4, 32.2], [28, 34.4], [24, 37.6], [20, 34.4], [14.6, 32.2]], { z: Z.neck + 1, cast: false });
    if (front(b)) gem(b, "#7fd0e8", 15, 22);
    for (const [x, y, i] of isSide(b) ? ([[14, 30, 0], [17, 33, 1]] as const) : ([[12, 30, 0], [19, 32, 1], [13, 33, 1], [20, 28, 0]] as const)) b.spark("torso", i ? "#ffe6a4" : "#c8e6ff", x, y, i);
  },
});
const plates = (b: Brush, main: string, bright: string, spike: number) => {
  bothArms(b, main, GAUNTLET, Z.hand + 1);
  if (isSide(b)) { b.shape("armL", bright, [[20.4, 33.6], [20.4, 29.6], [24, 27 - spike * 0.4], [27.6, 29.6], [27.6, 33.6]], { z: Z.arm + 2 }); return; }
  const pad: Point[] = [[20.4, 28.6], [15.6, 27.4], [10.6 - spike * 0.4, 28 - spike], [11.4, 33], [14, 35.4], [18.8, 33.4]];
  b.shape("armL", bright, pad, { z: Z.arm + 2 }); b.shape("armR", bright, mirror(pad), { z: Z.arm + 2, lift: -0.1 });
};
const greaves = (b: Brush, color: string) => { for (const leg of LEGS) b.shape(leg, color, legTube(leg, isSide(b), 44, 53, 2.7, 2.4), { z: isSide(b) && leg === "legR" ? Z.legs - 3 : Z.shoes - 1 }); };
export const paladinPlate = outfit("outfit.paladin", {
  top: "#ece6da", sleeve: "#cfc8c0", pants: "#b8b0ac", collar: "#e9c05e", belt: "#8a5a3c", hem: 41, flare: 1, skirt: { color: "#33589c", hem: 48, flare: 2.4, trim: GOLD },
  extra(b) {
    cloak(b, "#33589c", 51, GOLD); greaves(b, "#e9c05e"); plates(b, "#e9c05e", "#f3cf72", 2);
    if (!front(b)) return;
    b.shape("torso", "#e9c05e", [[24, 29.6], [28, 31], [27, 35], [24, 37], [21, 35], [20, 31]], { z: Z.coat + 1, lift: 0.1 }); b.dot("torso", "#5f9fd8", 15, 21, 2, 2, Z.coat + 2); b.dot("torso", "#e6f6ff", 15, 21, 1, 1, Z.coat + 2);
    b.shape("torso", GOLD, [[23, 40], [25, 40], [25.4, 46], [22.6, 46]], { z: Z.coat + 1, cast: false }); b.shape("torso", GOLD, [[21, 41.6], [27, 41.6], [27, 43], [21, 43]], { z: Z.coat + 1, cast: false });
  },
});
export const dragonArmor = outfit("outfit.dragon-armor", {
  top: "#4b4356", sleeve: "#3a3344", pants: "#332c3c", belt: "#7a2c34", hem: 43, flare: 1.6, trim: "#a83a3a",
  extra(b) {
    cloak(b, "#7a2434", 49); greaves(b, "#5c5268"); plates(b, "#5c5268", "#6b6078", 5);
    // 갑옷 틈으로 새어 나오는 불빛
    if (front(b)) { for (const [x, y] of [[14, 20], [15, 21], [16, 21], [17, 20], [15, 23], [16, 23], [13, 22], [18, 22]]) b.dot("torso", "#f08a3e", x!, y!, 1, 1, Z.coat + 2); b.spark("torso", "#ffd078", 15, 21, 0); b.spark("torso", "#ffb050", 16, 23, 1); }
    if (!isSide(b)) { b.spark("armL", "#ff9a50", 11, 20, 1); b.spark("armR", "#ff9a50", 20, 20, 0); }
  },
});
export const shadowCloak = outfit("outfit.shadow", {
  top: "#33303f", sleeve: "#4b4658", pants: "#26222f", belt: "#6a4438", hem: 42, flare: 0.8,
  extra(b) {
    cloak(b, "#2c2838", 52, "#7a3448"); bothArms(b, "#8a6a58", [[12.4, 36.6], [16.6, 39.2], [15.4, 43], [10, 40.6]]);
    const s = isSide(b);
    b.shape("torso", "#a8303c", s ? [[19, 27], [28.8, 27], [28.6, 31.4], [19.6, 32]] : [[16.8, 28], [31.2, 28], [31, 31.6], [24, 33.6], [17, 31.6]], { z: Z.head + 1, grain: cloth });
    b.shape("torso", "#a8303c", s ? [[20, 29], [12, 29], [4, 33], [6, 36], [13, 34], [20, 32]] : front(b) ? [[29, 31], [34, 34], [38.6, 41], [35, 42.4], [31, 37]] : [[19, 31], [14, 34], [9.4, 42], [13, 43], [17, 37]], { z: s ? Z.cape + 1 : front(b) ? Z.behind + 1 : Z.cape + 1, grain: cloth });
    if (front(b)) { const strap: Point[] = [[18.4, 33], [20.4, 32], [30, 39], [28.6, 40.4]]; b.shape("torso", "#6a4438", strap, { z: Z.coat + 2 }); for (const [x, y] of [[14, 23], [16, 24], [18, 26]]) b.dot("torso", "#c9ccd8", x!, y!, 1, 1, Z.coat + 3); }
  },
});
export const stageIdol = outfit("outfit.stage", {
  top: "#f6f0ee", sleeve: "#f6f0ee", pants: "#f1e2dc", trim: "#6aa8c8", collar: "#6aa8c8", hem: 37, flare: 0, puff: true, skirt: { color: "#6aa8c8", hem: 44.6, flare: 4.4, trim: "#fbf6f2" },
  extra(b) {
    tier(b, "#f3b6c4", 35.4, 41, 3.6, Z.coat); epaulettes(b, "#f0c868");
    if (front(b)) { bow(b, "#e0708c", 24, 31.6, 4); b.dot("torso", "#f7cf62", 15, 20, 2, 2, Z.neck + 3); for (const y of [23, 24]) { b.dot("torso", GOLD, 14, y, 1, 1, Z.coat + 1); b.dot("torso", GOLD, 17, y, 1, 1, Z.coat + 1); } }
    if (b.facing === "back") { bow(b, "#e0708c", 24, 35.6, 7, Z.coat + 2); b.shape("torso", "#f3b6c4", ellipse(24, 35.6, 1.8, 1.8), { z: Z.coat + 3 }); }
    for (const leg of LEGS) b.shape(leg, "#fbf6f2", legTube(leg, isSide(b), 47, 54, 2.5, 2.3), { z: isSide(b) && leg === "legR" ? Z.legs - 3 : Z.shoes - 1 });
    b.spark("torso", "#fff6d0", isSide(b) ? 14 : 11, 27, 0); b.spark("torso", "#fff6d0", 20, 28, 1);
  },
});
export const whiteTuxedo = outfit("outfit.white-tuxedo", {
  top: "#f3efe8", sleeve: "#f3efe8", pants: "#ded6cf", inner: "#4a3c58", collar: "#d9c08a", hem: 43, flare: 1,
  extra(b) {
    if (b.facing === "back") { b.shape("torso", "#f3efe8", [[18.4, 40], [23.6, 40], [21.6, 50.6], [18, 49]], { z: Z.coat }); b.shape("torso", "#f3efe8", [[24.4, 40], [29.6, 40], [30, 49], [26.4, 50.6]], { z: Z.coat }); }
    if (isSide(b)) b.shape("torso", "#f3efe8", [[19.4, 40], [24, 40], [20, 50.6], [16.4, 49]], { z: Z.coat - 1 });
    if (!front(b)) return;
    bow(b, "#8c2f44", 24, 30.4, 2.6); b.shape("torso", "#c43f52", ellipse(29.4, 32.4, 1.8, 1.7), { z: Z.neck + 1 }); b.dot("torso", "#7fa86a", 19, 23, 1, 1, Z.neck + 1);
    for (const y of [23, 25]) b.dot("torso", GOLD, 15, y, 1, 1, Z.coat + 2); for (const [x, y] of [[13, 25], [13, 26], [14, 27]]) b.dot("torso", "#e9c676", x!, y!, 1, 1, Z.coat + 2);
  },
});
export const petalDress = outfit("outfit.petal-dress", {
  top: "#7fa86a", sleeve: "#cfe0b0", pants: "#e8c39c", hem: 37, flare: 0, puff: true, dress: true, skirt: { color: "#e88fa8", hem: 46, flare: 4.6 },
  extra(b) {
    const petal = (x: number, tip: number, y: number, color: string, z: number) => b.shape("torso", color, [[24 + (x - 24) * 0.3, 34.6], [x - 4.4, y - 9], [x - 3.4, y - 2.4], [tip, y], [x + 3.4, y - 2.4], [x + 4.4, y - 9]], { z, soft: true, lift: 0.08, fade: { to: "#fbe3dc", from: 41, until: y + 1 } });
    if (isSide(b)) { petal(18.4, 16, 49, "#d9708e", Z.coat - 0.5); petal(29.6, 31.4, 49, "#d9708e", Z.coat - 0.5); petal(24, 24, 51.6, "#e88fa8", Z.coat); }
    else { petal(14.4, 11.6, 47.6, "#c85f84", Z.coat - 0.5); petal(33.6, 36.4, 47.6, "#c85f84", Z.coat - 0.5); petal(19, 18, 51, "#d9708e", Z.coat); petal(29, 30, 51, "#d9708e", Z.coat); petal(24, 24, 49.6, "#ee98ae", Z.coat + 0.5); }
    for (const x of isSide(b) ? [21, 26] : [19.6, 24, 28.4]) b.shape("torso", "#6b9a58", [[x - 2.6, 35], [x + 2.6, 35], [x, 41]], { z: Z.coat + 1 });
    if (front(b)) { b.shape("torso", "#f7d880", ellipse(24, 31, 2, 1.9), { z: Z.neck + 1 }); for (const [x, y] of [[14, 20], [17, 20], [14, 21], [17, 21]]) b.dot("torso", "#fff2ee", x!, y!, 1, 1, Z.neck + 1); }
    b.spark("torso", "#fff8d8", isSide(b) ? 13 : 9, 29, 0); b.spark("torso", "#fff8d8", isSide(b) ? 20 : 22, 28, 1);
  },
});
/** 비단 날개옷 */
export const celestialRobe = outfit("outfit.celestial", {
  top: "#f3e4ea", sleeve: "#f3e4ea", pants: "#e8d9d0", hem: 36, flare: 0, dress: true, skirt: { color: "#8fbccc", hem: 53, flare: 5.4 },
  extra(b) {
    tier(b, "#a9d0d4", 34, 51.4, 5, Z.coat - 0.5, "#e9c0d0");
    bothArms(b, "#f3e4ea", [[17.6, 31], [10.4, 37], [7.6, 45.6], [14.8, 47], [18.8, 37]], Z.arm + 1); bothArms(b, "#d98aa4", [[8, 44], [15, 45.4], [14.8, 47], [7.6, 45.6]], Z.arm + 1.5);
    b.shape("torso", "#d98aa4", isSide(b) ? [[20, 33], [27.8, 33], [27.8, 36], [20, 36]] : [[19, 33], [29, 33], [29, 36], [19, 36]], { z: Z.coat + 1 });
    // 어깨 뒤로 뜬 비단 띠
    const s = isSide(b), z = b.facing === "back" ? Z.cape : Z.behind + 1;
    const silk: Point[] = [[14.6, 33], [8, 27.6], [3, 21.6], [1.4, 27], [3, 38], [1.4, 47], [5.4, 45], [6.8, 37], [5.4, 29.4], [9, 33.4], [15, 37]];
    for (const pts of s ? [silk.map(([x, y]) => [x + 5, y] as const)] : [silk, mirror(silk)]) b.shape("float", "#f0c2cc", pts, { z, soft: true, fade: { to: "#a9d8dc", from: 22, until: 46 } });
    if (front(b)) { b.shape("torso", "#8fbccc", [[20.4, 28.4], [22.2, 28.2], [25.4, 33], [23.6, 33.6]], { z: Z.neck }); b.shape("torso", "#8fbccc", [[27.6, 28.4], [25.8, 28.2], [23.6, 31.6], [25, 32.6]], { z: Z.neck - 0.5 }); b.dot("torso", "#f2c868", 15, 23, 2, 1, Z.coat + 2); b.dot("torso", "#d98aa4", 15, 24, 1, 6, Z.coat + 2); }
    for (const [x, y, i] of [[2, 13, 0], [s ? 6 : 28, 12, 1], [2, 27, 1]] as const) b.spark("float", "#fff4e8", x, y, i);
  },
});
