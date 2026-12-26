import { ARM, LEGS, legTube, SIDE_ARM } from "./body";
import { ellipse, mirror, type Point } from "./shading";
import { Z, type Brush, type DrawnPart } from "./sprite";

interface Garment {
  top: string;
  sleeve?: string;
  pants: string;
  /** 소매 끝, 밑단, 앞섶에 두르는 색 */
  trim?: string;
  /** 앞을 열었을 때 보이는 속옷 */
  inner?: string;
  /** 윗옷이 끝나는 높이와 밑단이 퍼지는 정도 */
  hem?: number;
  flare?: number;
  belt?: string;
  collar?: string;
  skirt?: { color: string; hem: number; flare: number; trim?: string };
  /** 어깨를 부풀린다. */
  puff?: boolean;
  /** 치마가 가장 넓은 옷. 물들일 때 치마가 주 색상이 된다. */
  dress?: boolean;
  /** 물들일 두 색. extra로 덧그린 색이 더 잘 보이는 옷만 적는다. */
  dye?: { main: string; sub: string };
  /** 반소매 */
  short?: boolean;
  extra?(b: Brush): void;
}

const cloth = { grain: "cloth" } as const;
const FRONT_TOP: readonly Point[] = [[18.4, 30.4], [20.6, 28.8], [27.4, 28.8], [29.6, 30.4], [28.8, 35.8]];

/** 앞뒤가 같은 치마나 긴 자락. 허리에서 밑단으로 퍼진다. */
export const drape = (side: boolean, from: number, to: number, flare: number): Point[] => (side
  ? [[20.4, from], [27.4, from], [28 + flare * 0.8, to - 0.6], [24, to + 0.5], [19.6 - flare * 0.8, to - 0.6]]
  : [[19.2, from], [28.8, from], [30.2 + flare, to - 0.8], [24, to + 0.6], [17.8 - flare, to - 0.8]]);

export const outfit = (id: string, g: Garment): DrawnPart => ({
  id,
  slot: "outfit",
  // 부 색상은 치마, 소매, 바지 가운데 가장 잘 보이는 곳. 자락이 길어 바지가 가려지면 테두리다.
  dye: g.dye ?? (g.dress ? { main: g.skirt!.color, sub: g.top === g.skirt!.color ? (g.sleeve ?? g.pants) : g.top } : { main: g.top, sub: g.skirt?.color ?? (g.sleeve !== g.top ? g.sleeve : undefined) ?? ((g.hem ?? 0) >= 44 ? (g.trim ?? g.inner) : undefined) ?? g.pants }),
  draw(b) {
    const { facing, shape, rect } = b, side = facing === "side", { hem = 41, flare = 0.4, trim } = g;
    for (const leg of LEGS) {
      const far = side && leg === "legR";
      shape(leg, g.pants, legTube(leg, side, 38.6, 56, 2.5, 2), { z: far ? Z.legs - 4 : Z.legs, lift: far ? -0.4 : 0, ...cloth });
    }
    if (g.skirt) {
      const { color, hem: to, flare: wide } = g.skirt;
      shape("torso", color, drape(side, 35.4, to, wide), { z: Z.coat - 1, ...cloth });
      if (g.skirt.trim) shape("torso", g.skirt.trim, side ? [[19.7 - wide * 0.8, to - 1.8], [28 + wide * 0.75, to - 1.8], [28 + wide * 0.8, to - 0.4], [24, to + 0.7], [19.6 - wide * 0.8, to - 0.4]] : [[18.4 - wide * 0.93, to - 1.8], [29.6 + wide * 0.93, to - 1.8], [29.8 + wide, to - 0.6], [24, to + 0.8], [18.2 - wide, to - 0.6]], { z: Z.coat - 1, cast: false });
    }
    const body: Point[] = side
      ? [[20, 30], [22, 29], [26.6, 29], [28, 32.6], [27.2, 36], [27.8 + flare * 0.8, hem], [19.8 - flare * 0.8, hem], [20.4, 36]]
      : [...FRONT_TOP, [30.2 + flare, hem], [17.8 - flare, hem], [19.2, 35.8]];
    shape("torso", g.top, body, cloth);
    if (facing === "front" && g.inner) {
      shape("torso", g.inner, [[21.8, 29], [26.2, 29], [25.4, 36.4], [26.4 + flare * 0.3, hem], [21.6 - flare * 0.3, hem], [22.6, 36.4]], { cast: false, lift: -0.05 });
      if (trim) for (const [x, y, h] of [[21, 30, 6], [26, 30, 6]] as const) rect("torso", trim, x, y, 1, h);
    }
    if (facing === "back" && hem > 43) rect("torso", "#2b2030", 24, Math.floor(hem) - 4, 1, 4, Z.coat);
    if (trim && !g.skirt) for (let x = Math.ceil(18.2 - flare); x < Math.floor(29.8 + flare); x++) if (!side || (x > 19 - flare && x < 28 + flare)) if (!(g.inner && facing === "front" && x > 21 && x < 26)) rect("torso", trim, x, Math.round(hem) - 1, 1, 1);
    if (g.belt) {
      shape("torso", g.belt, side ? [[20.2, 35.4], [27.4, 35.4], [27.4, 37.4], [20.2, 37.4]] : [[18.8, 35.2], [29.2, 35.2], [29.2, 37.4], [18.8, 37.4]], { cast: true });
      if (facing === "front") { rect("torso", "#f2c868", 23, 35, 3, 2); rect("torso", "#8a5d2c", 24, 36, 1, 1); }
    }
    const sleeve = g.sleeve ?? g.top, end = g.short ? 34.4 : 41.4;
    for (const [arm, flip] of [["armL", false], ["armR", true]] as const) {
      if (side) {
        const far = flip, z = far ? Z.behind + 1 : Z.arm;
        shape(arm, sleeve, SIDE_ARM.map(([x, y]) => [x, Math.min(y, end)] as const), { z, lift: far ? -0.4 : 0.05, ...cloth });
        if (trim && !far && !g.short) rect(arm, trim, 23, 39, 3, 1, z);
        continue;
      }
      const cut: Point[] = g.short ? [[19.6, 28.6], [16, 30], [12.8, 35.4], [16.8, 37.4], [19.6, 33]] : g.puff ? [[19.6, 28.4], [15.6, 29.2], [12.6, 33], [12.8, 35.4], [10.2, 39.4], [14.2, 42], [17.8, 37.4], [19.6, 32]] : [...ARM];
      shape(arm, sleeve, flip ? mirror(cut) : cut, { z: Z.arm, lift: flip ? -0.12 : 0.05, ...cloth });
      if (trim && !g.short) { const cuff: Point[] = [[11.6, 37.8], [16, 40], [14.4, 42.2], [10.2, 39.8]]; shape(arm, trim, flip ? mirror(cuff) : cuff, { z: Z.arm, cast: false }); }
    }
    if (g.collar && facing !== "back") {
      const right = side ? 28 : 28.4;
      shape("torso", g.collar, side ? [[23, 28.6], [right, 28.6], [27, 32]] : [[20, 28.6], [24, 30.4], [22, 33.2]], { z: Z.neck, cast: true });
      if (!side) shape("torso", g.collar, [[28, 28.6], [24, 30.4], [26, 33.2]], { z: Z.neck, cast: true, lift: -0.15 });
    }
    if (g.collar && facing === "back") shape("torso", g.collar, [[19.6, 28.4], [28.4, 28.4], [27, 31.4], [21, 31.4]], { z: Z.neck });
    g.extra?.(b);
  },
});

const buttons = (b: Brush, x: number, ys: readonly number[], color = "#f2c868") => { if (b.facing === "front") for (const y of ys) b.rect("torso", color, x, y, 1, 1, Z.coat + 1); };
/** 어깨 장식 */
export const epaulettes = (b: Brush, color: string) => {
  if (b.facing === "side") { b.shape("armL", color, [[21.8, 30], [26.4, 30], [26, 31.8], [22.2, 31.8]], { z: Z.arm + 1 }); return; }
  const left: Point[] = [[14.6, 32], [16.2, 29.6], [19.8, 28.6], [20, 30.6], [16, 33.4]];
  b.shape("armL", color, left, { z: Z.arm + 1 });
  b.shape("armR", color, mirror(left), { z: Z.arm + 1 });
};
/** 등 뒤로 늘어지는 망토 */
export const cloak = (b: Brush, color: string, to: number, trim?: string) => {
  const side = b.facing === "side";
  const shape: Point[] = side ? [[21, 29.4], [24.6, 29], [21.4, 29 + (to - 29) * 0.4], [18.6, to], [12.6, to - 1], [17.4, 29 + (to - 29) * 0.3]] : [[18, 29.6], [30, 29.6], [34, 36], [37, to - 0.6], [30, to + 0.6], [24, to - 0.4], [18, to + 0.6], [11, to - 0.6], [14, 36]];
  const z = b.facing === "back" ? Z.cape : side ? Z.arm + 1 : Z.behind;
  b.shape("torso", color, shape, { z, ...cloth, lift: b.facing === "front" ? -0.25 : 0 });
  if (trim) for (const [x, y] of side ? [[13, to - 2], [15, to - 2], [17, to - 1]] : [[12, to - 2], [15, to - 1], [18, to - 1], [23, to - 2], [28, to - 1], [31, to - 1], [34, to - 2]]) b.rect("torso", trim, x!, y!, 2, 1, z + 0.5);
};

/** 폴리랜드 순찰복. 짙은 남색 겉옷에 등불색 단추와 배지. */
export const patrolCoat = outfit("outfit.patrol", {
  top: "#34508a", pants: "#2a3358", trim: "#e9b659", inner: "#f1e6d2", belt: "#2b2a44", collar: "#4a69a6", hem: 42, flare: 0.8,
  extra(b) { if (b.facing === "front") { b.rect("torso", "#b0453f", 23, 31, 2, 4, Z.coat + 1); b.rect("torso", "#d97a62", 23, 31, 1, 2, Z.coat + 1); b.rect("torso", "#f2c868", 27, 32, 2, 2, Z.coat + 1); b.rect("torso", "#fff0b8", 27, 32, 1, 1, Z.coat + 1); } epaulettes(b, "#e9b659"); },
});
export const patrolSkirt = outfit("outfit.patrol-skirt", {
  top: "#34508a", pants: "#3b3a55", trim: "#e9b659", inner: "#f1e6d2", collar: "#f4ead6", belt: "#2b2a44", hem: 38.4, flare: 0, skirt: { color: "#2e4376", hem: 45, flare: 2.6, trim: "#e9b659" },
  extra(b) { if (b.facing === "front") { b.rect("torso", "#b0453f", 22, 31, 4, 1, Z.neck + 1); b.rect("torso", "#d97a62", 23, 32, 2, 2, Z.neck + 1); } epaulettes(b, "#e9b659"); },
});
export const townCoat = outfit("outfit.town", { top: "#a96a45", pants: "#5d4a4a", trim: "#e8cfa0", inner: "#f3e6cc", collar: "#c88b5c", belt: "#5a3a33", hem: 46, flare: 1.8, extra: (b) => buttons(b, 24, [32, 34]) });
export const forestCoat = outfit("outfit.forest", {
  top: "#5f7d4a", sleeve: "#ddcfae", pants: "#6b523f", trim: "#c9a45c", belt: "#4a352d", hem: 43, flare: 1.4,
  extra(b) { cloak(b, "#46603e", 40, "#c9a45c"); const s = b.facing === "side"; b.shape("torso", "#46603e", s ? [[20, 28.8], [28, 28.8], [27.4, 32.4], [21, 32.8]] : [[16.6, 31], [20, 28.6], [28, 28.6], [31.4, 31], [27, 33], [24, 34.4], [21, 33]], { z: Z.neck, grain: "cloth" }); if (b.facing === "front") b.rect("torso", "#f2c868", 23, 31, 2, 2, Z.neck + 1); },
});
export const raincoat = outfit("outfit.raincoat", { top: "#e2b24a", pants: "#4b5672", hem: 47, flare: 2.6, trim: "#fbe6a4", collar: "#f0c866", extra: (b) => buttons(b, 24, [33, 36, 39, 42], "#8a5d2c") });
export const bakerApron = outfit("outfit.baker", {
  top: "#f3e7d2", pants: "#7a5a4a", trim: "#c4694f", short: true, hem: 40, collar: "#c4694f", skirt: { color: "#a86a52", hem: 45, flare: 1.8 },
  extra(b) { if (b.facing === "front") { b.shape("torso", "#fffaf0", [[20.4, 32], [27.6, 32], [29.4, 44], [18.6, 44]], { z: Z.coat + 1, grain: "cloth" }); b.rect("torso", "#d9a45c", 22, 38, 4, 2, Z.coat + 2); } if (b.facing === "back") b.rect("torso", "#fffaf0", 21, 36, 6, 2, Z.coat + 1); },
});
export const knitSweater = outfit("outfit.knit", {
  top: "#9a4a64", pants: "#4f4a63", trim: "#f0dcb8", hem: 42, flare: 0.8,
  extra(b) { for (let i = 0; i < 5; i++) b.rect("torso", "#f0dcb8", (b.facing === "side" ? 21 : 19) + i * 2, 33 + (i % 2), 1, 1, Z.coat + 1); b.shape("torso", "#b8637c", b.facing === "side" ? [[21, 28], [28, 28], [27.4, 31], [21.4, 31]] : [[20, 28], [28, 28], [27.6, 31], [20.4, 31]], { z: Z.neck }); },
});
export const ceremonyCoat = outfit("outfit.ceremony", {
  top: "#ece7ee", pants: "#33406e", trim: "#e9b659", collar: "#33406e", belt: "#8c3b46", hem: 46, flare: 2.2, inner: "#33406e",
  extra(b) { epaulettes(b, "#e9b659"); cloak(b, "#8c3b46", 47, "#e9b659"); if (b.facing === "front") for (let i = 0; i < 6; i++) b.rect("torso", "#e9b659", 19 + i, 31 + Math.min(i, 4 - Math.min(i, 4) + 1), 1, 1, Z.coat + 2); },
});

export const blackCoat = outfit("outfit.black-coat", {
  top: "#4a4958", pants: "#4a3630", inner: "#1d1a20", belt: "#1d1a20", collar: "#55546a", hem: 47, flare: 1.4,
  extra(b) {
    for (const [arm, x] of [["armL", 11], ["armR", 34.5]] as const) if (b.facing !== "side") b.shape(arm, "#b9b6b0", x < 24 ? [[11.6, 37.8], [16, 40], [14.4, 42.2], [10.2, 39.8]] : mirror([[11.6, 37.8], [16, 40], [14.4, 42.2], [10.2, 39.8]]), { z: Z.arm + 1 });
    if (b.facing !== "front") return;
    for (const x of [13, 18]) for (let y = 19; y < 31; y++) b.dot("torso", y % 3 ? "#8a7748" : "#b09a62", x, y, 1, 1, Z.neck);
    b.dot("torso", "#bdbcbf", 15, 19, 2, 1, Z.neck + 1); b.dot("torso", "#e4e2dc", 15, 20, 1, 1, Z.neck + 1); b.dot("torso", "#c4a55e", 15, 22, 1, 1, Z.neck + 1);
    b.dot("torso", "#94303a", 14, 24, 3, 1, Z.coat + 1); b.dot("torso", "#a8a7aa", 15, 24, 1, 1, Z.coat + 1); b.dot("torso", "#5f1f28", 14, 26, 3, 1, Z.coat + 1);
  },
});
export const violetTraveler = outfit("outfit.violet-traveler", {
  top: "#6b4391", pants: "#3a2c30", hem: 37, flare: 0, puff: true, skirt: { color: "#c9ccd6", hem: 47, flare: 3, trim: "#f2f2f4" },
  extra(b) {
    const { facing, shape, dot } = b;
    if (facing !== "side") { const strap: Point[] = [[18, 30], [20.6, 29], [31.4, 38.4], [29.4, 40.4]]; shape("torso", "#8f6428", facing === "front" ? strap : mirror(strap), { z: Z.coat + 2 }); }
    if (facing === "front") { shape("torso", "#d0962f", [[27.4, 36.4], [32, 36.4], [32, 41], [27.4, 41]], { z: Z.coat + 3 }); dot("torso", "#3a62c0", 15, 20, 1, 2, Z.neck + 1); dot("torso", "#eef0f4", 16, 21, 1, 1, Z.neck + 1); }
    for (const [arm, flip] of [["armL", false], ["armR", true]] as const) { const glove: Point[] = [[11.6, 38.8], [15.8, 41], [15.4, 44.6], [10.6, 44.4], [9.2, 41.8]]; if (facing !== "side") shape(arm, "#6a4638", flip ? mirror(glove) : glove, { z: Z.hand + 1 }); }
  },
});
export const greenMantle = outfit("outfit.green-mantle", {
  top: "#2f5f4d", sleeve: "#b9ada2", pants: "#6b5530", inner: "#8f857e", belt: "#5a4438", hem: 46, flare: 2,
  extra(b) {
    const { facing, shape, dot } = b, side = facing === "side";
    shape("torso", "#2f5f4d", side ? [[20, 29], [28, 29], [27.6, 34], [20, 34]] : [[16.4, 31.4], [20, 29], [28, 29], [31.6, 31.4], [29, 34.4], [24, 36], [19, 34.4]], { z: Z.neck - 1, grain: "cloth" });
    shape("torso", "#a82a2c", side ? [[19.8, 27.8], [28.4, 27.8], [28, 31], [20.2, 31]] : [[18, 28], [30, 28], [30, 30.4], [24, 31.8], [18, 30.4]], { z: Z.neck, grain: "cloth" });
    if (facing !== "front") return;
    dot("torso", "#2fa9c0", 18, 19, 1, 1, Z.neck + 1);
    for (const [x, y] of [[13, 22], [14, 22], [15, 21], [16, 21], [17, 22], [18, 22]] as const) dot("torso", "#c9b483", x, y, 1, 1, Z.neck);
  },
});

// ---- 의상 상자 ----
export const bothArms = (b: Brush, color: string, points: Point[], z: number = Z.arm + 1) => { if (b.facing !== "side") { b.shape("armL", color, points, { z }); b.shape("armR", color, mirror(points), { z, lift: -0.12 }); } };
export const GAUNTLET: Point[] = [[11.8, 37.4], [16, 40], [15.4, 44.6], [10.6, 44.4], [9.2, 41.6]];

export const knightPlate = outfit("outfit.knight", {
  top: "#8d8a90", sleeve: "#2c4a68", pants: "#a5a1a6", inner: "#5a4a40", belt: "#6a4c38", collar: "#c7c5c8", hem: 45, flare: 1.4,
  extra(b) {
    const { facing, shape } = b;
    bothArms(b, "#b4b0b3", GAUNTLET, Z.hand + 1);
    if (facing === "side") { shape("armL", "#b4b0b3", ellipse(24, 31.6, 3, 2.6), { z: Z.arm + 1 }); shape("torso", "#2c5a7c", [[19, 38], [28.4, 38], [28.6, 46], [18.6, 46]], { grain: "cloth" }); return; }
    shape("armR", "#c4c0c2", [[28, 29], [32, 28.4], [35.4, 31.6], [34, 35.4], [29, 34]], { z: Z.arm + 2 });
    shape("armL", "#2c5a7c", [[20, 28.8], [16, 29.6], [13.4, 33.4], [18, 35.4]], { z: Z.arm + 2, grain: "cloth" });
    shape("torso", "#2c5a7c", [[18.4, 39], [21.6, 39], [21.4, 47], [16.6, 46]], { grain: "cloth" });
    shape("torso", "#2c5a7c", [[26.4, 39], [29.6, 39], [31.4, 46], [26.6, 47]], { grain: "cloth" });
    const strap: Point[] = [[18.4, 33], [21, 32], [30, 37.6], [28.4, 39.4]];
    shape("torso", "#6a4c38", facing === "front" ? strap : mirror(strap), { z: Z.coat + 1 });
  },
});
export const corsair = outfit("outfit.corsair", {
  top: "#d9d5cf", pants: "#8d2a50", inner: "#c98a56", hem: 38, flare: 0,
  extra(b) {
    const { facing, shape, rect } = b, side = facing === "side";
    for (const leg of LEGS) shape(leg, "#8d2a50", legTube(leg, side, 38, 49, 3.4, 3.6), { z: side && leg === "legR" ? Z.legs - 3 : Z.coat - 1, grain: "cloth" });
    shape("torso", "#c9752e", side ? [[20, 35], [28, 35], [28, 38.6], [20, 38.6]] : [[18.8, 35], [29.2, 35], [29.6, 38.6], [18.4, 38.6]], { z: Z.coat + 1, grain: "cloth" });
    bothArms(b, "#8d8781", GAUNTLET);
    bothArms(b, "#c08a3c", [[12.8, 35], [17.4, 37.4], [16.4, 39.6], [11.4, 37]], Z.arm + 2);
    if (facing !== "front") return;
    shape("torso", "#c9752e", [[27, 38], [30, 38], [30.6, 46], [27.6, 45]], { z: Z.coat + 2, grain: "cloth" });
    rect("torso", "#e0a83c", 21, 30, 1, 3, Z.neck); rect("torso", "#e0a83c", 26, 30, 1, 3, Z.neck); rect("torso", "#e0a83c", 23, 33, 2, 2, Z.neck);
  },
});
export const scoutVest = outfit("outfit.scout", {
  top: "#8a5a36", sleeve: "#d6d2cc", pants: "#54452f", inner: "#a06c42", belt: "#5a3a26", collar: "#d6d2cc", hem: 38.4, flare: 0, skirt: { color: "#93262c", hem: 44, flare: 1.4 },
  extra(b) {
    const { facing, shape } = b;
    bothArms(b, "#54452f", GAUNTLET, Z.hand + 1);
    if (facing === "side") return;
    shape("armR", "#8a5a36", [[28, 28.8], [32, 29.4], [34.6, 33.6], [30, 35]], { z: Z.arm + 2 });
    const sash: Point[] = [[18, 38.4], [29.6, 34], [30, 36], [18.4, 40.6]];
    shape("torso", "#2f7f9c", facing === "front" ? sash : mirror(sash), { z: Z.coat + 2 });
  },
});

export const merchantVest = outfit("outfit.merchant", { top: "#4e7d78", sleeve: "#f1e4cb", pants: "#6d513d", trim: "#e9b659", inner: "#f1e4cb", belt: "#b0453f", hem: 41, flare: 0.8, extra(b) { if (b.facing === "front") { b.rect("torso", "#b0453f", 27, 38, 2, 5, Z.coat + 1); b.rect("torso", "#e9b659", 27, 43, 2, 1, Z.coat + 1); } buttons(b, 20, [32, 34]); buttons(b, 27, [32, 34]); } });
export const scholarRobe = outfit("outfit.scholar", { top: "#6a4b8c", pants: "#3e3552", trim: "#d9b96a", inner: "#efe4d0", collar: "#8a68ad", belt: "#d9b96a", hem: 49, flare: 2.6, extra(b) { if (b.facing !== "back") for (const y of [40, 43, 46]) b.rect("torso", "#d9b96a", b.facing === "front" ? 19 : 26, y, 1, 1, Z.coat + 1); } });
export const festivalDress = outfit("outfit.festival", { top: "#2f8c8c", sleeve: "#f6ead6", pants: "#e9c7a4", trim: "#e08a86", collar: "#f6ead6", belt: "#d6606a", hem: 38, flare: 0, puff: true, dress: true, skirt: { color: "#d6606a", hem: 45, flare: 3, trim: "#f2cf72" }, extra(b) { if (b.facing !== "back") for (const x of b.facing === "front" ? [18, 22, 26, 30] : [20, 24, 27]) b.rect("torso", "#f2cf72", x, 41, 1, 1, Z.coat); } });
export const detectiveCoat = outfit("outfit.detective", { top: "#8d6a48", pants: "#3f3a45", trim: "#5f4433", inner: "#e9dcc2", collar: "#a98058", belt: "#5a3a33", hem: 48, flare: 2.6, extra(b) { cloak(b, "#9b7650", 36.4); if (b.facing === "front") { b.rect("torso", "#4a6f62", 23, 30, 2, 5, Z.coat + 1); b.rect("torso", "#f2c868", 20, 39, 1, 3, Z.coat + 1); } } });
export const teaDress = outfit("outfit.tea-dress", {
  top: "#d98a3d", sleeve: "#f6dfae", pants: "#fbf0dc", trim: "#a8513a", collar: "#fff4dc", belt: "#8a4632", hem: 38, flare: 0, puff: true, dress: true, skirt: { color: "#e6a94e", hem: 49, flare: 4.2, trim: "#fff0cf" },
  extra(b) { const s = b.facing === "side"; b.shape("torso", "#fff0cf", drape(s, 41.4, 43.6, 2.6).map(([x, y]) => [x, y] as const), { z: Z.coat, lift: 0.1 }); if (b.facing === "front") { b.shape("torso", "#b0453f", [[24, 31], [21, 29.6], [21.4, 32.8]], { z: Z.neck + 1 }); b.shape("torso", "#b0453f", [[24, 31], [27, 29.6], [26.6, 32.8]], { z: Z.neck + 1 }); } },
});
export const roseCoat = outfit("outfit.rose-coat", { top: "#8f2f3e", pants: "#2c2434", trim: "#e9b659", inner: "#2c2434", collar: "#b8485a", belt: "#2c2434", hem: 48, flare: 2.8, puff: true, extra(b) { epaulettes(b, "#c9973f"); if (b.facing === "front") { for (const x of [21, 26]) for (const y of [38, 40, 42]) b.rect("torso", "#e9b659", x, y, 1, 1, Z.coat + 1); b.rect("torso", "#e88fa0", 27, 32, 2, 2, Z.coat + 1); b.rect("torso", "#7d9f63", 26, 33, 1, 1, Z.coat + 1); } } });
export const nightWatch = outfit("outfit.night-watch", { top: "#3b3a58", pants: "#2a2840", trim: "#d9a75a", inner: "#5c5a82", belt: "#7a5230", hem: 44, flare: 1.4, extra(b) { cloak(b, "#2e2c4e", 51, "#d9a75a"); epaulettes(b, "#7d7aa8"); b.shape("torso", "#46446e", b.facing === "side" ? [[20, 28.2], [28, 28.2], [27.4, 32], [20.6, 32.4]] : [[17.6, 30.4], [20, 28], [28, 28], [30.4, 30.4], [26.6, 32.4], [24, 33.4], [21.4, 32.4]], { z: Z.neck }); if (b.facing === "front") { b.rect("torso", "#ffd98b", 23, 31, 2, 2, Z.neck + 1); } } });
export const snowRobe = outfit("outfit.snow-robe", { top: "#eef2f6", sleeve: "#dfe9f3", pants: "#7f9cc0", trim: "#7fa6cf", inner: "#a9c6e2", collar: "#a9c6e2", belt: "#5f86b5", hem: 50, flare: 3.4, puff: true, extra(b) { cloak(b, "#b9d2ea", 48, "#ffffff"); if (b.facing === "front") { for (const [x, y] of [[19, 41], [28, 43], [18, 46], [29, 47]] as const) { b.rect("torso", "#7fa6cf", x, y, 1, 1, Z.coat + 1); } b.rect("torso", "#5f86b5", 23, 31, 2, 2, Z.neck + 1); b.rect("torso", "#ffffff", 23, 31, 1, 1, Z.neck + 1); } } });
