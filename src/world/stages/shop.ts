import * as THREE from "three";
import { createRandom } from "@/games/sdk/rng";
import { lookFromItems, type DressSlot } from "@/modules/avatar/catalog";
import { paint, pixelTexture, PPU, speckled } from "../pixels";
import { blockedIn, CABINET, CORNERS, COUNTER, type Corner, DUMMY_Y, dummyAt, KEEPER, ROOMS, SHOP_HALF as HALF, TABLE } from "../rooms";
import type { Place, Stage, StageKit, Standing } from "../stage";
import { GOODS_PPU, goodsPicture, shelve } from "./goods";
import { arch, GOLD, trim } from "./trim";

export interface ShopCast {
  /** 코너마다 지금 파는 아이템 */
  goods: Readonly<Partial<Record<DressSlot, readonly string[]>>>;
  /** 계산대에 올려 두는 한정 아이템 */
  counter: readonly string[];
  /** 벽 코너의 마네킹이 입은 모습 */
  dummies: Readonly<Partial<Record<DressSlot, readonly string[]>>>;
}

const WALL_Z = -7.3, WALL_H = 9.6, FRONT = 6.6;
type Ctx = CanvasRenderingContext2D;

/** 코너의 간판 문양과 차양 색 */
export const SIGNS: Readonly<Record<Corner["slot"], { motif: string; cloth: readonly [string, string] }>> = {
  outfit: { cloth: ["#b5524a", "#f0e0c2"], motif: "..##.##.. .#######. ######### ##.###.## ...###... ...###... ...###... ...###... ........." },
  hair: { cloth: ["#8a5a78", "#f0e0c2"], motif: ".#######. #.#.#.#.# #.#.#.#.# #.#.#.#.# #.#.#.#.# ######### ######### ......... ........." },
  face: { cloth: ["#c98a3e", "#f0e0c2"], motif: "..#####.. .#######. ##.###.## ##.###.## ######### ##.###.## ###...### .#######. ..#####.." },
  back: { cloth: ["#4f6a9a", "#f0e0c2"], motif: "##.....## ###...### ####.#### ####.#### .###.###. ..##.##.. .##...##. ......... ........." },
  effect: { cloth: ["#5a8a7e", "#f0e0c2"], motif: "....#.... ....#.... ...###... ..#####.. ######### ..#####.. ...###... ....#.... ....#...." },
  background: { cloth: ["#6f8a4e", "#f0e0c2"], motif: "######### #.......# #.##....# #.##..#.# #....##.# #.#.###.# #.####### ######### ........." },
  hat: { cloth: ["#c98a3e", "#f0e0c2"], motif: "......... ..#####.. .#######. .#######. .#######. ......... ######### ######### ........." },
  shoes: { cloth: ["#6f8a4e", "#f0e0c2"], motif: "......... .###..... .###..... .####.... .#######. .######## ......... .######## ........." },
  glasses: { cloth: ["#4f6a9a", "#f0e0c2"], motif: "......... ......... ######### #..#.#..# #..#.#..# .##...##. ......... ......... ........." },
  accessory: { cloth: ["#b5524a", "#f0e0c2"], motif: "......... ##.....## ###...### ####.#### .###.###. ####.#### ###...### ##.....## ........." },
  hand: { cloth: ["#8a5a78", "#f0e0c2"], motif: "...###... ..#...#.. ..#...#.. .#######. .#.###.#. .#.###.#. .#.###.#. .#######. ..#####.." },
  pet: { cloth: ["#5a8a7e", "#f0e0c2"], motif: "...#.#... ..##.##.. #.##.##.# ##.....## ...###... ..#####.. .#######. .#######. ..##.##.." },
};

/** 어긋나게 깐 밝은 나무 바닥 */
const parquet = (w: number, h: number) => paint(w, h, (ctx) => {
  const r = createRandom("shop-floor"), tones = ["#b98a5c", "#ad7d52", "#c49767", "#a2734c"];
  for (let y = 0; y < h; y += 24) for (let x = 0; x < w; x += 24) {
    const upright = (x + y) / 24 % 2 === 1;
    for (let i = 0; i < 4; i++) {
      const [px, py, pw, ph] = upright ? [x + i * 6, y, 6, 24] : [x, y + i * 6, 24, 6];
      ctx.fillStyle = tones[r.int(4)]!; ctx.fillRect(px, py, pw, ph);
      ctx.fillStyle = "rgba(255,232,186,.2)"; ctx.fillRect(px, py, upright ? 1 : 24, upright ? 24 : 1);
      ctx.fillStyle = "rgba(66,34,30,.34)"; ctx.fillRect(upright ? px + 5 : px, upright ? py : py + 5, upright ? 1 : 24, upright ? 24 : 1);
      ctx.fillStyle = "rgba(90,50,36,.2)"; ctx.fillRect(px + 1 + r.int(4), py + 1 + r.int(4), upright ? 1 : 9, upright ? 9 : 1);
    }
  }
});

/** 뒷벽: 잔꽃 벽지와 초록 널벽. 가운데는 저녁 거리가 보이는 큰 진열창이다. */
function backWall(windowed: boolean) {
  const w = HALF * 2 * PPU, h = Math.round(WALL_H * PPU), r = createRandom("shop-wall");
  const glow = paint(w, h, (ctx) => { ctx.fillStyle = "#000"; ctx.fillRect(0, 0, w, h); }), g = glow.getContext("2d")!;
  const wall = paint(w, h, (ctx) => {
    ctx.fillStyle = "#d8c39c"; ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 16) { ctx.fillStyle = "#cfb88f"; ctx.fillRect(x, 0, 8, h); }
    for (let y = 40, row = 0; y < h - 60; y += 14, row++) for (let x = (row % 2) * 8 + 3; x < w; x += 16) { ctx.fillStyle = "#c08a6a"; for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) ctx.fillRect(x + dx, y + dy, 1, 1); ctx.fillStyle = "#a89a68"; ctx.fillRect(x - 2, y, 1, 1); ctx.fillRect(x + 2, y, 1, 1); ctx.fillStyle = "#ecd9a8"; ctx.fillRect(x, y, 1, 1); }
    // 천장 몰딩
    ctx.fillStyle = "#4a5a48"; ctx.fillRect(0, 0, w, 24); ctx.fillStyle = "#5f7258"; ctx.fillRect(0, 4, w, 3); trim(ctx, 0, 22, w, 4);
    for (let x = 0; x < w; x += 12) { ctx.fillStyle = "#72866a"; ctx.fillRect(x, 11, 8, 7); ctx.fillStyle = "#3a4839"; ctx.fillRect(x, 17, 8, 1); }
    // 널벽
    const base = h - 56;
    ctx.fillStyle = "#5f7258"; ctx.fillRect(0, base, w, 56); trim(ctx, 0, base - 2, w, 4);
    for (let x = 0; x < w; x += 20) { ctx.fillStyle = "#465643"; ctx.fillRect(x + 3, base + 8, 15, 38); ctx.fillStyle = "#6b8063"; ctx.fillRect(x + 4, base + 9, 14, 37); ctx.fillStyle = "#7e9474"; ctx.fillRect(x + 4, base + 9, 14, 1); }
    ctx.fillStyle = "#38432f"; ctx.fillRect(0, h - 6, w, 6);
    if (windowed) {
      const cx = w / 2, W = 116, H = 124, top = h - 190;
      arch(ctx, cx, top, W, H, "#3a4839"); arch(ctx, cx, top, W, H, GOLD[2], 2); arch(ctx, cx, top, W, H, "#4a3430", 4);
      for (const [c, sky] of [[ctx, ["#7f8fc0", "#b59cc0", "#efb79a", "#ffd9a0"]], [g, ["#3a4470", "#64507a", "#a86a50", "#c88a4c"]]] as const) {
        arch(c, cx, top, W, H, sky[0]!, 6);
        sky.forEach((color, i) => { if (!i) return; c.fillStyle = color; c.fillRect(cx - 52, top + 40 + (i - 1) * 24, 104, H - 40 - (i - 1) * 24); });
        // 먼 언덕과 마을 지붕
        const hill = (color: string, at: number, wave: number, k: number) => { c.fillStyle = color; for (let x = -52; x < 52; x++) { const y = Math.round(top + at + Math.sin((x + k) / 13) * wave); c.fillRect(cx + x, y, 1, top + H - y); } };
        hill(c === g ? "#4a3a5a" : "#8f80a8", 84, 5, 0); hill(c === g ? "#2c3040" : "#66788a", 95, 3, 30);
      }
      for (let i = 0; i < 9; i++) {
        const x = cx - 50 + i * 12, y = top + 92 + r.int(9), roof = ["#a85a4a", "#8a5a6c", "#b87848"][r.int(3)]!;
        ctx.fillStyle = "#e0c8a4"; ctx.fillRect(x, y + 6, 10, 24); ctx.fillStyle = "#b89878"; ctx.fillRect(x + 8, y + 6, 2, 24);
        ctx.fillStyle = roof; for (let k = 0; k < 6; k++) ctx.fillRect(x - 1 + Math.max(0, 5 - k), y + k, 12 - Math.max(0, 5 - k) * 2, 1);
        for (const c of [ctx, g]) { c.fillStyle = "#ffd67a"; c.fillRect(x + 2, y + 10, 2, 3); c.fillRect(x + 6, y + 10, 2, 3); }
      }
      for (const [c, color] of [[ctx, "#4a3430"], [g, "#000"]] as const) { c.fillStyle = color; for (const x of [-27, -1, 25]) c.fillRect(cx + x, top + 5, 3, H - 6); for (const y of [40, 78]) c.fillRect(cx - 52, top + y, 104, 3); }
      trim(ctx, cx - 64, top + H - 2, 128, 6);
      // 좌우로 걷어 둔 커튼
      for (const s of [-1, 1]) for (let y = 0; y < H + 6; y++) { const fold = Math.round(22 - Math.sin((y / H) * Math.PI) * 9); for (let x = 0; x < fold; x++) { ctx.fillStyle = ["#a84a48", "#b85a52", "#8a3a40", "#a84a48"][Math.floor(x / 3) % 4]!; ctx.fillRect(cx + s * (66 - x) - (s > 0 ? 0 : 1), top - 6 + y, 1, 1); g.fillStyle = "#000"; g.fillRect(cx + s * (66 - x) - (s > 0 ? 0 : 1), top - 6 + y, 1, 1); } }
      trim(ctx, cx - 72, top - 9, 144, 5);
    }
    for (let i = 0; i < 4; i++) { ctx.fillStyle = "rgba(50,24,34,.09)"; ctx.fillRect(0, h - 48 + i * 12, w, 48 - i * 12); }
  });
  return { wall, glow };
}

const awning = ([a, b]: readonly [string, string], units: number) => paint(Math.round(units * PPU), 22, (ctx, w) => {
  for (let x = 0; x < w; x += 8) { const color = (x / 8) % 2 ? b : a; ctx.fillStyle = color; ctx.fillRect(x, 0, 8, 18); ctx.fillRect(x + 1, 18, 6, 2); ctx.fillRect(x + 2, 20, 4, 1); ctx.fillStyle = "rgba(60,20,30,.26)"; ctx.fillRect(x, 13, 8, 1); ctx.fillStyle = "rgba(255,246,214,.3)"; ctx.fillRect(x, 0, 8, 2); }
});
const signBoard = (motif: string) => paint(26, 26, (ctx) => {
  ctx.fillStyle = "#3a2430"; ctx.fillRect(2, 0, 22, 26); ctx.fillRect(0, 2, 26, 22);
  ctx.fillStyle = GOLD[1]; ctx.fillRect(2, 1, 22, 24); ctx.fillRect(1, 2, 24, 22); ctx.fillStyle = "#5c3a3c"; ctx.fillRect(3, 3, 20, 20); ctx.fillStyle = "#6e484a"; ctx.fillRect(3, 3, 20, 2);
  motif.split(" ").forEach((row, y) => [...row].forEach((c, x) => { if (c !== "#") return; ctx.fillStyle = "#3a2430"; ctx.fillRect(4 + x * 2, 5 + y * 2, 2, 2); ctx.fillStyle = "#ffe9b4"; ctx.fillRect(4 + x * 2, 4 + y * 2, 2, 2); }));
});

/** 리본을 묶은 상자 */
const parcel = (seed: string, ribbon: string) => {
  const r = createRandom(seed), w = 12 + r.int(5), h = 9 + r.int(5), [light, main, low] = ([["#f0e0c2", "#dcc79f", "#a88a66"], ["#c9b0a0", "#ac8a7e", "#7a5a56"], ["#b8c0a0", "#949e7c", "#66705a"]] as const)[r.int(3)]!;
  return paint(w, h + 2, (ctx) => {
    ctx.fillStyle = "#2b2038"; ctx.fillRect(0, 1, w, h + 1); ctx.fillStyle = main; ctx.fillRect(1, 2, w - 2, h - 1); ctx.fillStyle = light; ctx.fillRect(1, 2, w - 2, 3); ctx.fillStyle = low; ctx.fillRect(1, 5, w - 2, 1); ctx.fillRect(w - 3, 6, 2, h - 5);
    const c = Math.floor(w / 2); ctx.fillStyle = ribbon; ctx.fillRect(c - 1, 1, 2, h); ctx.fillRect(c - 4, 0, 3, 2); ctx.fillRect(c + 1, 0, 3, 2);
  });
};
interface Laid { canvas: HTMLCanvasElement; x: number; y: number }
/** 물건들을 한 장의 투명한 그림에 놓는다. */
const spread = (row: readonly HTMLCanvasElement[], width: number, height: number, hang: boolean): HTMLCanvasElement => {
  const total = row.reduce((sum, c) => sum + c.width, 0), gap = (width - total) / (row.length + 1);
  let x = gap;
  const laid: Laid[] = row.map((canvas) => { const at = { canvas, x: Math.round(x), y: hang ? 3 : height - canvas.height }; x += canvas.width + gap; return at; });
  return paint(width, height, (ctx: Ctx) => {
    if (hang) { ctx.fillStyle = GOLD[3]; ctx.fillRect(0, 1, width, 2); ctx.fillStyle = GOLD[1]; ctx.fillRect(0, 0, width, 1); }
    for (const { canvas, x, y } of laid) { if (hang) { ctx.fillStyle = GOLD[2]; ctx.fillRect(x + Math.floor(canvas.width / 2), 0, 1, 6); } ctx.drawImage(canvas, x, y); }
  });
};

export const shopPlace = (cast: ShopCast): Place => ({
  background: "#2a1c28", fog: ["#4a3038", 36, 74], sky: ["#cdb8c8", "#8a5c48", 1.65], sun: ["#ffd29a", 2.1], lamp: ["#ffb469", 8, 9],
  start: ROOMS.shop.start, facingIn: true,
  room: { x0: -HALF - 0.4, x1: HALF + 0.4, z0: -4.4, z1: 0.9 },
  blocked: (x, z) => blockedIn(ROOMS.shop, x, z),
  build: (kit) => buildShop(kit, cast),
});

const KEEPER_LOOK = ["hair.half-up", "#4a3440", "face.calm", "outfit.tea-dress", "shoes.boots", "eyes:#5f8a5a"];

function buildShop({ add, box, matte, random }: StageKit, cast: ShopCast): Stage {
  const gold = new THREE.MeshStandardMaterial({ color: "#e2ad50", roughness: 0.35, metalness: 0.55, emissive: "#7a4a18", emissiveIntensity: 0.4 });
  const wood = matte(pixelTexture(speckled(["#7a5040", "#6a4337", "#8a5d49"], 48, 6))), dark = matte(pixelTexture(speckled(["#4e3238", "#422931", "#5a3b3f"], 48, 6)));
  const sage = matte(pixelTexture(speckled(["#5f7258", "#556850", "#6b8063"], 48, 5))), cream = matte(pixelTexture(speckled(["#e6d3ae", "#dcc79f", "#eedcba"], 48, 3)));
  const still = <T extends THREE.Mesh>(mesh: T) => { mesh.castShadow = false; return mesh; };
  const plane = (w: number, h: number) => new THREE.PlaneGeometry(w, h);
  const cutout = { alphaTest: 0.5, side: THREE.DoubleSide } as const;
  const lit = (canvas: HTMLCanvasElement, strength: number) => { const map = pixelTexture(canvas); return matte(map, { ...cutout, emissive: "#ffffff", emissiveMap: map, emissiveIntensity: strength }); };

  // ---- 바닥과 벽 ----
  const depth = FRONT - WALL_Z, middle = (FRONT + WALL_Z) / 2;
  still(add(plane(HALF * 2, depth), matte(pixelTexture(parquet(HALF * 2 * PPU, Math.round(depth * PPU))), { roughness: 0.6 }), 0, 0, middle)).rotation.x = -Math.PI / 2;
  still(add(box(HALF * 2 + 0.8, 0.5, 0.5), dark, 0, -0.26, FRONT + 0.25));
  const rug = (material: THREE.Material, x: number, z: number, w: number, d: number) => { still(add(box(w, 0.05, d), cream, x, 0.01, z)); still(add(box(w - 0.24, 0.06, d - 0.24), material, x, 0.015, z)); };
  const wine = matte(pixelTexture(speckled(["#8a4046", "#7c383f", "#96494c"], 48, 3)));
  rug(wine, 0, 1.6, 3, 8.6);
  for (const s of [-1, 1]) rug(sage, s * 12.4, -3.3, 15.6, 1.8);
  const { wall, glow } = backWall(true);
  still(add(plane(HALF * 2, WALL_H), matte(pixelTexture(wall), { emissiveMap: pixelTexture(glow), emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.75 }), 0, WALL_H / 2, WALL_Z));
  const flank = matte(pixelTexture(backWall(false).wall, [depth / (HALF * 2), 1]));
  for (const s of [-1, 1]) { still(add(plane(depth, WALL_H), flank, s * HALF, WALL_H / 2, middle)).rotation.y = (-s * Math.PI) / 2; still(add(box(0.6, WALL_H + 0.3, 0.6), sage, s * (HALF + 0.3), WALL_H / 2, FRONT)); }

  const lamps: [number, number, number][] = [];
  const shade = new THREE.MeshStandardMaterial({ color: "#5a4a3c", emissive: "#ffcf8a", emissiveIntensity: 0.95 });
  const pendant = (x: number, y: number, z: number) => {
    still(add(box(0.04, 8.4 - y, 0.04), dark, x, (8.4 + y) / 2, z)); still(add(new THREE.CylinderGeometry(0.12, 0.46, 0.34, 12), sage, x, y, z)); still(add(new THREE.CylinderGeometry(0.4, 0.4, 0.05, 12), shade, x, y - 0.18, z));
    lamps.push([x, y - 0.5, z + 0.5]);
  };

  // ---- 코너 ----
  const pictures = (ids: readonly string[] = []) => ids.flatMap((id) => goodsPicture(id) ?? []);
  const D = GOODS_PPU, px = (n: number) => Math.round(n * D);
  const place = (canvas: HTMLCanvasElement, x: number, y: number, z: number, strength = 0.2) => still(add(plane(canvas.width / D, canvas.height / D), lit(canvas, strength), x, y + canvas.height / D / 2, z));
  for (const corner of CORNERS) {
    const { slot, kind, x, z } = corner, { motif, cloth } = SIGNS[slot], goods = pictures(cast.goods[slot]);
    if (kind === "wall") {
      const { w, h, d } = CABINET, y = 0.42, inside = w - 0.3, back = z - d / 2 + 0.1, hang = slot === "outfit";
      add(box(w, y, d), sage, x, y / 2, z); still(add(box(w + 0.1, 0.08, d + 0.1), gold, x, y, z));
      still(add(plane(inside, h), dark, x, y + h / 2, back));
      for (const s of [-1, 1]) add(box(0.16, h, d), sage, x + s * (w / 2 - 0.08), y + h / 2, z);
      add(box(w, 0.16, d), sage, x, y + h + 0.08, z);
      const rows = shelve(goods, px(inside - 0.1), px(h - 0.05)), tall = (row: readonly HTMLCanvasElement[]) => Math.max(...row.map((c) => c.height)) + 5;
      // 한 줄로 끝나고 위가 비면 모자 상자를 쌓아 채운다.
      const spare = px(h) - rows.reduce((sum, r) => sum + tall(r), 0);
      if (rows.length < 2 && spare > 22) rows.unshift([0, 1, 2, 3].map((i) => parcel(`${slot}-${i}`, cloth[0])));
      const extra = (px(h) - rows.reduce((sum, r) => sum + tall(r), 0)) / Math.max(1, rows.length);
      let bottom = y + h;
      rows.forEach((row, i) => {
        const each = (tall(row) + extra) / D;
        bottom -= each;
        if (i < rows.length - 1) still(add(box(inside, 0.08, d - 0.14), wood, x, bottom, z - 0.04));
        place(spread(row, px(inside - 0.06), px(each - 0.16), hang), x, bottom + 0.05, z + 0.06, slot === "effect" ? 0.55 : 0.24);
      });
      const roof = still(add(plane(w + 0.5, 0.95), matte(pixelTexture(awning(cloth, w + 0.5)), cutout), x, y + h + 0.36, z + d / 2 + 0.24)); roof.rotation.x = -0.5;
      still(add(box(w + 0.5, 0.08, 0.08), gold, x, y + h + 0.78, z + d / 2));
      place(signBoard(motif), x, y + h + 0.82, z + 0.4, 0.05);
      pendant(x - Math.sign(x) * 2.75, 5.5, z + 2.2);
      const [dx, dz] = dummyAt(corner);
      if (cast.dummies[slot]) { add(new THREE.CylinderGeometry(0.66, 0.74, DUMMY_Y - 0.06, 14), wood, dx, (DUMMY_Y - 0.06) / 2, dz); still(add(new THREE.CylinderGeometry(0.7, 0.7, 0.08, 14), gold, dx, DUMMY_Y - 0.05, dz)); still(add(new THREE.CylinderGeometry(0.6, 0.6, 0.04, 14), wine, dx, DUMMY_Y - 0.01, dz)); }
    } else {
      const { w, h, d } = TABLE, rise = 0.5;
      add(box(w, 0.14, d), wood, x, h - 0.07, z); still(add(box(w + 0.06, 0.05, d + 0.06), gold, x, h - 0.12, z));
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(box(0.16, h - 0.14, 0.16), dark, x + sx * (w / 2 - 0.16), (h - 0.14) / 2, z + sz * (d / 2 - 0.16));
      const skirt = still(add(plane(w - 0.1, 0.46), matte(pixelTexture(awning(cloth, w - 0.1)), cutout), x, h - 0.34, z + d / 2 + 0.05)); skirt.receiveShadow = true;
      add(box(w - 0.3, rise, d * 0.42), cream, x, h + rise / 2, z - d * 0.26); still(add(box(w - 0.26, 0.05, d * 0.45), gold, x, h + rise, z - d * 0.26));
      const rows = [0, 1].map((side) => goods.filter((_, i) => i % 2 === side)).map((half) => shelve(half, px(w - 0.4), 60, 1)[0] ?? []);
      rows.forEach((row, i) => { if (row.length) place(spread(row, px(w - 0.3), Math.max(...row.map((c) => c.height)), false), x, h + (i ? rise : 0) + 0.01, z + (i ? -d * 0.2 : d * 0.24)); });
      lamps.push([x, 5, z + 0.6]);
    }
  }

  // ---- 계산대 ----
  const { x: cx, z: cz, w: cw, d: cd } = COUNTER, top = 1.02;
  add(box(cw, top, cd), sage, cx, top / 2, cz); add(box(cw + 0.3, 0.12, cd + 0.24), wood, cx, top + 0.06, cz); still(add(box(cw + 0.34, 0.05, cd + 0.28), gold, cx, top, cz)); still(add(box(cw + 0.1, 0.14, cd + 0.1), dark, cx, 0.07, cz));
  for (let i = 0; i < 5; i++) { still(add(box(0.7, 0.6, 0.04), cream, cx + (i - 2) * 0.88, 0.55, cz + cd / 2 + 0.01)); still(add(box(0.56, 0.46, 0.05), sage, cx + (i - 2) * 0.88, 0.55, cz + cd / 2 + 0.02)); }
  // 금전 등록기
  add(box(0.72, 0.36, 0.5), gold, cx + 1.75, top + 0.3, cz); add(box(0.62, 0.34, 0.24), dark, cx + 1.75, top + 0.64, cz - 0.1); still(add(box(0.5, 0.2, 0.02), shade, cx + 1.75, top + 0.66, cz + 0.03));
  for (let i = 0; i < 6; i++) still(add(box(0.08, 0.05, 0.08), cream, cx + 1.53 + (i % 3) * 0.2, top + 0.5, cz + 0.12 + Math.floor(i / 3) * 0.12));
  const offers = shelve(pictures(cast.counter), px(2.2), 60, 1)[0] ?? [];
  if (offers.length) { add(box(2.4, 0.14, 0.6), wine, cx - 1, top + 0.18, cz + 0.05); place(spread(offers, px(2.3), Math.max(...offers.map((c) => c.height)), false), cx - 1, top + 0.26, cz + 0.12, 0.28); }
  pendant(-2.9, 5.4, cz); pendant(2.9, 5.4, cz);

  // ---- 문간의 화분 ----
  const leaf = (seed: string) => paint(36, 40, (ctx) => {
    const r = createRandom(seed);
    for (let i = 0; i < 34; i++) { const a = -Math.PI * r.next(), n = 6 + r.next() * 12, x = 18 + Math.cos(a) * n, y = 24 + Math.sin(a) * n * 1.15; ctx.fillStyle = ["#3f5a3a", "#567a48", "#76995a", "#96b56a"][Math.min(3, Math.floor(i / 9))]!; ctx.fillRect(Math.round(x) - 2, Math.round(y), 5, 2); ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 4); }
    for (let i = 0; i < 5; i++) { const x = 8 + r.int(20), y = 8 + r.int(14); ctx.fillStyle = "#e08a7a"; ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3); ctx.fillStyle = "#ffe0a0"; ctx.fillRect(x, y, 1, 1); }
    ctx.fillStyle = "#8a4a3c"; ctx.fillRect(9, 28, 18, 12); ctx.fillStyle = "#b06a50"; ctx.fillRect(9, 28, 5, 12); ctx.fillStyle = "#c98560"; ctx.fillRect(7, 26, 22, 4); ctx.fillStyle = "#6e3834"; ctx.fillRect(22, 30, 5, 10);
  });
  const plant = (x: number, z: number, seed: string) => place(leaf(seed), x, 0, z, 0.06).castShadow = true;
  for (const [x, z] of [[-4.1, 4.9], [4.1, 4.9], [-3.4, -6.5], [3.4, -6.5], [-20, -6.3], [20, -6.3], [14.85, -6]] as const) plant(x, z, `leaf-${random.int(4)}`);
  still(add(box(2.6, 0.08, 0.9), dark, 0, 0.03, 5.9));

  const folk: Standing[] = [
    { id: "counter", look: lookFromItems(KEEPER_LOOK), path: [[KEEPER[0], KEEPER[1]]], y: 0.7 },
    ...CORNERS.flatMap((c): Standing[] => { const look = c.kind === "wall" && cast.dummies[c.slot]; return look ? [{ id: `dummy-${c.slot}`, look: lookFromItems(look), path: [[...dummyAt(c)]], y: DUMMY_Y + 0.02 }] : []; }),
  ];
  return { folk, lamps, tick() {} };
}
