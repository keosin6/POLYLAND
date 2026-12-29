import * as THREE from "three";
import { createRandom } from "@/games/sdk/rng";
import { lookFromItems } from "@/modules/avatar/catalog";
import { chestRects, woodOf } from "@/modules/avatar/chest";
import { moves } from "../merge";
import { paint, pixelTexture, PPU, speckled } from "../pixels";
import { blockedIn, GACHA_HALF as HALF, GRAND, MACHINE_SIZE, MACHINES, MODEL_Y, MODELS, ROOMS } from "../rooms";
import type { Place, Stage, StageKit, Standing } from "../stage";
import { arch, GOLD, trim } from "./trim";

/** 마네킹이 입고 있는 아이템. MODELS와 순서가 같다. */
export interface GachaCast { models: readonly (readonly string[])[] }

const WALL_Z = -7.3, WALL_H = 9.6, FRONT = 6.6;

/** 기계마다 새긴 문양. 무엇이 나오는 상자인지 멀리서도 알아본다. */
export const MOTIFS: Readonly<Record<string, string>> = {
  hair: ".#######. #.#.#.#.# #.#.#.#.# #.#.#.#.# #.#.#.#.# ######### ######### ......... .........",
  "hair-short": "..#####.. .#######. ######### ######### ##.....## #.......# ......... ......... .........",
  "hair-bob": "..#####.. .#######. ######### ##.....## ##.....## ##.....## ##.....## .#.....#. .........",
  "hair-long": "...###... .#######. ##.....## ##.....## ##.....## ##.....## ##.....## ###...### ###...###",
  "hair-curl": "..##.##.. .#######. ###.#.### .#.....#. ###...### ###...### .#.....#. ###...### .#.....#.",
  "hair-tied": "......##. .....#### ..#####.# .######.# .######.# .######.# ..####..# ........# .......#.",
  "hair-twin": ".#######. ######### #.#####.# #.#####.# #..###..# #.......# ##.....## ##.....## .#.....#.",
  "hair-braid": "..##.##.. ...###... ..##.##.. ..##.##.. ...###... ..##.##.. ..##.##.. ...###... ..#####..",
  "hair-bun": ".##...##. ####.#### ####.#### .#######. .#######. .##...##. .##...##. .#.....#. .........",
  "hair-odd": "##.....## ###...### ######### .#######. .#######. .##...##. .##...##. .#.....#. .........",
  starlit: "....#.... ....#.... ..#.#.#.. ...###... ######### ...###... ..#.#.#.. ....#.... ....#....",
  salon: "##.....## ##.....## .##...##. ..##.##.. ...###... ..##.##.. ###...### #.#...#.# ###...###",
  outfit: "..##.##.. .#######. ######### ##.###.## ...###... ...###... ...###... ...###... .........",
  gala: "...###... ..#.#.#.. .#..#..#. ######### .#..#..#. ..#.#.#.. ...###... ....#.... .........",
  treasure: ".......## ......### .....###. ....###.. #..###... .####.... ..##..... .####.... ##..#....",
  effect: "....#.... ....#.... ...###... ..#####.. ######### ..#####.. ...###... ....#.... ....#....",
  police: "#...#...# ######### ######### ####.#### ###...### .###.###. .#######. ..#####.. ....#....",
  legend: "....#.... #...#...# ##.###.## ######### ######### ######### ......... ######### .........",
  mood: "..#####.. .#######. ##.###.## ##.###.## ######### ##.###.## ###...### .#######. ..#####..",
  mascot: "##.....## ######### .#######. .#.###.#. .#######. .###.###. .##...##. ..#####.. .........",
  hangout: "....#.... ....##... ....#.##. ....#..#. ....#.... .####.... #####.... #####.... .###.....",
  season: "...##.... ...###... .######## ######### ..##.##.. ..#####.. .###.###. .##...##. .........",
  critter: "...#.#... ..##.##.. #.##.##.# ##.....## ...###... ..#####.. .#######. .#######. ..##.##..",
  myth: ".....###. ....###.. ...###... ..######. ....###.. ...###... ..###.... ..##..... ..#......",
  folklore: "..#####.. .###..... ###...... ###...... ###...... ###...... .###..... ..#####.. .........",
  night: "......... #...#...# ##.###.## ######### ######### ###.#.### ##.....## #.......# .........",
  machine: "...###... .#.###.#. .#######. ####.#### ###...### ####.#### .#######. .#.###.#. ...###...",
  fable: "......... #######.. ######### #######.# #######.# ######### .#####... ......... ########.",
  nature: "......### ...#####. ..#####.. .####.##. .###.###. .##.####. .#.####.. .####.... #........",
  adventure: "...###... ...#.#... ...###... ..#####.. ....#.... #...#...# ##..#..## .#######. ...###...",
  wuxia: "....#.... ....##... .#..###.. ..#.###.. ####.#### ..###.#.. ..###..#. ...##.... ....#....",
  dessert: "....#.... ...###... ..#####.. .#######. .#######. ......... .#######. ..#####.. ...###...",
};
const drawMotif = (ctx: CanvasRenderingContext2D, id: string, cx: number, cy: number, k: number, color: string, shadow: string) =>
  (MOTIFS[id] ?? MOTIFS.effect!).split(/ +/).forEach((row, y) => [...row].forEach((c, x) => {
    if (c !== "#") return;
    const left = Math.round(cx + (x - 4.5) * k), top = Math.round(cy + (y - 4.5) * k);
    ctx.fillStyle = shadow; ctx.fillRect(left, top + 1, k, k);
    ctx.fillStyle = color; ctx.fillRect(left, top, k, k);
  }));
const disc = (ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string) => {
  ctx.fillStyle = color;
  for (let y = -r; y < r; y++) { const half = Math.round(Math.sqrt(r * r - (y + 0.5) ** 2)); ctx.fillRect(cx - half, cy + y, half * 2, 1); }
};

/** 기계 아래쪽: 문양, 동전 구멍, 손잡이, 상자가 나오는 입구 */
const cabinet = (id: string, w: number, h: number) => paint(w, h, (ctx) => {
  const [wood, bright, dark, deep] = woodOf(id), k = w > 44 ? 2 : 1, r = 7 * k, r0 = createRandom(`cabinet-${id}`);
  ctx.fillStyle = wood; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < w * h / 16; i++) { ctx.fillStyle = r0.next() < 0.5 ? dark : bright; ctx.globalAlpha = 0.22; ctx.fillRect(r0.int(w), r0.int(h), 2 + r0.int(5), 1); }
  ctx.globalAlpha = 1;
  trim(ctx, 0, 0, w, 3); trim(ctx, 0, h - 3, w, 3);
  ctx.fillStyle = GOLD[1]; ctx.fillRect(0, 0, 2, h); ctx.fillStyle = GOLD[2]; ctx.fillRect(w - 2, 0, 2, h);
  const cx = Math.round(w / 2), cy = Math.round(h * 0.42);
  disc(ctx, cx, cy, r + 2, GOLD[3]); disc(ctx, cx, cy, r + 1, GOLD[1]); disc(ctx, cx, cy, r, deep);
  drawMotif(ctx, id, cx, cy, k, "#ffe9b4", dark);
  // 동전 구멍
  const sx = Math.round(w * 0.14), sy = Math.round(h * 0.3);
  ctx.fillStyle = GOLD[2]; ctx.fillRect(sx - 2, sy, 5, 9); ctx.fillStyle = GOLD[0]; ctx.fillRect(sx - 2, sy, 5, 1); ctx.fillStyle = "#1c1428"; ctx.fillRect(sx, sy + 2, 1, 5);
  // 나오는 입구
  const slot = Math.round(w * 0.3), top = h - 7;
  ctx.fillStyle = GOLD[2]; ctx.fillRect(cx - slot / 2 - 1, top - 1, slot + 2, 6); ctx.fillStyle = "#1c1428"; ctx.fillRect(cx - slot / 2, top, slot, 4); ctx.fillStyle = "#3a2a48"; ctx.fillRect(cx - slot / 2, top + 3, slot, 1);
});

/** 유리통에 쌓인 뽑기 알. 뒤에서 은은하게 빛난다. */
const tank = (id: string, w: number, h: number) => paint(w, h, (ctx) => {
  const [wood, bright, dark, deep] = woodOf(id), r = createRandom(`tank-${id}`);
  for (let y = 0; y < h; y++) { ctx.fillStyle = y < h * 0.3 ? "#2e2850" : y < h * 0.6 ? "#3a3060" : deep; ctx.fillRect(0, y, w, 1); }
  ctx.fillStyle = "#fff0c4"; for (let i = 0; i < 5; i++) ctx.fillRect(3 + r.int(w - 6), 2 + r.int(Math.round(h * 0.3)), 1, 1);
  const shells = [[bright, wood, dark], [wood, dark, deep], ["#fbe3a0", "#e0b055", "#a8703a"], [bright, wood, dark]] as const;
  const R = 4;
  for (let row = 0; row * 5 < h * 0.68; row++) for (let i = -1; i * 8 < w + 8; i++) {
    const left = i * 8 + (row % 2) * 4 + r.int(2), top = h - 5 - row * 5 - r.int(2), [light, mid, low] = shells[r.int(shells.length)]!;
    disc(ctx, left, top, R + 1, "#1f1832");
    disc(ctx, left, top, R, light);
    // 아래 반쪽은 다른 색이고, 이음매가 한 줄 지나간다.
    for (let y = 0; y < R; y++) { const half = Math.round(Math.sqrt(R * R - (y + 0.5) ** 2)); ctx.fillStyle = y === 0 ? low : mid; ctx.fillRect(left - half, top + y, half * 2, 1); }
    ctx.fillStyle = "#fffaf0"; ctx.fillRect(left - 2, top - 3, 2, 1);
  }
  // 유리의 반짝임과 테
  ctx.fillStyle = "rgba(255,255,255,.34)"; ctx.fillRect(4, 3, 2, h - 9); ctx.fillStyle = "rgba(255,255,255,.18)"; ctx.fillRect(7, 3, 1, h - 12); ctx.fillRect(w - 5, 5, 1, h - 10);
  ctx.fillStyle = GOLD[1]; ctx.fillRect(0, 0, 2, h); ctx.fillStyle = GOLD[2]; ctx.fillRect(w - 2, 0, 2, h);
});
export const chestCard = (id: string) => paint(24, 24, (ctx) => { for (const [color, x, y, w, h] of chestRects(id, false)) { ctx.fillStyle = color; ctx.fillRect(x, y + 1, w, h); } });

/** 결 따라 깐 나무 마루 */
const planks = (w: number, h: number) => paint(w, h, (ctx) => {
  const r = createRandom("gacha-floor"), tones = ["#8c5a45", "#7f4f3f", "#99664c", "#754739"];
  for (let y = 0, row = 0; y < h; y += 14, row++) for (let x = -r.int(80); x < w; ) {
    const length = 70 + r.int(60), base = r.int(4);
    ctx.fillStyle = tones[base]!; ctx.fillRect(x, y, length, 14);
    for (let i = 0; i < 9; i++) { ctx.fillStyle = tones[(base + 1 + r.int(2)) % 4]!; ctx.fillRect(x + r.int(length - 16), y + 2 + r.int(10), 8 + r.int(24), 1); }
    ctx.fillStyle = "rgba(255,214,160,.24)"; ctx.fillRect(x, y, length, 1);
    ctx.fillStyle = "rgba(38,16,34,.5)"; ctx.fillRect(x, y + 13, length, 1); ctx.fillRect(x + length - 1, y, 1, 14);
    ctx.fillStyle = "#4e2f30"; ctx.fillRect(x + 3, y + 6, 1, 1); ctx.fillRect(x + length - 5, y + 6, 1, 1);
    x += length;
  }
});

/** 뒷벽: 짙은 나무 벽에 기계마다 밤하늘이 보이는 창살문이 있다. */
function backWall(windows: readonly number[]) {
  const w = Math.round(HALF * 2 * PPU), h = Math.round(WALL_H * PPU), r = createRandom("gacha-wall");
  const glow = paint(w, h, (ctx) => { ctx.fillStyle = "#000"; ctx.fillRect(0, 0, w, h); }), g = glow.getContext("2d")!;
  const wall = paint(w, h, (ctx) => {
    ctx.fillStyle = "#4a3154"; ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 12) { ctx.fillStyle = "#3d2847"; ctx.fillRect(0, y, w, 1); ctx.fillStyle = "#573b60"; ctx.fillRect(0, y + 1, w, 1); }
    for (let i = 0; i < 2600; i++) { ctx.fillStyle = r.next() < 0.5 ? "rgba(255,210,190,.07)" : "rgba(20,8,36,.13)"; ctx.fillRect(r.int(w), r.int(h), 4 + r.int(14), 1); }
    // 들보와 그 아래의 톱니 장식
    ctx.fillStyle = "#33202f"; ctx.fillRect(0, 0, w, 26); trim(ctx, 0, 24, w, 4);
    ctx.fillStyle = "#6a3440"; ctx.fillRect(0, 6, w, 10); ctx.fillStyle = "#8a4549"; ctx.fillRect(0, 6, w, 2);
    for (let x = 0; x < w; x += 14) { ctx.fillStyle = "#b0563f"; ctx.fillRect(x, 28, 7, 8); ctx.fillRect(x + 1, 36, 5, 2); ctx.fillStyle = "#e3a558"; ctx.fillRect(x + 7, 28, 7, 5); ctx.fillRect(x + 8, 33, 5, 2); }
    // 아랫단
    const base = h - 34;
    ctx.fillStyle = "#5d2f3a"; ctx.fillRect(0, base, w, 34); trim(ctx, 0, base - 1, w, 4);
    for (let x = 0; x < w; x += 24) { ctx.fillStyle = "#44212c"; ctx.fillRect(x + 3, base + 8, 18, 18); ctx.fillStyle = "#743d43"; ctx.fillRect(x + 4, base + 9, 17, 17); ctx.fillStyle = "#44212c"; ctx.fillRect(x + 11, base + 9, 2, 17); ctx.fillRect(x + 4, base + 16, 17, 2); }
    ctx.fillStyle = "#281624"; ctx.fillRect(0, h - 5, w, 5);
    for (const n of windows) {
      const cx = Math.round((n + HALF) * PPU), top = h - 172, W = 58, H = 134;
      arch(ctx, cx, top, W, H, "#2b1a2a"); arch(ctx, cx, top, W, H, GOLD[2], 1); arch(ctx, cx, top, W, H, "#2b1a2a", 3);
      for (const [c, sky] of [[ctx, ["#28305e", "#3c4480", "#5f5c9c", "#8f78ac"]], [g, ["#141a40", "#20265a", "#383470", "#5a4470"]]] as const) {
        arch(c, cx, top, W, H, sky[0]!, 5);
        sky.forEach((color, i) => { if (!i) return; c.fillStyle = color; c.fillRect(cx - 24, top + 29 + (i - 1) * 35, 48, 35); });
      }
      for (let i = 0; i < 16; i++) { const x = cx - 21 + r.int(42), y = top + 16 + r.int(80); ctx.fillStyle = g.fillStyle = "#ffeec2"; ctx.fillRect(x, y, 1, 1); g.fillRect(x, y, 1, 1); if (i < 3) { ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3); g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); } }
      // 창살
      for (const [c, color] of [[ctx, "#4a2b35"], [g, "#000"]] as const) { c.fillStyle = color; for (const x of [-13, 0, 12]) c.fillRect(cx + x, top + 6, 2, H - 8); for (let y = 30; y < H; y += 26) c.fillRect(cx - 24, top + y, 48, 2); }
      trim(ctx, cx - 32, top + H - 2, 64, 5);
    }
    for (let i = 0; i < 4; i++) { ctx.fillStyle = "rgba(20,8,34,.13)"; ctx.fillRect(0, h - 48 + i * 12, w, 48 - i * 12); }
  });
  return { wall, glow };
}

/** 무대 뒤의 둥근 달 창 */
const moonWindow = () => paint(132, 132, (ctx) => {
  const c = 66; disc(ctx, c, c, 66, GOLD[3]); disc(ctx, c, c, 65, GOLD[1]); disc(ctx, c, c, 62, GOLD[2]); disc(ctx, c, c, 60, "#2b1a2a");
  const sky = ["#2c3468", "#40488a", "#625fa2", "#8d78b0", "#b78fae"];
  for (let y = -57; y < 57; y++) { const half = Math.round(Math.sqrt(57 * 57 - (y + 0.5) ** 2)); ctx.fillStyle = sky[Math.min(4, Math.floor((y + 57) / 23))]!; ctx.fillRect(c - half, c + y, half * 2, 1); }
  const r = createRandom("moon-window");
  ctx.fillStyle = "#ffeec2"; for (let i = 0; i < 40; i++) { const a = r.next() * 6.3, d = r.next() * 52; ctx.fillRect(Math.round(c + Math.cos(a) * d), Math.round(c + Math.sin(a) * d), 1, 1); }
  disc(ctx, c + 4, c - 6, 34, "#c8a6b8"); disc(ctx, c + 4, c - 6, 31, "#f0d3ae"); disc(ctx, c + 2, c - 8, 27, "#ffecc4");
  ctx.fillStyle = "#e6c39c"; for (const [x, y, w, h] of [[-12, -18, 9, 4], [-10, -14, 5, 3], [8, -2, 12, 5], [11, 3, 7, 3], [-6, 8, 6, 3], [14, -20, 5, 3]] as const) ctx.fillRect(c + x, c + y, w, h);
  // 창을 가로지르는 꽃가지
  let x = 8, y = 96;
  for (let i = 0; i < 74; i++) {
    ctx.fillStyle = "#3a2433"; ctx.fillRect(x, y, 3, i < 40 ? 4 : 2); x++; if (i % 3 === 0) y -= 1 + r.int(2);
    if (i > 14 && i % 5 === 0) for (let k = 0; k < 4; k++) { const fx = x - 5 + r.int(10), fy = y - 6 + r.int(12); ctx.fillStyle = "#c8708c"; ctx.fillRect(fx - 1, fy, 4, 2); ctx.fillStyle = "#f4b8c8"; ctx.fillRect(fx, fy - 1, 2, 4); ctx.fillStyle = "#fff0dc"; ctx.fillRect(fx, fy, 1, 1); }
  }
});

/** 종이 등. 살이 가로로 지나간다. */
const lanternSkin = (paper: readonly [string, string, string]) => paint(24, 16, (ctx) => {
  for (let y = 0; y < 16; y++) { ctx.fillStyle = y % 4 === 3 ? paper[2] : y > 4 && y < 11 ? paper[0] : paper[1]; ctx.fillRect(0, y, 24, 1); }
});
/** 문에 드리운 짧은 천 */
const noren = () => paint(96, 26, (ctx) => {
  for (let i = 0; i < 4; i++) {
    const x = i * 24; ctx.fillStyle = "#3a4474"; ctx.fillRect(x, 0, 23, 26 - (i % 2)); ctx.fillStyle = "#4c588e"; ctx.fillRect(x, 0, 3, 25); ctx.fillStyle = "#2b3258"; ctx.fillRect(x + 19, 0, 4, 25);
    disc(ctx, x + 12, 13, 6, "#f3dcae"); disc(ctx, x + 14, 11, 5, "#3a4474");
  }
  trim(ctx, 0, 0, 96, 3);
});

export const gachaPlace = (cast: GachaCast): Place => ({
  background: "#1a1028", fog: ["#2a1a36", 34, 70], sky: ["#b19ad0", "#7a4c44", 1.45], sun: ["#ffc890", 1.8], lamp: ["#ffa85c", 11, 9],
  start: ROOMS.gacha.start, facingIn: true,
  room: { x0: -HALF - 0.4, x1: HALF + 0.4, z0: -4.4, z1: 0.9 },
  blocked: (x, z) => blockedIn(ROOMS.gacha, x, z),
  build: (kit) => buildGacha(kit, cast),
});

function buildGacha({ add, box, matte, random }: StageKit, cast: GachaCast): Stage {
  const gold = new THREE.MeshStandardMaterial({ color: "#e2ad50", roughness: 0.35, metalness: 0.55, emissive: "#7a4a18", emissiveIntensity: 0.5 });
  const wood = matte(pixelTexture(speckled(["#5a3038", "#4a262f", "#6c3c41"], 48, 6))), dark = matte(pixelTexture(speckled(["#3b2233", "#31192a", "#472b3c"], 48, 6)));
  const indigo = matte(pixelTexture(speckled(["#38406e", "#30375f", "#434c7e"], 48, 3)));
  const still = <T extends THREE.Mesh>(mesh: T) => { mesh.castShadow = false; return mesh; };
  const plane = (w: number, h: number) => new THREE.PlaneGeometry(w, h);
  const cutout = { alphaTest: 0.5, side: THREE.DoubleSide } as const;

  // ---- 바닥과 벽 ----
  const depth = FRONT - WALL_Z, middle = (FRONT + WALL_Z) / 2;
  still(add(plane(HALF * 2, depth), matte(pixelTexture(planks(Math.round(HALF * 2 * PPU), Math.round(depth * PPU))), { roughness: 0.55 }), 0, 0, middle)).rotation.x = -Math.PI / 2;
  still(add(box(HALF * 2 + 0.8, 0.5, 0.5), dark, 0, -0.26, FRONT + 0.25));
  const rug = (x: number, z: number, w: number, d: number) => { still(add(box(w, 0.05, d), gold, x, 0.01, z)); still(add(box(w - 0.2, 0.06, d - 0.2), indigo, x, 0.015, z)); };
  rug(0, 1.8, 3.2, 9.2);
  for (const s of [-1, 1]) rug(s * (HALF / 2 + 1.2), -2.1, HALF - 3.6, 1.7);
  const backs = MACHINES.filter((m) => m.z < -4 && m.id !== GRAND.id).map((m) => m.x), { wall, glow } = backWall(backs);
  still(add(plane(HALF * 2, WALL_H), matte(pixelTexture(wall), { emissiveMap: pixelTexture(glow), emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.9 }), 0, WALL_H / 2, WALL_Z));
  const flank = matte(pixelTexture(backWall([]).wall, [depth / (HALF * 2), 1]));
  for (const s of [-1, 1]) { still(add(plane(depth, WALL_H), flank, s * HALF, WALL_H / 2, middle)).rotation.y = (-s * Math.PI) / 2; still(add(box(0.6, WALL_H + 0.3, 0.6), wood, s * (HALF + 0.3), WALL_H / 2, FRONT)); }
  const posts = [4.4, ...new Set(backs.map((x) => Math.abs(x) + 1.6))].filter((x) => x < HALF);
  for (const x of posts.flatMap((p) => [-p, p])) {
    add(box(0.42, 8.6, 0.42), wood, x, 4.3, WALL_Z + 0.35); still(add(box(0.6, 0.4, 0.6), dark, x, 0.2, WALL_Z + 0.4)); still(add(box(0.5, 0.1, 0.5), gold, x, 0.45, WALL_Z + 0.4));
    still(add(box(0.9, 0.3, 0.5), wood, x, 6.9, WALL_Z + 0.4)); still(add(box(0.5, 0.12, 0.5), gold, x, 6.68, WALL_Z + 0.4));
  }
  still(add(box(HALF * 2, 0.42, 0.42), wood, 0, 7.25, WALL_Z + 0.5));

  // ---- 무대 ----
  const moon = pixelTexture(moonWindow());
  still(add(plane(5.5, 5.5), new THREE.MeshStandardMaterial({ map: moon, emissive: "#ffffff", emissiveMap: moon, emissiveIntensity: 0.62, ...cutout }), 0, 5.4, WALL_Z + 0.08));
  const step = (r: number, h: number, y: number) => { still(add(new THREE.CylinderGeometry(r, r + 0.08, h, 20), wood, GRAND.x, y + h / 2, GRAND.z)).receiveShadow = true; still(add(new THREE.CylinderGeometry(r + 0.06, r + 0.06, 0.07, 20), gold, GRAND.x, y + h, GRAND.z)); };
  step(1.95, 0.16, 0); step(1.6, 0.16, 0.2);
  MODELS.forEach(([x, z]) => { add(new THREE.CylinderGeometry(0.68, 0.76, MODEL_Y - 0.08, 14), dark, x, (MODEL_Y - 0.08) / 2, z); still(add(new THREE.CylinderGeometry(0.72, 0.72, 0.08, 14), gold, x, MODEL_Y - 0.05, z)); still(add(new THREE.CylinderGeometry(0.62, 0.62, 0.04, 14), indigo, x, MODEL_Y - 0.01, z)); });

  // ---- 뽑기 기계 ----
  const chests: { mesh: THREE.Mesh; y: number; phase: number }[] = [];
  for (const { id, x, z } of MACHINES) {
    const grand = id === GRAND.id, w = grand ? 2.2 : MACHINE_SIZE.w, d = grand ? 1.5 : MACHINE_SIZE.d, low = grand ? 1.35 : 0.98, high = grand ? 1.3 : 0.94, y = grand ? 0.38 : 0.12;
    const [, , , deep] = woodOf(id), side = matte(pixelTexture(speckled([woodOf(id)[0], woodOf(id)[2], deep], 48, 5))), px = (n: number) => Math.round(n * PPU);
    add(box(w + 0.16, 0.12, d + 0.16), dark, x, y - 0.06, z);
    add(box(w, low, d), side, x, y + low / 2, z);
    still(add(plane(w, low), matte(pixelTexture(cabinet(id, px(w), px(low)))), x, y + low / 2, z + d / 2 + 0.01));
    const glass = pixelTexture(tank(id, px(w - 0.16), px(high)));
    add(box(w - 0.18, high, d - 0.18), side, x, y + low + high / 2, z);
    still(add(plane(w - 0.16, high), new THREE.MeshStandardMaterial({ map: glass, emissive: "#ffffff", emissiveMap: glass, emissiveIntensity: 0.46, roughness: 0.3 }), x, y + low + high / 2, z + d / 2 - 0.07));
    // 뚜껑과 손잡이
    const top = y + low + high;
    add(box(w + 0.06, 0.14, d + 0.06), side, x, top + 0.07, z); still(add(box(w + 0.12, 0.06, d + 0.12), gold, x, top, z)); still(add(box(w * 0.62, 0.1, d * 0.62), gold, x, top + 0.18, z));
    const knob = still(add(new THREE.CylinderGeometry(grand ? 0.2 : 0.13, grand ? 0.2 : 0.13, 0.12, 10), gold, x + w * 0.36, y + low * 0.6, z + d / 2 + 0.06)); knob.rotation.x = Math.PI / 2;
    still(add(box(grand ? 0.34 : 0.22, 0.06, 0.08), dark, x + w * 0.36, y + low * 0.6, z + d / 2 + 0.14));
    const size = grand ? 1.7 : 1, face = pixelTexture(chestCard(id));
    const mesh = moves(still(add(plane(size, size), matte(face, { ...cutout, emissive: "#ffffff", emissiveMap: face, emissiveIntensity: 0.26 }), x, top + 0.3 + size / 2, z + 0.05)));
    mesh.rotation.x = -0.12;
    chests.push({ mesh, y: mesh.position.y, phase: random.next() * 6 });
  }

  // ---- 등불 ----
  const lamps: [number, number, number][] = [];
  const skins = ([["#ffd08a", "#f5a95c", "#b8643c"], ["#ffe9bc", "#f4cf90", "#b98a54"], ["#f7a98c", "#e07a62", "#9c4644"]] as const).map((p) => { const t = pixelTexture(lanternSkin(p)); return new THREE.MeshStandardMaterial({ map: t, color: "#4a4040", emissive: "#ffffff", emissiveMap: t, emissiveIntensity: 0.92 }); });
  const lantern = (x: number, y: number, z: number, r: number, skin: number) => {
    still(add(new THREE.CylinderGeometry(r * 0.72, r, r * 0.6, 10, 1), skins[skin]!, x, y + r * 0.55, z)); still(add(new THREE.CylinderGeometry(r, r, r * 0.5, 10, 1), skins[skin]!, x, y, z)); still(add(new THREE.CylinderGeometry(r, r * 0.72, r * 0.6, 10, 1), skins[skin]!, x, y - r * 0.55, z));
    for (const s of [-1, 1]) still(add(new THREE.CylinderGeometry(r * 0.76, r * 0.76, 0.08, 10), dark, x, y + s * r * 0.9, z));
    still(add(box(0.03, 0.34, 0.03), gold, x, y - r * 0.9 - 0.18, z));
  };
  // 천장을 가로지르는 줄등
  const cord = (x: number) => 6.05 - Math.cos(((x % 3.2) / 3.2) * Math.PI * 2) * 0.16;
  for (let x = -Math.floor(HALF / 1.6) * 1.6, i = 0; x < HALF - 0.4; x += 1.6, i++) if (Math.abs(x) > 3.4) { lantern(x, cord(x), -5.2, i % 2 ? 0.27 : 0.36, i % 3); still(add(box(0.03, 6.9 - cord(x), 0.03), dark, x, (6.9 + cord(x)) / 2 + 0.2, -5.2)); }
  still(add(box(HALF * 2, 0.05, 0.05), dark, 0, 7, -5.2));
  for (const x of posts.slice(0, -1).flatMap((p, i) => (i % 2 ? [] : [-p, p]))) lamps.push([x, 4.6, WALL_Z + 2]);
  // 무대와 문간의 키 큰 등
  for (const [x, z] of [[-4.5, -2.7], [4.5, -2.7], [-4.1, 4.9], [4.1, 4.9]] as const) {
    if (z < 0) { add(box(0.12, 2.3, 0.12), dark, x, 1.15, z); still(add(box(0.5, 0.1, 0.5), dark, x, 0.05, z)); lantern(x, 2.45, z, 0.32, 0); lamps.push([x, 2.5, z + 0.4]); }
    else { add(box(0.8, 0.5, 0.6), wood, x, 0.25, z); still(add(box(0.86, 0.08, 0.66), gold, x, 0.52, z)); lantern(x, 1, z, 0.36, 1); lamps.push([x, 1.2, z + 0.2]); }
  }
  const cloth = matte(pixelTexture(noren()), cutout);
  for (const s of [-1, 1]) still(add(plane(2.6, 0.72), cloth, s * 3.05, 3.85, WALL_Z + 0.62));
  still(add(box(2.6, 0.08, 0.9), dark, 0, 0.03, 5.9));

  const folk = MODELS.flatMap(([x, z], i): Standing[] => (cast.models[i] ? [{ id: `model${i}`, look: lookFromItems(cast.models[i]), path: [[x, z]], y: MODEL_Y + 0.02 }] : []));
  return { folk, lamps, tick(elapsed) { for (const { mesh, y, phase } of chests) mesh.position.y = y + Math.round(Math.sin(elapsed * 1.6 + phase) * 1.6) / PPU; } };
}
