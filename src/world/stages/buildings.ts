import * as THREE from "three";
import { createRandom } from "@/games/sdk/rng";
import { ICONS, type IconName } from "@/ui/PixelIcon";
import { type Plot, PLOTS, PROPS } from "../map";
import { moves } from "../merge";
import { drawWall, flowers, paint, pixelTexture, PPU, roofTiles, speckled, stripes, type WallStyle } from "../pixels";
import type { StageKit } from "../stage";
import { card, dancheong, disc, wheelFace } from "./gaming";
import { arch, GOLD, trim } from "./trim";

/*
 * 광장에서 보이는 건물. 한 채마다 윤곽부터 달라, 간판을 읽지 않아도 무엇을 하는 곳인지 보여야 한다.
 * 안이 있는 곳은 stages의 방과 색을 맞춘다. 자리와 크기는 map.ts의 PLOTS가 정하고, 부딪히는 자리도 그것을 따르므로
 * 땅에 닿는 물건은 그 안에 둔다. 처마와 지붕 장식은 넘어가도 된다.
 */
type Ctx = CanvasRenderingContext2D;
type Mat = THREE.Material;
type P3 = readonly [x: number, y: number, z: number];
type Tones = readonly [light: string, main: string, shade: string];
export type BuildingId = (typeof PLOTS)[number]["id"];
interface Shared { wood: Mat; darkWood: Mat; stone: Mat }
type Tick = (elapsed: number) => void;

const px = (n: number) => Math.round(n * PPU);
const icon = (ctx: Ctx, name: IconName, x: number, y: number, k: number, ink: string, accent: string) => ICONS[name].forEach((row, r) => [...row].forEach((c, i) => { if (c !== ".") { ctx.fillStyle = c === "o" ? accent : ink; ctx.fillRect(x + i * k, y + r * k, k, k); } }));
const NUMBERS = ["111101101101111", "010110010010111", "111001111100111", "111001111001111", "101101111001001", "111100111001111", "111100111101111", "111001010010010", "111101111101111", "111101111001111"] as const;
const QUESTION = "111001011000010";
const digit = (ctx: Ctx, bits: string, x: number, y: number, k: number, color: string) => { ctx.fillStyle = color; [...bits].forEach((on, i) => { if (on === "1") ctx.fillRect(x + (i % 3) * k, y + Math.floor(i / 3) * k, k, k); }); };
/** 다섯 칸 자리에 꽉 차게 그리는 별. 뾰족한 끝은 한 칸씩 밖으로 나간다. */
const star = (ctx: Ctx, x: number, y: number, k: number, color: string) => { ctx.fillStyle = color; for (const [a, b, w] of [[2, -1, 1], [2, 0, 1], [-1, 1, 7], [0, 2, 5], [1, 3, 3], [0, 4, 2], [3, 4, 2], [0, 5, 1], [4, 5, 1]] as const) ctx.fillRect(x + a * k, y + b * k, w * k, k); };
/** 두 점 사이를 잇는 곡면의 한 칸 */
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

interface Opening { arch?: boolean; frame?: string; bars?: readonly [across: number, down: number]; /** 불빛을 등진 물건. 같은 그림을 벽과 불빛에 한 번씩 그린다. */ inside?: (c: Ctx, ink: (color: string) => string) => void }
/** 불 켜진 창. 벽 그림과 불빛 그림에 함께 그린다. */
function pane(ctx: Ctx, g: Ctx, x: number, y: number, w: number, h: number, { arch: round, frame = "#8a5c42", bars = [2, 2], inside }: Opening = {}) {
  const fill = (c: Ctx, grow: number, color: string) => { if (round) arch(c, x + w / 2, y - grow, w + grow * 2, h + grow, color); else { c.fillStyle = color; c.fillRect(x - grow, y - grow, w + grow * 2, h + grow * 2); } };
  fill(ctx, 3, "#2f1f28"); fill(ctx, 2, frame); fill(g, 3, "#000");
  for (const [c, tones] of [[ctx, ["#ffdc92", "#f7b562", "#dd8a48"]], [g, ["#ffc870", "#ee9a48", "#b0622e"]]] as const) {
    fill(c, 0, tones[0]!);
    const from = y + Math.round(h * 0.35), low = y + Math.round(h * 0.75);
    c.fillStyle = tones[1]!; c.fillRect(x, Math.max(from, round ? y + Math.round(w / 2) : 0), w, y + h - from); c.fillStyle = tones[2]!; c.fillRect(x, low, w, y + h - low);
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
    // 불빛 그림에서는 물건이 어둡게 남아 윤곽이 산다.
    inside?.(c, (color) => (c === g ? "#38180c" : color)); c.restore();
    c.fillStyle = c === g ? "#1c0a08" : "#4d3034";
    for (let i = 1; i < bars[0]; i++) c.fillRect(x + Math.round((w * i) / bars[0]), y + (round ? 2 : 0), 1, h - (round ? 2 : 0));
    for (let i = 1; i < bars[1]; i++) c.fillRect(x, y + Math.round((h * i) / bars[1]), w, 1);
  }
  ctx.fillStyle = "rgba(255,248,220,.7)"; ctx.fillRect(x + 2, y + (round ? Math.round(w / 3) : 2), 2, 1); ctx.fillRect(x + 2, y + (round ? Math.round(w / 3) : 2) + 1, 1, 3);
  ctx.fillStyle = "#cfc4b4"; ctx.fillRect(x - 4, y + h + 2, w + 8, 2); ctx.fillStyle = "#6c6470"; ctx.fillRect(x - 4, y + h + 4, w + 8, 1);
}
/** 바닥에 닿는 문. glass는 위쪽 유리의 높이 */
function door(ctx: Ctx, g: Ctx, cx: number, H: number, w: number, h: number, color: string, { arch: round, double, frame = "#4a2f34", glass = 0.45 }: { arch?: boolean; double?: boolean; frame?: string; glass?: number } = {}) {
  const x = cx - w / 2, y = H - h, shape = (c: Ctx, grow: number, tone: string) => { if (round) arch(c, cx, y - grow, w + grow * 2, h + grow, tone); else { c.fillStyle = tone; c.fillRect(x - grow, y - grow, w + grow * 2, h + grow); } };
  shape(ctx, 4, "#2f1f28"); shape(ctx, 3, frame); shape(g, 4, "#000"); shape(ctx, 0, color);
  for (let i = 0; i < w; i += 4) { ctx.fillStyle = "rgba(20,8,30,.3)"; ctx.fillRect(x + i, y + (round ? w / 2 : 0), 1, h); ctx.fillStyle = "rgba(255,230,180,.16)"; ctx.fillRect(x + i + 1, y + (round ? w / 2 : 0), 1, h); }
  const leaves = double ? [[x + 3, w / 2 - 5], [x + w / 2 + 2, w / 2 - 5]] as const : [[x + 4, w - 8]] as const, top = y + (round ? Math.round(w * 0.28) : 4), tall = Math.round(h * glass);
  for (const [gx, gw] of leaves) { ctx.fillStyle = "#2f1f28"; ctx.fillRect(gx - 1, top - 1, gw + 2, tall + 2); for (const [c, a, b] of [[ctx, "#ffd486", "#eda055"], [g, "#ffc060", "#d9803a"]] as const) { c.fillStyle = a; c.fillRect(gx, top, gw, tall); c.fillStyle = b; c.fillRect(gx, top + Math.round(tall * 0.6), gw, tall - Math.round(tall * 0.6)); } }
  if (double) { ctx.fillStyle = "#2f1f28"; ctx.fillRect(cx - 0.5, y + 1, 1, h); }
  ctx.fillStyle = GOLD[1]; for (const k of double ? [cx - 4, cx + 2] : [x + w - 4]) ctx.fillRect(k, y + Math.round(h * 0.62), 2, 4);
}

/** 골이 진 기와. 48칸이 두 걸음이다. */
const GIWA = {
  ink: { row: ["#39424f", "#5b6776", "#76838f", "#647080", "#4a5564", "#39424f", "#2c3340", "#2c3340"], worn: ["#66727f", "#84919b", "#707d8b", "#566270"], ridge: ["#4f5a68", "#434d5b", "#5e6a78"] },
  jade: { row: ["#33564f", "#4f7c70", "#6f9c8a", "#5a8a7a", "#416a60", "#33564f", "#264540", "#264540"], worn: ["#5a8878", "#7faa96", "#66937f", "#4a7568"], ridge: ["#46695f", "#3b5b53", "#547a6e"] },
} as const;
function giwaTiles(kind: keyof typeof GIWA) {
  const { row, worn } = GIWA[kind], map = pixelTexture(paint(48, 48, (ctx) => { const r = createRandom("giwa"); for (let x = 0; x < 48; x += 8) for (let y = 0; y < 48; y += 6) { const old = !r.int(5); row.forEach((c, i) => { ctx.fillStyle = old && i > 0 && i < 5 ? worn[i - 1]! : c; ctx.fillRect(x + i, y, 1, 6); }); ctx.fillStyle = "rgba(20,20,36,.45)"; ctx.fillRect(x, y + 5, 6, 1); } }));
  map.wrapS = map.wrapT = THREE.RepeatWrapping; return map;
}

/** 한 채를 짓는 연장. 자리는 건물의 한가운데 바닥이 (0, 0, 0)이고 +z가 문 쪽이다. */
function site(kit: StageKit, shared: Shared, { id, ...plot }: Plot) {
  const { w, h, d } = plot, group = new THREE.Group();
  group.position.set(plot.x, 0, plot.z); kit.scene.add(group);
  const put = (geometry: THREE.BufferGeometry, material: Mat | Mat[], x: number, y: number, z: number, parent: THREE.Object3D = group) => kit.add(geometry, material, x, y, z, parent);
  const box = (W: number, H: number, D: number, material: Mat | Mat[], x: number, y: number, z: number, parent?: THREE.Object3D) => put(kit.box(W, H, D), material, x, y, z, parent);
  const drum = (top: number, bottom: number, H: number, material: Mat | Mat[], x: number, y: number, z: number, parent?: THREE.Object3D, sides = 20) => put(new THREE.CylinderGeometry(top, bottom, H, sides), material, x, y, z, parent);
  const ball = (r: number, material: Mat, x: number, y: number, z: number, parent?: THREE.Object3D) => put(new THREE.SphereGeometry(r, 14, 10), material, x, y, z, parent);
  const rod = (a: P3, b: P3, r: number, material: Mat) => {
    const from = new THREE.Vector3(...a), way = new THREE.Vector3(...b).sub(from), m = put(new THREE.CylinderGeometry(r, r, way.length(), 7), material, 0, 0, 0);
    m.position.copy(from).addScaledVector(way, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.normalize()); return m;
  };
  /** 벽 그림과 불빛 그림을 함께 그려 만든 재질 */
  const skin = (W: number, H: number, draw: (ctx: Ctx, glow: Ctx, w: number, h: number) => void, cut = false) => {
    const cw = px(W), ch = px(H), glow = paint(cw, ch, (c) => { c.fillStyle = "#000"; c.fillRect(0, 0, cw, ch); }), wall = paint(cw, ch, (c) => draw(c, glow.getContext("2d")!, cw, ch));
    return kit.matte(pixelTexture(wall), { emissiveMap: pixelTexture(glow), emissive: new THREE.Color("#ffb868"), emissiveIntensity: 1.2, ...(cut ? { alphaTest: 0.5, side: THREE.DoubleSide } : {}) });
  };
  const walls = (style: WallStyle, seed: string, draw?: (ctx: Ctx, glow: Ctx, w: number, h: number) => void) => (ctx: Ctx, glow: Ctx, W: number, H: number) => { drawWall(ctx, W, H, style, createRandom(`${id}${seed}`)); draw?.(ctx, glow, W, H); };
  /** 네모난 몸통. 앞은 저마다 그리고 옆에는 창을 낸다. */
  const body = (style: WallStyle, front: (ctx: Ctx, glow: Ctx, w: number, h: number) => void, [W, H, D]: P3 = [w, h, d], y = 0, round = false) => {
    const side = skin(D, H, walls(style, "side", (ctx, g, cw, ch) => { for (const f of [0.28, 0.72]) pane(ctx, g, Math.round(cw * f) - 6, Math.round(ch * 0.3), 12, 18, { arch: round }); }));
    return box(W, H, D, [side, side, shared.stone, shared.stone, skin(W, H, walls(style, "front", front)), shared.stone], 0, y + H / 2, 0);
  };
  const tiles = (tones: Tones) => { const map = pixelTexture(roofTiles(tones)); map.wrapS = map.wrapT = THREE.RepeatWrapping; return kit.matte(map, { side: THREE.DoubleSide }); };
  /** 한 걸음이 기와 반 장인 곡면 */
  const surface = (at: (u: number, v: number) => P3, wide: number, tall: number, material: Mat, x = 0, y = 0, z = 0, nu = 10, nv = 6) => {
    const position: number[] = [], uv: number[] = [], index: number[] = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { position.push(...at(i / nu, j / nv)); uv.push(((i / nu - 0.5) * wide) / 2, ((j / nv) * tall) / 2); if (i < nu && j < nv) { const k = j * (nu + 1) + i; index.push(k, k + 1, k + nu + 2, k, k + nu + 2, k + nu + 1); } }
    const geometry = new THREE.BufferGeometry(); geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3)); geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); geometry.setIndex(index); geometry.computeVertexNormals();
    return put(geometry, material, x, y, z);
  };
  /** 네 면이 기운 지붕. bend가 1보다 크면 처마 쪽이 누운 곡선이고, curl은 추녀 끝이 들리는 높이다. */
  const hip = (material: Mat, y: number, [W, D]: readonly [number, number], [w2, d2]: readonly [number, number], rise: number, { bend = 1, curl = 0, x = 0, z = 0 } = {}) => {
    const lift = (u: number, v: number) => rise * v ** bend + curl * Math.abs(2 * u - 1) ** 3.5 * (1 - v) ** 2;
    const slope = Math.hypot(rise, (D - d2) / 2);
    for (const s of [1, -1]) {
      surface((u, v) => [((2 * u - 1) * s * mix(W, w2, v)) / 2, lift(u, v), (s * mix(D, d2, v)) / 2], W, slope, material, x, y, z);
      surface((u, v) => [(s * mix(W, w2, v)) / 2, lift(u, v), (-(2 * u - 1) * s * mix(D, d2, v)) / 2], D, slope, material, x, y, z);
    }
  };
  /** 추녀가 들린 기와지붕과 용마루 */
  const hanok = (y: number, [W, D]: readonly [number, number], top: number, rise: number, curl: number, kind: keyof typeof GIWA) => {
    const bend = 1.55, ridge = kit.matte(pixelTexture(speckled(GIWA[kind].ridge, 24, 4))), chalk = kit.flat("#e8e0d0"), end = y + rise; hip(kit.matte(giwaTiles(kind), { side: THREE.DoubleSide }), y, [W, D], [top, 0.24], rise, { bend, curl });
    box(top + 0.2, 0.34, 0.34, ridge, 0, end + 0.1, 0); box(top + 0.16, 0.07, 0.37, chalk, 0, end + 0.02, 0); for (const f of [-1, 1]) { box(0.32, 0.62, 0.42, ridge, f * (top / 2 + 0.05), end + 0.24, 0); box(0.34, 0.08, 0.44, chalk, f * (top / 2 + 0.05), end + 0.06, 0); }
    for (const fx of [-1, 1]) for (const fz of [-1, 1]) for (let i = 0; i < 6; i++) { const at = (v: number): P3 => [(fx * mix(W, top, v)) / 2, y + 0.06 + rise * v ** bend + curl * (1 - v) ** 2, (fz * mix(D, 0.24, v)) / 2]; rod(at(i / 6), at((i + 1) / 6), 0.1, ridge); }
  };
  /** 문 쪽으로 삼각형을 보이는 지붕 */
  const gable = (material: Mat, y: number, W: number, D: number, rise: number, edge: Mat, z = 0) => {
    const half = W / 2, len = Math.hypot(half, rise);
    for (const s of [1, -1]) { surface((u, v) => [s * half * (1 - v), rise * v, (0.5 - u) * s * D], D, len, material, 0, y, z, 1, 1); for (const f of [1, -1]) { const board = box(len - 0.12, 0.2, 0.14, edge, (s * half) / 2, y + rise / 2 - 0.05, z + (f * D) / 2); board.rotation.z = -s * Math.atan2(rise, half); } }
    box(0.22, 0.2, D + 0.1, edge, 0, y + rise + 0.02, z);
  };
  /** 앞에 붙이는 그림판 */
  const plate = (W: number, H: number, draw: (ctx: Ctx, glow: Ctx, w: number, h: number) => void, x: number, y: number, z: number) => put(new THREE.PlaneGeometry(W, H), skin(W, H, draw, true), x, y, z);
  /** 물결 끝을 드리운 차양 */
  const awning = (a: string, b: string, W: number, y: number, x = 0, reach = 0.95) => {
    const cloth = box(W, 0.07, reach, kit.matte(pixelTexture(stripes(a, b, px(W)))), x, y, d / 2 + reach * 0.44); cloth.rotation.x = 0.44;
    plate(W, 0.25, (ctx, _, cw, ch) => { for (let i = 0; i < cw; i += 6) { ctx.fillStyle = (i / 6) % 2 ? b : a; ctx.fillRect(i, 0, 6, ch - 2); ctx.fillRect(i + 1, ch - 2, 4, 1); ctx.fillRect(i + 2, ch - 1, 2, 1); ctx.fillStyle = "rgba(40,16,40,.2)"; ctx.fillRect(i, ch - 3, 6, 1); } }, x, y - reach * 0.21 - 0.1, d / 2 + reach * 0.89);
  };
  const blooms = (x: number, y: number, z: number, W: number, petals: readonly string[], seed: string) => { box(W, 0.22, 0.26, shared.wood, x, y, z); put(new THREE.PlaneGeometry(W, 0.6), kit.matte(pixelTexture(flowers(id + seed, petals)), { alphaTest: 0.5, side: THREE.DoubleSide }), x, y + 0.34, z + 0.06).castShadow = false; };
  const steps = (W: number, n: number, material: Mat = shared.stone) => { for (let i = 0; i < n; i++) box(W + (n - 1 - i) * 0.3, 0.12, 0.26 * (n - i), material, 0, 0.06 + i * 0.12, d / 2 + 0.13 * (n - i)); };
  return { w, h, d, group, put, box, drum, ball, rod, skin, walls, body, tiles, surface, hip, hanok, gable, plate, awning, blooms, steps };
}

export function buildHouses(kit: StageKit, shared: Shared): Tick {
  const { matte, flat } = kit, { wood, darkWood, stone } = shared, turning: Tick[] = [];
  const grain = (tones: readonly string[], n = 4) => matte(pixelTexture(speckled(tones, 24, n)));
  const gold = matte(pixelTexture(speckled(["#d9a94e", "#c0893c", "#efcd80"], 24, 4)), { roughness: 0.5, metalness: 0.2 }), marble = grain(["#ddd0bd", "#cbbcab", "#ebe0cd"]), iron = flat("#2f2c40");
  const glowing = (color: string, light: string, k = 1.4) => new THREE.MeshStandardMaterial({ color, emissive: light, emissiveIntensity: k }), bulb = glowing("#ffe2a4", "#ffb45a", 1.9);
  const clay = { red: flat("#b8493f"), cream: flat("#f3e4c4"), blue: flat("#4a6596"), green: flat("#5f8562"), plum: flat("#8a5a86"), amber: flat("#dd9f45"), sky: flat("#7fb0bd"), rose: flat("#d98a92") };
  const build = (id: BuildingId) => site(kit, shared, PLOTS.find((p) => p.id === id)!);
  const stand = (id: "windmill" | "pavilion" | "cave", h: number) => site(kit, shared, { id, h, ...PROPS[id] });
  /** 지붕 위의 깃발 */
  const flag = (s: ReturnType<typeof build>, x: number, y: number, z: number, cloth: Mat, tall = 1.3) => { s.rod([x, y, z], [x, y + tall, z], 0.035, iron); s.box(0.62, 0.34, 0.04, cloth, x + 0.33, y + tall - 0.22, z); s.ball(0.07, gold, x, y + tall, z); };

  { // 오락실: 거대한 오락기. 둥근 지붕이 불 켜진 간판이고, 그 위에 조이스틱이 서 있다.
    const s = build("arcade"), { w, h, d } = s;
    s.body({ kind: "brick", colors: ["#6474a4", "#4d5b8c", "#3b4672", "#2b3358"] }, (ctx, g, W, H) => {
      for (const x of [0, W - 8]) { ctx.fillStyle = "#8a4046"; ctx.fillRect(x, 0, 8, H); ctx.fillStyle = "#b0605a"; ctx.fillRect(x, 0, 2, H); ctx.fillStyle = "#5f2c38"; ctx.fillRect(x + 6, 0, 2, H); }
      // 기계의 화면처럼 빛나는 두 창
      for (const [x, name, ground, ink, accent] of [[13, "block-stack", "#38406e", "#ffd98c", "#f0906a"], [W - 41, "snake", "#3d5a48", "#ffe9b4", "#f0906a"]] as const) {
        pane(ctx, g, x, 27, 28, 28, { frame: GOLD[2], bars: [1, 1] });
        for (const [c, k] of [[ctx, 1], [g, 0.75]] as const) { c.globalAlpha = 1; c.fillStyle = ground; c.fillRect(x, 27, 28, 28); icon(c, name, x + 2, 29, 2, ink, accent); if (k < 1) { c.fillStyle = "rgba(0,0,0,.45)"; c.fillRect(x, 27, 28, 28); } }
        ctx.fillStyle = "#2b3358"; ctx.fillRect(x - 2, 61, 32, 6); ["#e0785c", "#f0c878", "#74a0c4", "#8fb56a"].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(x + 1 + i * 7, 62, 4, 3); });
      }
      door(ctx, g, W / 2, H, 28, 40, "#8a4046", { double: true, frame: GOLD[2], glass: 0.62 });
    });
    const roof = s.tiles(["#7288b4", "#506892", "#364a72"]), R = w / 2 + 0.2, rise = 1.75;
    s.surface((u, v) => [Math.cos(Math.PI * u) * R, Math.sin(Math.PI * u) * rise, (0.5 - v) * (d + 0.5)], Math.PI * 2.1, d + 0.5, roof, 0, h, 0, 18, 1);
    for (const f of [1, -1]) s.plate(R * 2, rise + 0.05, (ctx, g, W, H) => {
      const half = (y: number, grow: number) => Math.round((W / 2 - grow) * Math.sqrt(Math.max(0, 1 - ((H - y) / (H - grow)) ** 2)));
      for (let y = 0; y < H; y++) for (const [grow, c] of [[0, "#2b2340"], [1, GOLD[1]], [4, "#7a343e"]] as const) { const n = half(y, grow); if (y >= grow && n > 0) { ctx.fillStyle = c; ctx.fillRect(W / 2 - n, y, n * 2, 1); } }
      // 햇살처럼 퍼지는 띠
      for (let y = 5; y < H; y++) { const n = half(y, 5); for (let x = -n; x < n; x++) if (Math.floor((Math.atan2(H - y, x) / Math.PI) * 15) % 2) { ctx.fillStyle = "#96484a"; ctx.fillRect(W / 2 + x, y, 1, 1); } }
      icon(ctx, "arcade", W / 2 - 18, H - 38, 3, "#ffe9b4", "#ffb45a"); icon(g, "arcade", W / 2 - 18, H - 38, 3, "#e8a858", "#c06a30");
      for (const x of [W / 2 - 38, W / 2 + 28]) { star(ctx, x, H - 16, 2, "#ffe9b4"); star(g, x, H - 16, 2, "#e8a858"); }
    }, 0, h + rise / 2, f * (d / 2 + 0.26));
    for (let i = 0; i <= 14; i++) { const a = (Math.PI * i) / 14; s.box(0.13, 0.13, 0.13, bulb, Math.cos(a) * (R - 0.06), h + Math.sin(a) * (rise - 0.04) + 0.03, d / 2 + 0.33); }
    s.box(w + 0.5, 0.2, d + 0.5, gold, 0, h, 0);
    s.box(1.3, 0.34, 1.1, iron, 0, h + rise + 0.05, 0); s.drum(0.3, 0.36, 0.16, gold, 0, h + rise + 0.28, 0); s.rod([0, h + rise + 0.3, 0], [0.16, h + rise + 1, 0], 0.09, stone); s.ball(0.34, clay.red, 0.19, h + rise + 1.18, 0);
    s.awning("#f1e2c0", "#4a6596", 1.8, 2.02, 0, 0.8); s.steps(1.7, 1);
  }

  { // 의상실: 맞춤 양장점. 진열창에 옷이 서 있고, 지붕에는 실패와 바늘이 꽂혀 있다.
    const s = build("avatar"), { w, h, d } = s;
    s.body({ kind: "plaster", colors: ["#f6dfd0", "#ebc8bc", "#d3a7a2", "#d3a7a2"] }, (ctx, g, W, H) => {
      ctx.fillStyle = "#8a5566"; for (const x of [0, W - 4]) ctx.fillRect(x, 0, 4, H); trim(ctx, 0, 0, W, 4); ctx.fillStyle = "#a86e7a"; ctx.fillRect(4, H - 14, W - 8, 8); ctx.fillStyle = "#c58d92"; ctx.fillRect(4, H - 14, W - 8, 1);
      const dress = (x: number, main: string, light: string) => (c: Ctx, ink: (color: string) => string) => { const box = (X: number, Y: number, W2: number, H2: number, color: string) => { c.fillStyle = ink(color); c.fillRect(x + X, 34 + Y, W2, H2); }; box(-2, 0, 4, 2, "#5a3a40"); box(-1, 2, 2, 2, "#5a3a40"); box(-4, 4, 8, 7, main); box(-3, 11, 6, 2, light); for (let i = 0; i < 9; i++) box(-4 - Math.floor(i / 2), 13 + i, 8 + Math.floor(i / 2) * 2, 1, i % 4 === 3 ? light : main); box(-4, 4, 1, 16, light); };
      pane(ctx, g, 9, 30, 20, 30, { arch: true, frame: "#8a5566", bars: [1, 1], inside: dress(19, "#5f7ca8", "#a8c4dc") }); pane(ctx, g, W - 29, 30, 20, 30, { arch: true, frame: "#8a5566", bars: [1, 1], inside: dress(W - 19, "#b8495a", "#efb0a8") });
      door(ctx, g, W / 2, H, 18, 36, "#4f7f7a", { arch: true, frame: "#8a5566" });
    });
    const roof = s.tiles(["#c98898", "#a86478", "#7a4458"]);
    s.box(w + 0.45, 0.16, d + 0.45, marble, 0, h + 0.04, 0); s.hip(roof, h + 0.1, [w + 0.4, d + 0.4], [w - 0.9, d - 1], 1.5, { bend: 0.75 }); s.box(w - 0.75, 0.14, d - 0.85, gold, 0, h + 1.62, 0);
    for (const x of [-1, 1]) { s.box(0.86, 0.95, 0.9, clay.cream, x, h + 0.72, d / 2 - 0.35); s.plate(0.84, 0.94, (ctx, g, W, H) => { ctx.fillStyle = "#ebc8bc"; ctx.fillRect(0, 0, W, H); pane(ctx, g, 5, 5, W - 10, H - 9, { arch: true, frame: "#8a5566" }); }, x, h + 0.72, d / 2 + 0.11); const cap = s.drum(0.52, 0.52, 1, roof, x, h + 1.18, d / 2 - 0.36, undefined, 12); cap.rotation.x = Math.PI / 2; cap.scale.z = 0.5; }
    // 실패와 바늘
    const thread = paint(48, 24, (ctx) => { for (let y = 0; y < 24; y++) { ctx.fillStyle = ["#6fb0ae", "#5a9a9c", "#48848a"][y % 3]!; ctx.fillRect(0, y, 48, 1); } });
    const top = h + 1.68; s.drum(0.5, 0.5, 0.95, matte(pixelTexture(thread)), 0.1, top + 0.62, 0); for (const y of [0.08, 1.16]) { s.drum(0.68, 0.68, 0.14, wood, 0.1, top + y, 0); s.drum(0.18, 0.18, 0.17, darkWood, 0.1, top + y, 0); }
    s.rod([-1.05, top - 0.05, 0.5], [0.95, top + 1.95, 0.62], 0.05, flat("#d5d8e0")); s.ball(0.1, flat("#d5d8e0"), 0.99, top + 1.99, 0.62); for (const [a, b] of [[[0.99, top + 1.99, 0.62], [1.2, top + 1.3, 0.7]], [[1.2, top + 1.3, 0.7], [0.6, top + 0.8, 0.5]]] as const) s.rod(a, b, 0.03, clay.sky);
    s.awning("#f6ead4", "#c9808e", w - 0.1, 2.12, 0, 0.75); s.steps(1.2, 1); s.blooms(-1.2, 0.35, d / 2 + 0.14, 1, ["#e8a0ac", "#f6dcc0", "#d8647a"], "l"); s.blooms(1.2, 0.35, d / 2 + 0.14, 1, ["#e8a0ac", "#f6dcc0", "#d8647a"], "r");
  }

  { // 명예의 전당: 대리석 기둥이 받치는 신전. 금빛 돔 아래에 시계가 있다.
    const s = build("hall"), { w, h, d } = s, high = h - 0.7;
    s.body({ kind: "stone", colors: ["#e3d7c4", "#cbbcab", "#a89a96", "#8b7f86"] }, (ctx, g, W, H) => {
      const glass = (tones: readonly string[]) => (c: Ctx, ink: (color: string) => string) => { for (let y = 0; y < H; y += 5) for (let x = 0; x < W; x += 5) { c.fillStyle = ink("#5a4460") === "#38180c" ? "rgba(40,10,10,.35)" : tones[((x + y * 3) / 5) % tones.length | 0]!; if ((x + y) % 3 !== 0) c.fillRect(x, y, 4, 4); } };
      pane(ctx, g, 21, 20, 15, 46, { arch: true, frame: GOLD[2], bars: [1, 3], inside: glass(["#7fa0c8", "#e8b45f", "#c9707a"]) }); pane(ctx, g, W - 36, 20, 15, 46, { arch: true, frame: GOLD[2], bars: [1, 3], inside: glass(["#c9707a", "#e8b45f", "#7fa0c8"]) });
      door(ctx, g, W / 2, H, 28, 52, "#3f5688", { arch: true, double: true, frame: GOLD[1], glass: 0.5 });
    }, [w - 0.5, high, d - 0.7]);
    // 계단과 기둥
    s.box(w + 0.35, 0.16, d + 0.35, marble, 0, 0.08, 0); s.steps(2.6, 2, marble);
    const flutes = matte(pixelTexture(paint(48, 24, (ctx) => { for (let x = 0; x < 48; x++) { ctx.fillStyle = ["#f0e6d4", "#ddd0bd", "#c8b9a8", "#ddd0bd"][x % 4]!; ctx.fillRect(x, 0, 1, 24); } })));
    for (const x of [-2.2, -1.15, 1.15, 2.2]) for (const z of [d / 2 - 0.12]) { s.drum(0.21, 0.25, high - 0.5, flutes, x, high / 2 + 0.05, z, undefined, 14); s.box(0.62, 0.2, 0.62, marble, x, 0.26, z); s.box(0.6, 0.16, 0.6, gold, x, high - 0.18, z); }
    s.box(w + 0.3, 0.5, d + 0.3, marble, 0, high + 0.15, 0); s.box(w + 0.36, 0.09, d + 0.36, gold, 0, high + 0.38, 0);
    s.plate(w - 0.3, 0.36, (ctx, _, W, H) => { for (let x = 8; x < W - 4; x += 12) star(ctx, x, 1 + (H - 7) / 2, 1, "#b07a35"); }, 0, high + 0.14, d / 2 + 0.16);
    // 박공에 새긴 우승컵과 월계수
    const rise = 1.15; s.gable(s.tiles(["#8b9cc0", "#5f7298", "#414f78"]), high + 0.42, w + 0.7, d + 0.6, rise, marble);
    s.plate(w + 0.3, rise, (ctx, g, W, H) => { for (let y = 0; y < H; y++) { const n = Math.round(((W / 2) * y) / H); ctx.fillStyle = y % 5 ? "#46598a" : "#506498"; ctx.fillRect(W / 2 - n, y, n * 2, 1); } icon(ctx, "hall", W / 2 - 12, H - 25, 2, "#ffe3a0", "#e0b055"); icon(g, "hall", W / 2 - 12, H - 25, 2, "#a87838", "#8a5a28"); for (const f of [-1, 1]) for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? "#e0b055" : "#fbe3a0"; ctx.fillRect(W / 2 + f * (18 + i * 3) - 1, H - 6 - Math.round(Math.sin(i / 2) * 3), 3, 2); ctx.fillRect(W / 2 + f * (19 + i * 3), H - 9 - Math.round(Math.sin(i / 2) * 3), 1, 3); } }, 0, high + 0.42 + rise / 2 - 0.02, d / 2 + 0.2);
    // 시계가 달린 탑과 금빛 돔
    const base = high + 1.15; s.box(2, 1.9, 2, marble, 0, base + 0.6, -0.3); s.box(2.24, 0.18, 2.24, gold, 0, base + 1.6, -0.3);
    s.plate(1.6, 1.6, (ctx, g, W) => { const c = W / 2; disc(ctx, c, c, 18, "#6f4629"); disc(ctx, c, c, 17, GOLD[1]); disc(ctx, c, c, 14, "#4a3438"); disc(ctx, c, c, 13, "#fff0c8"); disc(g, c, c, 13, "#b8803c"); ctx.fillStyle = "#4a3438"; for (const [x, y] of [[0, -11], [0, 9], [-11, 0], [9, 0]] as const) ctx.fillRect(c + x - (x ? 0 : 1), c + y - (y ? 0 : 1), 2, 2); ctx.fillRect(c - 1, c - 8, 2, 9); ctx.fillRect(c, c - 1, 7, 2); }, 0, base + 0.95, 0.74);
    s.drum(0.98, 1.05, 0.3, marble, 0, base + 1.8, -0.3); s.put(new THREE.SphereGeometry(1, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), gold, 0, base + 1.94, -0.3); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; s.box(0.09, 0.3, 0.09, darkWood, Math.cos(a) * 1, base + 1.8, -0.3 + Math.sin(a) * 1); }
    s.drum(0.16, 0.22, 0.34, marble, 0, base + 3.05, -0.3); s.plate(0.9, 0.9, (ctx, g, W) => { star(ctx, (W - 15) / 2, 3, 3, "#ffe3a0"); star(g, (W - 15) / 2, 3, 3, "#a87838"); }, 0, base + 3.6, -0.3);
    for (const x of [-1.68, 1.68]) s.plate(0.56, 1.9, (ctx, _, W, H) => { ctx.fillStyle = "#3f5688"; ctx.fillRect(0, 0, W, H - 6); for (let i = 0; i < W; i++) ctx.fillRect(i, H - 6, 1, 6 - Math.abs(i - W / 2)); ctx.fillStyle = "#5a74aa"; ctx.fillRect(0, 0, 1, H - 6); trim(ctx, 0, 0, W, 3); star(ctx, W / 2 - 5, 14, 2, "#ffe3a0"); ctx.fillStyle = GOLD[1]; ctx.fillRect(2, H - 12, W - 4, 1); }, x, 2.05, d / 2 + 0.16);
  }

  { // 도감 서고: 책을 쌓은 기둥과 펼친 책 처마, 망원경이 나온 청동 돔.
    const s = build("collection"), { w, h, d } = s, spines = ["#8f4a44", "#4f7a5e", "#c08a45", "#4a6288", "#7a5478", "#a85f48"] as const, covers = spines.map((c) => flat(c)), page = flat("#efe0c0");
    s.body({ kind: "stone", colors: ["#c5cbb2", "#a4ad94", "#838d7c", "#69735f"] }, (ctx, g, W, H) => {
      const books = (seed: string) => (c: Ctx, ink: (color: string) => string) => { const r = createRandom(seed); for (let y = 24; y < H - 14; y += 11) { for (let x = 6; x < W; x += 3) { const tall = 6 + r.int(3); c.fillStyle = ink(spines[r.int(6)]!); if (r.int(6)) c.fillRect(x, y + 9 - tall, 2, tall); } c.fillStyle = ink("#5a3a34"); c.fillRect(0, y + 9, W, 2); } };
      pane(ctx, g, 14, 20, 17, 40, { arch: true, frame: "#6b4a38", bars: [1, 1], inside: books("a") }); pane(ctx, g, W - 31, 20, 17, 40, { arch: true, frame: "#6b4a38", bars: [1, 1], inside: books("b") });
      door(ctx, g, W / 2, H, 18, 34, "#5a7a56", { arch: true, frame: "#6b4a38" });
    });
    // 모서리마다 책이 기둥처럼 쌓였다.
    const r = createRandom("stack"); for (const x of [-1, 1]) { let y = 0.06; for (let i = 0; y < h - 0.2; i++) { const t = 0.2 + r.int(3) * 0.06, W = 0.6 + r.int(3) * 0.05; const turn = (r.int(5) - 2) * 0.06, cover = covers[(i * 2 + (x > 0 ? 1 : 0)) % 6]!; s.box(W, t, 0.56, cover, x * (w / 2 - 0.12), y + t / 2, d / 2 - 0.04).rotation.y = turn; s.box(W - 0.08, t - 0.08, 0.57, page, x * (w / 2 - 0.12), y + t / 2, d / 2 - 0.03).rotation.y = turn; y += t; } }
    // 문 위에 펼쳐 엎은 책
    for (const f of [-1, 1]) { const cover = s.box(0.98, 0.07, 0.95, covers[0]!, f * 0.45, 2.08, d / 2 + 0.32), sheet = s.box(0.9, 0.08, 0.88, page, f * 0.43, 2.02, d / 2 + 0.34); cover.rotation.z = sheet.rotation.z = -f * 0.42; } s.box(0.14, 0.12, 0.98, gold, 0, 2.28, d / 2 + 0.32);
    s.box(w + 0.4, 0.22, d + 0.4, grain(["#d8cfb4", "#c2b99f", "#e8e0c6"]), 0, h + 0.06, 0); s.hip(s.tiles(["#93a878", "#6d8560", "#4a6048"]), h + 0.16, [w + 0.3, d + 0.3], [2.5, 2.3], 0.65);
    const patina = paint(96, 48, (ctx) => { const rr = createRandom("dome"); ctx.fillStyle = "#6fa394"; ctx.fillRect(0, 0, 96, 48); for (let i = 0; i < 300; i++) { ctx.fillStyle = ["#83b6a4", "#5c8c80", "#79ab9b", "#a5784c"][rr.int(24) ? rr.int(3) : 3]!; ctx.fillRect(rr.int(96), rr.int(48), 2 + rr.int(3), 1); } for (let x = 0; x < 96; x += 8) { ctx.fillStyle = "#4a756c"; ctx.fillRect(x, 0, 1, 48); ctx.fillStyle = "#96c6b2"; ctx.fillRect(x + 1, 0, 1, 48); } });
    const y = h + 0.8; s.drum(1.25, 1.3, 0.55, marble, 0, y + 0.24, 0); s.drum(1.34, 1.34, 0.1, gold, 0, y + 0.52, 0); s.put(new THREE.SphereGeometry(1.24, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), matte(pixelTexture(patina)), 0, y + 0.55, 0);
    s.box(0.44, 0.9, 0.5, flat("#2c2438"), 0.42, y + 1.15, 0.82).rotation.set(-0.55, 0.42, 0); s.rod([0.3, y + 1, 0.6], [1, y + 1.85, 1.8], 0.17, gold); s.rod([0.92, y + 1.75, 1.66], [1.06, y + 1.92, 1.9], 0.23, darkWood); s.ball(0.12, gold, 0, y + 1.86, 0);
    // 지붕에 사는 새끼 고양이 셋
    for (const [x, tone, kind] of [[-1.55, "#e0a060", 0], [-1.12, "#4a4050", 1], [1.62, "#efe0c8", 2]] as const) s.plate(0.5, 0.5, (ctx) => { ctx.fillStyle = tone; ctx.fillRect(3, 5, 6, 7); ctx.fillRect(2, 1, 8, 6); ctx.fillRect(2, 0, 2, 2); ctx.fillRect(8, 0, 2, 2); ctx.fillRect(kind === 1 ? 0 : 9, 8, 3, 2); ctx.fillStyle = kind === 1 ? "#ffd070" : "#3a2838"; ctx.fillRect(4, 3, 1, 2); ctx.fillRect(7, 3, 1, 2); }, x, h + 0.42, d / 2 + 0.16);
    s.steps(1.2, 1);
  }

  { // 상점: 물건이 넘치는 잡화점. 앞으로 가파른 박공을 세우고 문 앞에 짐을 내놓았다.
    const s = build("shop"), { w, h, d } = s, timber = "#6b4236", plaster: WallStyle = { kind: "plaster", colors: ["#f8e8c4", "#ead2a0", "#cfb07c", "#cfb07c"], timber };
    s.body({ ...plaster, timber: undefined }, (ctx, g, W, H) => {
      ctx.fillStyle = timber; for (const x of [0, W - 5]) ctx.fillRect(x, 0, 5, H); ctx.fillRect(0, 0, W, 5); ctx.fillRect(0, 20, W, 4); ctx.fillStyle = "rgba(255,220,170,.25)"; ctx.fillRect(0, 0, W, 1); ctx.fillRect(0, 20, W, 1);
      const goods = (x: number, seed: string) => (c: Ctx, ink: (color: string) => string) => { const r = createRandom(seed); for (const [i, y] of [39, 52, 64].entries()) { c.fillStyle = ink("#6b4236"); c.fillRect(x, y, 34, 2); for (let k = 0; k < 4; k++) { const X = x + 2 + k * 8, tone = ["#b8493f", "#4a6596", "#5f8562", "#8a5a86", "#dd9f45"][r.int(5)]!; c.fillStyle = ink(tone); if ((k + i) % 3 === 0) { c.fillRect(X, y - 6, 5, 6); c.fillRect(X + 1, y - 8, 3, 2); } else if ((k + i) % 3 === 1) { c.fillRect(X, y - 3, 7, 3); c.fillRect(X + 1, y - 6, 4, 3); } else { c.fillRect(X, y - 7, 6, 7); c.fillStyle = ink("#f3e4c4"); c.fillRect(X + 2, y - 7, 2, 7); } } } };
      pane(ctx, g, 9, 30, 34, 36, { frame: "#5f8562", bars: [1, 1], inside: goods(9, "a") }); pane(ctx, g, W - 43, 30, 34, 36, { frame: "#5f8562", bars: [1, 1], inside: goods(W - 43, "b") });
      door(ctx, g, W / 2, H, 20, 42, "#5f8562", { frame: timber, glass: 0.5 });
    });
    const rise = 2.15; s.gable(s.tiles(["#d2805e", "#b05a48", "#7f3d3c"]), h - 0.06, w + 0.75, d + 0.7, rise, wood);
    for (const f of [1, -1]) s.plate(w, rise * 0.88, (ctx, g, W, H) => {
      const cloth = paint(W, H, (c) => { drawWall(c, W, H + 12, { ...plaster, timber: undefined }, createRandom("gable")); }); ctx.drawImage(cloth, 0, 0); ctx.fillStyle = timber; for (const x of [W * 0.26, W * 0.74 - 4]) ctx.fillRect(Math.round(x), 0, 4, H); ctx.fillRect(0, H - 5, W, 5);
      // 동전 모양의 둥근 창
      disc(ctx, W / 2, H - 21, 14, "#5a3630"); disc(ctx, W / 2, H - 21, 13, GOLD[1]); disc(ctx, W / 2, H - 21, 10, "#ffd486"); disc(g, W / 2, H - 21, 10, "#e8964a"); star(ctx, W / 2 - 5, H - 26, 2, "#b06a30");
      for (let y = 0; y < H; y++) { const n = Math.round(((W / 2) * y) / H); ctx.clearRect(0, y, W / 2 - n, 1); ctx.clearRect(W / 2 + n, y, W / 2 - n, 1); }
    }, 0, h + rise * 0.44, f * (d / 2 + 0.02));
    s.awning("#f5e6c4", "#b9574b", w - 0.1, 2.3, 0, 1.05);
    s.box(0.62, 1.7, 0.62, grain(["#a9705c", "#8f5a4e", "#bd8469"]), -1.45, h + 1.5, -0.7); s.box(0.78, 0.16, 0.78, stone, -1.45, h + 2.4, -0.7); s.drum(0.12, 0.14, 0.3, clay.red, -1.45, h + 2.6, -0.7);
    // 문 앞의 술통, 과일 상자, 자루
    s.drum(0.27, 0.24, 0.62, wood, 2.35, 0.31, d / 2 + 0.05); s.drum(0.29, 0.29, 0.05, iron, 2.35, 0.44, d / 2 + 0.05); for (const [x, m, n] of [[-1.95, clay.red, 0], [-1.35, clay.amber, 1]] as const) { s.box(0.54, 0.32, 0.42, wood, x, 0.2, d / 2 + 0.12).rotation.x = 0.2; for (let i = 0; i < 6; i++) s.ball(0.095, m, x - 0.16 + (i % 3) * 0.16, 0.38 + n * 0.01, d / 2 + 0.04 + Math.floor(i / 3) * 0.16); } s.ball(0.27, grain(["#d8bd8c", "#c4a675", "#e6cf9f"]), 1.65, 0.22, d / 2 + 0.1);
    // 처마 끝에 매단 가방 간판
    s.rod([w / 2 - 0.1, 2.95, d / 2 + 0.1], [w / 2 + 1.2, 2.95, d / 2 + 0.1], 0.04, iron); s.plate(0.86, 0.86, (ctx, _, W) => { disc(ctx, W / 2, W / 2, 10, "#5a3630"); disc(ctx, W / 2, W / 2, 9, "#f3e4c4"); icon(ctx, "shop", W / 2 - 6, W / 2 - 6, 1, "#7a4236", "#b9574b"); }, w / 2 + 0.78, 2.46, d / 2 + 0.1);
    s.steps(1.4, 1);
  }

  { // 뽑기: 집채만 한 뽑기 기계. 유리 돔에 알이 가득하고, 문 위에 돌리는 손잡이가 달렸다.
    const s = build("boxes"), { h } = s, R = 1.62, plum = grain(["#7c4a72", "#6c3f66", "#8d5880"]);
    const wrap = skinOf("#7c4a72", "#935f86", "#5a3356"); s.drum(R, R + 0.12, 2.3, wrap, 0, 1.25, 0, undefined, 26); s.drum(R + 0.24, R + 0.3, 0.3, plum, 0, 0.15, 0, undefined, 26); s.drum(R + 0.14, R + 0.14, 0.22, gold, 0, 2.42, 0, undefined, 26); s.drum(R + 0.05, R + 0.16, 0.18, plum, 0, 2.6, 0, undefined, 26);
    const front = R + 0.24; s.box(1.9, 2.3, 0.5, plum, 0, 1.15, front - 0.24);
    s.plate(1.9, 2.3, (ctx, g, W, H) => { ctx.fillStyle = "#8d5880"; ctx.fillRect(0, 0, W, H); ctx.fillStyle = "#a6709a"; ctx.fillRect(0, 0, 2, H); ctx.fillRect(0, 0, W, 2); ctx.fillStyle = "#5a3356"; ctx.fillRect(W - 2, 0, 2, H); trim(ctx, 3, 3, W - 6, 2); door(ctx, g, W / 2, H, 18, 28, "#e0b055", { arch: true, frame: "#5a3356" }); ctx.fillStyle = "#f3e4c4"; for (const x of [4, W - 10]) { ctx.fillStyle = GOLD[1]; ctx.fillRect(x, 9, 6, 10); ctx.fillStyle = "#4a2946"; ctx.fillRect(x + 2, 11, 2, 6); } }, 0, 1.15, front + 0.02);
    const knob = moves(new THREE.Group()); knob.position.set(0, 1.86, front + 0.12); s.group.add(knob); const dial = s.drum(0.33, 0.33, 0.14, gold, 0, 0, 0, knob); dial.rotation.x = Math.PI / 2; s.box(0.54, 0.14, 0.14, clay.cream, 0, 0, 0.12, knob); s.ball(0.1, clay.red, 0, 0, 0.2, knob); turning.push((t) => { const beat = t % 6; knob.rotation.z = -Math.PI * 2 * (Math.floor(Math.min(1, beat / 1.2) * 8) / 8); });
    // 유리 돔 안의 알. 반은 색, 반은 뽀얀 빛이다.
    const y = h + 0.75, G = 1.52, r = createRandom("capsules"), tones = [clay.red, clay.amber, clay.blue, clay.green, clay.rose, clay.sky, clay.plum], pearl = flat("#f6ecd8");
    for (let row = 0; row < 4; row++) for (let i = 0, n = 13 - row; i < n; i++) { const a = (i / n) * Math.PI * 2 + row * 0.4, Y = -0.86 + row * 0.4, reach = Math.sqrt(Math.max(0.1, (G - 0.34) ** 2 - Y * Y)) - r.next() * 0.12, X = Math.cos(a) * reach, Z = Math.sin(a) * reach; for (const [part, m] of [[0, tones[r.int(7)]!], [1, pearl]] as const) { const half = s.put(new THREE.SphereGeometry(0.27, 10, 6, 0, Math.PI * 2, part ? Math.PI / 2 : 0, Math.PI / 2), m, X, y + Y, Z); half.rotation.set(a, 0, row); } }
    s.drum(1.2, 0.9, 0.9, pearl, 0, y - 0.7, 0); s.ball(0.3, glowing("#ffe9b8", "#ffb45a", 1.2), 0, y + 0.86, 0);
    const glass = s.put(new THREE.SphereGeometry(G, 24, 16), new THREE.MeshStandardMaterial({ color: "#d8ecf0", transparent: true, opacity: 0.17, roughness: 0.08, metalness: 0.1, depthWrite: false }), 0, y, 0); glass.castShadow = false;
    s.plate(0.5, 0.9, (ctx, g) => { for (const [c, tone] of [[ctx, "#fbffff"], [g, "#8a9090"]] as const) { c.fillStyle = tone; for (const [x, Y, H] of [[5, 0, 3], [3, 3, 4], [2, 7, 7], [1, 16, 3]] as const) c.fillRect(x, Y, 2, H); } }, -0.92, y + 0.5, 1.16).rotation.y = -0.6;
    s.drum(0.5, 0.78, 0.26, gold, 0, y + G - 0.02, 0); s.drum(0.26, 0.4, 0.24, plum, 0, y + G + 0.2, 0); s.plate(1.2, 1.2, (ctx, g, W) => { star(ctx, (W - 20) / 2, 4, 4, "#ffe3a0"); star(g, (W - 20) / 2, 4, 4, "#c08a40"); }, 0, y + G + 0.82, 0);
    for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; s.box(0.12, 0.12, 0.12, bulb, Math.cos(a) * (R + 0.17), 2.44, Math.sin(a) * (R + 0.17)); }
    s.box(1.6, 0.12, 0.3, stone, 0, 0.06, front + 0.14);
  }
  /** 원통에 두르는 세로 줄무늬 벽 */
  function skinOf(main: string, light: string, shade: string) { return matte(pixelTexture(paint(240, 48, (ctx) => { const r = createRandom(main); ctx.fillStyle = main; ctx.fillRect(0, 0, 240, 48); for (let i = 0; i < 500; i++) { ctx.fillStyle = i % 2 ? light : shade; ctx.globalAlpha = 0.35; ctx.fillRect(r.int(240), r.int(48), 3, 1); } ctx.globalAlpha = 1; for (let x = 0; x < 240; x += 20) { ctx.fillStyle = shade; ctx.fillRect(x, 0, 2, 48); ctx.fillStyle = light; ctx.fillRect(x + 2, 0, 1, 48); ctx.fillStyle = GOLD[1]; ctx.fillRect(x + 9, 20, 4, 4); ctx.fillRect(x + 10, 18, 2, 8); } }))); }

  { // 스도쿠: 계단 박공의 학당. 앞면이 통째로 아홉 칸 숫자판이고, 옆에 연필이 첨탑처럼 서 있다.
    const s = build("sudoku"), { w, h, d } = s, brick: WallStyle = { kind: "brick", colors: ["#c28c68", "#a56f54", "#875548", "#65403c"] }, tall = h + 2.1;
    s.body(brick, () => {}); s.gable(s.tiles(["#a08468", "#7f644f", "#59443c"]), h, w + 0.1, d + 0.2, 1.7, darkWood, -0.1);
    const outline = (W: number, y: number) => Math.min(W / 2, 22 + Math.floor(y / 12) * 11);
    s.box(w, h, 0.2, grain(["#a56f54", "#95624c", "#b47c5e"]), 0, h / 2, d / 2 + 0.02);
    s.plate(w, tall, (ctx, g, W, H) => {
      drawWall(ctx, W, H, brick, createRandom("sudoku-front"));
      const S = 20, x0 = W / 2 - 33, y0 = 22; ctx.fillStyle = "#4a3038"; ctx.fillRect(x0 - 6, y0 - 6, 78, 78); trim(ctx, x0 - 5, y0 - 5, 76, 76); ctx.fillStyle = "#4a3038"; ctx.fillRect(x0 - 2, y0 - 2, 70, 70);
      // 불 꺼진 칸이 아직 채우지 못한 칸이다.
      [5, 3, 0, 6, 0, 1, 0, 9, 8].forEach((n, i) => { const x = x0 + (i % 3) * 23, y = y0 + Math.floor(i / 3) * 23; for (const [c, on, off, ink] of [[ctx, "#ffdc92", "#5a5470", "#5a3440"], [g, "#f0a050", "#000", "#2a1008"]] as const) { c.fillStyle = n ? on : off; c.fillRect(x, y, S, S); if (n) { c.fillStyle = c === ctx ? "#f7b562" : "#c87838"; c.fillRect(x, y + 13, S, 7); digit(c, NUMBERS[n]!, x + 6, y + 3, 3, ink); } else if (c === ctx) { c.fillStyle = "#6c6684"; c.fillRect(x, y, S, 6); } } });
      for (const x of [9, W - 23]) pane(ctx, g, x, H - 40, 14, 22, { arch: true, frame: "#d8c3a0" }); door(ctx, g, W / 2, H, 24, 32, "#5d4a72", { arch: true, double: true, frame: "#d8c3a0" });
      for (let y = 0; y < H; y++) { const n = Math.round(outline(W, y)); if (n >= W / 2) continue; const edge = y % 12 < 3; if (edge) { ctx.fillStyle = "#d8c3a0"; ctx.fillRect(W / 2 - n, y, 11, 1); ctx.fillRect(W / 2 + n - 11, y, 11, 1); } ctx.clearRect(0, y, W / 2 - n, 1); ctx.clearRect(W / 2 + n, y, W / 2 - n, 1); }
      ctx.fillStyle = "#d8c3a0"; ctx.fillRect(W / 2 - 22, 0, 44, 3);
    }, 0, tall / 2, d / 2 + 0.14);
    // 연필 첨탑
    const X = -w / 2 + 0.42, Z = -0.1, lead = h - 0.2; s.drum(0.34, 0.34, 2.9, flat("#e0a83f"), X, lead + 1.45, Z, undefined, 6); s.drum(0.36, 0.36, 0.26, stone, X, lead + 0.7, Z, undefined, 12); s.drum(0.1, 0.34, 0.62, flat("#efd3a4"), X, lead + 3.2, Z, undefined, 6); s.drum(0.005, 0.1, 0.2, iron, X, lead + 3.6, Z, undefined, 6);
    s.steps(1.6, 1);
  }

  { // 타자 게임: 타자기 집. 글쇠가 처마이고, 지붕의 굴대에서 종이가 올라온다.
    const s = build("typing"), { w, h, d } = s, teal = grain(["#4f7f88", "#447079", "#5d9098"]), deep = grain(["#35565f", "#2e4b55", "#3f646d"]);
    s.body({ kind: "plaster", colors: ["#6b9ea4", "#548890", "#42707a", "#42707a"] }, (ctx, g, W, H) => { trim(ctx, 0, 0, W, 3); ctx.fillStyle = "#35565f"; for (const x of [0, W - 5]) ctx.fillRect(x, 3, 5, H); for (const x of [11, W - 31]) pane(ctx, g, x, 32, 20, 24, { frame: "#d8c3a0", bars: [2, 2] }); door(ctx, g, W / 2, H, 18, 34, "#c9784c", { frame: "#d8c3a0" }); });
    for (const f of [-1, 1]) s.box(0.3, h + 0.5, d + 0.3, deep, f * (w / 2 + 0.04), (h + 0.5) / 2, 0);
    // 둥근 글쇠를 얹은 비스듬한 처마
    const deck = new THREE.Group(); deck.position.set(0, 2.34, d / 2 + 0.38); deck.rotation.x = 0.5; s.group.add(deck); s.box(w + 0.1, 0.16, 1.35, deep, 0, 0, 0, deck);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 9 - r; i++) { const x = (i - (8 - r) / 2) * 0.4, z = -0.4 + r * 0.38, key = (i * 3 + r) % 7 === 0 ? clay.red : clay.cream; s.drum(0.05, 0.05, 0.16, iron, x, 0.14, z, deck, 6); s.drum(0.155, 0.155, 0.07, key, x, 0.24, z, deck, 12); s.drum(0.17, 0.17, 0.03, gold, x, 0.2, z, deck, 12); }
    // 계단처럼 오른 몸통, 굴대, 종이
    s.box(w + 0.2, 0.5, d - 0.3, teal, 0, h + 0.22, -0.2); s.box(w - 0.5, 0.5, d - 1.1, teal, 0, h + 0.68, -0.4); s.box(w - 0.46, 0.08, d - 1.06, gold, 0, h + 0.92, -0.4);
    const roller = s.rod([-w / 2 - 0.12, h + 1.3, -0.5], [w / 2 + 0.12, h + 1.3, -0.5], 0.36, iron); roller.castShadow = true; for (const f of [-1, 1]) { s.rod([f * (w / 2 + 0.1), h + 1.3, -0.5], [f * (w / 2 + 0.42), h + 1.3, -0.5], 0.27, gold); s.box(0.16, 0.7, 0.5, deep, f * (w / 2 - 0.18), h + 1.12, -0.5); }
    const paper = matte(pixelTexture(paint(64, 60, (ctx) => { const r = createRandom("letter"); ctx.fillStyle = "#f6ead0"; ctx.fillRect(0, 0, 64, 60); ctx.fillStyle = "#e2d0ac"; ctx.fillRect(0, 0, 64, 1); ctx.fillRect(63, 0, 1, 60); ctx.fillStyle = "#b8493f"; ctx.fillRect(8, 6, 26, 3); ctx.fillStyle = "#6a5a66"; for (let y = 14; y < 54; y += 5) for (let x = 8; x < (y > 46 ? 30 : 56); ) { const n = 3 + r.int(8); ctx.fillRect(x, y, Math.min(n, 56 - x), 2); x += n + 2; } })), { side: THREE.DoubleSide });
    s.surface((u, v) => [(u - 0.5) * 2.7, h + 1.3 + v * 2.05, -0.12 - Math.sin(v * 1.7) * 0.5 + v * v * 0.2], 4, 2, paper, 0, 0, 0, 1, 8).geometry.setAttribute("uv", new THREE.Float32BufferAttribute(Array.from({ length: 18 }, (_, i) => [i % 2, Math.floor(i / 2) / 8]).flat(), 2));
    s.steps(1.2, 1);
  }

  { // 숫자 맞히기: 점술가의 둥근 탑. 끝이 굽은 별 고깔을 쓰고, 창에는 물음표가 떠 있다.
    const s = build("number-guess"), { h, d } = s, R = 1.42, rock = matte(pixelTexture(paint(216, 84, (ctx) => { drawWall(ctx, 216, 84, { kind: "stone", colors: ["#c4b6c0", "#a596a6", "#85788e", "#685d76"] }, createRandom("seer")); })));
    s.drum(R, R + 0.14, h + 1.3, rock, 0, (h + 1.3) / 2, 0, undefined, 24); s.drum(R + 0.2, R + 0.26, 0.2, stone, 0, 0.1, 0, undefined, 24);
    // 숫자를 두른 금빛 띠
    const ring = matte(pixelTexture(paint(216, 14, (ctx) => { ctx.fillStyle = "#4a3560"; ctx.fillRect(0, 0, 216, 14); trim(ctx, 0, 0, 216, 2); trim(ctx, 0, 12, 216, 2); for (let i = 0; i < 18; i++) digit(ctx, NUMBERS[(i * 7 + 3) % 10]!, 4 + i * 12, 3, 1.6, "#ffe3a0"); }))); s.drum(R + 0.1, R + 0.1, 0.56, ring, 0, 2.32, 0, undefined, 24);
    const f = R + 0.08; s.box(1.3, 2, 0.5, stone, 0, 1, f - 0.2); s.plate(1.3, 2, (ctx, g, W, H) => { drawWall(ctx, W, H, { kind: "stone", colors: ["#d4c8cc", "#b6a8b4", "#94879c", "#75697f"] }, createRandom("porch")); door(ctx, g, W / 2, H, 18, 34, "#6a4b8c", { arch: true, frame: GOLD[2], glass: 0.3 }); }, 0, 1, f + 0.07);
    s.plate(1.4, 1.4, (ctx, g, W) => { const c = W / 2; disc(ctx, c, c, 16, "#4a3560"); disc(ctx, c, c, 15, GOLD[1]); disc(ctx, c, c, 12, "#ffdc92"); disc(g, c, c, 12, "#e8964a"); for (const x of [ctx, g]) digit(x, QUESTION, c - 6, c - 9, 4, x === g ? "#2a1008" : "#6a4b8c"); }, 0, 3.36, R + 0.1);
    // 굽은 고깔
    const night = paint(96, 96, (ctx) => { const r = createRandom("hat"); ctx.fillStyle = "#584488"; ctx.fillRect(0, 0, 96, 96); for (let i = 0; i < 700; i++) { ctx.fillStyle = ["#67529a", "#4a3874", "#5f4a90"][r.int(3)]!; ctx.fillRect(r.int(96), r.int(96), 3, 1); } for (let i = 0; i < 9; i++) star(ctx, 6 + (i % 3) * 32 + (Math.floor(i / 3) % 2) * 14, 8 + Math.floor(i / 3) * 32, i % 2 ? 2 : 1, "#ffe3a0"); }), map = pixelTexture(night); map.wrapS = map.wrapT = THREE.RepeatWrapping;
    const lean = (v: number) => 0.75 * v ** 3; s.surface((u, v) => { const a = u * Math.PI * 2, rr = (R + 0.5) * (1 - v) ** 1.15 + 0.03; return [Math.sin(a) * rr + lean(v), 2.9 * v - (v > 0.8 ? (v - 0.8) * 1.4 : 0), Math.cos(a) * rr]; }, 8, 6, matte(map, { side: THREE.DoubleSide }), 0, h + 1.25, 0, 24, 14); s.drum(R + 0.52, R + 0.46, 0.14, gold, 0, h + 1.25, 0, undefined, 24);
    const tip: P3 = [0.75, h + 3.86, 0]; s.rod(tip, [tip[0] + 0.08, tip[1] - 0.3, 0.1], 0.02, gold); s.plate(0.9, 0.9, (ctx, g, W) => { star(ctx, (W - 15) / 2, 3, 3, "#ffe3a0"); star(g, (W - 15) / 2, 3, 3, "#d09848"); }, tip[0] + 0.12, tip[1] - 0.62, 0.5);
    // 문 앞의 수정 구슬
    const orb = glowing("#cbb8ee", "#8f6ad0", 0.8); for (const x of [-1.42, 1.42]) { s.drum(0.2, 0.3, 0.66, stone, x, 0.33, d / 2 - 0.25); s.drum(0.24, 0.2, 0.1, gold, x, 0.7, d / 2 - 0.25); s.ball(0.27, orb, x, 0.98, d / 2 - 0.25); }
    s.steps(1.1, 1);
  }

  { // 도박장: 금빛 돔을 얹은 극장. 지붕 한가운데에서 룰렛이 돌고, 양옆에 큰 카드가 펼쳐져 있다.
    const s = build("casino"), { w, h, d } = s, wine: WallStyle = { kind: "plaster", colors: ["#8d4654", "#743744", "#592a38", "#592a38"] }, column = grain(["#e6cf9c", "#d2b67e", "#f3e2b8"]);
    s.body(wine, (ctx, g, W, H) => {
      const drape = (x: number, wide: number) => (c: Ctx, ink: (color: string) => string) => { for (let y = 0; y < 60; y++) for (const f of [0, 1]) for (let i = 0, n = Math.max(3, Math.round(wide * 0.42 - y * 0.16)); i < n; i++) { c.fillStyle = i % 3 ? ink("#b04a4c") : ink("#7a2c38"); c.fillRect(f ? x + wide - 1 - i : x + i, 24 + y, 1, 1); } };
      for (const x of [15, W - 41]) { pane(ctx, g, x, 24, 26, 42, { arch: true, frame: GOLD[1], bars: [1, 1], inside: drape(x, 26) }); ctx.fillStyle = "#4a2230"; ctx.fillRect(x - 2, 72, 30, 5); }
      door(ctx, g, W / 2, H, 34, 52, "#8a343e", { arch: true, double: true, frame: GOLD[1], glass: 0.5 });
    }, [w - 0.2, h, d - 0.2]);
    for (const x of [-3.02, -1.02, 1.02, 3.02]) { s.drum(0.2, 0.22, h - 0.4, column, x, h / 2, d / 2 - 0.02, undefined, 12); s.box(0.56, 0.3, 0.56, marble, x, 0.15, d / 2 - 0.02); s.box(0.54, 0.18, 0.54, gold, x, h - 0.18, d / 2 - 0.02); }
    s.box(w + 0.3, 0.42, d + 0.3, column, 0, h + 0.14, 0); s.box(w + 0.42, 0.12, d + 0.42, gold, 0, h + 0.38, 0); s.box(w + 0.1, 0.5, 0.24, grain(["#743744", "#66303c", "#84414e"]), 0, h + 0.66, d / 2); s.box(w + 0.16, 0.1, 0.32, gold, 0, h + 0.94, d / 2); s.box(w - 0.1, 0.4, d - 0.2, grain(["#5a2f3e", "#4e2836", "#683848"]), 0, h + 0.5, -0.1);
    for (let i = 0; i < 24; i++) s.box(0.12, 0.12, 0.1, bulb, (i - 11.5) * 0.27, h + 0.14, d / 2 + 0.2);
    // 양파 모양의 돔 두 개
    const onion = new THREE.LatheGeometry([[0.62, 0], [0.78, 0.22], [0.8, 0.46], [0.62, 0.8], [0.32, 1.08], [0.1, 1.32], [0.02, 1.62]].map(([a, b]) => new THREE.Vector2(a, b)), 18), rib = matte(pixelTexture(paint(96, 24, (ctx) => { for (let x = 0; x < 96; x++) { ctx.fillStyle = [GOLD[2], GOLD[1], "#efcd80", GOLD[1], GOLD[1], "#c99a48"][x % 6]!; ctx.fillRect(x, 0, 1, 24); } })), { roughness: 0.5, metalness: 0.2 });
    for (const x of [-2.6, 2.6]) { s.drum(0.68, 0.74, 1.1, matte(pixelTexture(paint(96, 26, (ctx) => { drawWall(ctx, 96, 40, wine, createRandom("turret")); }))), x, h + 0.95, 0.5, undefined, 16); s.drum(0.86, 0.8, 0.16, gold, x, h + 1.52, 0.5, undefined, 16); s.plate(0.6, 0.8, (ctx, g, W, H) => pane(ctx, g, 4, 5, W - 8, H - 7, { arch: true, frame: GOLD[1], bars: [1, 1] }), x, h + 1.02, 1.24); s.put(onion.clone(), rib, x, h + 1.6, 0.5); s.ball(0.1, gold, x, h + 3.24, 0.5); }
    // 돌아가는 룰렛과 펼친 카드
    const map = pixelTexture(wheelFace()), wheel = moves(new THREE.Group()), Y = h + 1.95; wheel.position.set(0, Y, 0.55); s.group.add(wheel); const rim = s.drum(1.34, 1.34, 0.2, wood, 0, 0, -0.12, wheel, 28); rim.rotation.x = Math.PI / 2; s.put(new THREE.PlaneGeometry(2.8, 2.8), matte(map, { alphaTest: 0.5, emissive: "#ffffff", emissiveMap: map, emissiveIntensity: 0.3 }), 0, 0, 0.02, wheel); turning.push((t) => { wheel.rotation.z = -Math.floor(t * 10) * 0.03; });
    s.box(0.5, 1.6, 0.3, wood, 0, h + 1.1, 0.2); s.box(0.24, 0.36, 0.14, gold, 0, Y + 1.5, 0.62).rotation.z = Math.PI / 4;
    for (const [x, turn, pip, z] of [[-1.32, 0.55, 5, 0.12], [-0.56, 0.2, 8, 0.2], [0.56, -0.2, 3, 0.2], [1.32, -0.55, 10, 0.12]] as const) { const c = s.plate(0.92, 1.29, (ctx) => { ctx.fillStyle = GOLD[2]; ctx.fillRect(0, 0, 22, 31); card(ctx, 1, 1, pip, 20, 29); }, x, Y + 1.62 - Math.abs(x) * 0.42, z); c.rotation.z = turn; }
    s.awning("#f3dfa8", "#8a343e", 1.95, 2.55, 0, 0.9); s.steps(2, 2, marble); const red = s.box(1.1, 0.03, 0.62, flat("#a03a40"), 0, 0.27, d / 2 + 0.12); red.rotation.x = 0.05;
  }

  { // 대결장: 추녀가 날렵한 한옥. 붉은 기둥과 단청, 불 켜진 창호, 문 옆에는 큰북이 있다.
    const s = build("duel"), { w, h, d } = s, base = 0.42, pillar = grain(["#9a4a3c", "#8a3f35", "#ab5846"]), tall = h - base - 0.25;
    s.box(w + 0.4, base, d + 0.4, stone, 0, base / 2, 0); s.box(w + 0.5, 0.08, d + 0.5, marble, 0, base, 0); s.steps(1.7, 3);
    s.body({ kind: "plaster", colors: ["#f4e8cd", "#e4d3ae", "#cbb58c", "#cbb58c"] }, (ctx, g, W, H) => {
      const lattice = (x: number, wide: number) => { for (const [c, sheet, bar] of [[ctx, "#ffe6b0", "#6b4334"], [g, "#e89c50", "#1c0a08"]] as const) { c.fillStyle = c === g ? "#000" : "#5a352c"; c.fillRect(x - 3, 8, wide + 6, H - 8); for (const f of [0, 1]) { const X = x + f * (wide / 2 + 1), n = wide / 2 - 1; c.fillStyle = sheet; c.fillRect(X, 11, n, H - 18); c.fillStyle = bar; for (let i = 4; i < n; i += 4) c.fillRect(X + i, 11, 1, 32); for (let y = 4; y < 34; y += 4) c.fillRect(X, 11 + y, n, 1); c.fillRect(X, 43, n, 2); c.fillStyle = c === g ? "#5a3018" : "#d8b07a"; c.fillRect(X, 45, n, H - 52); } } };
      const third = W / 3; lattice(Math.round(third * 0.5) - 16, 32); lattice(W / 2 - 15, 30); lattice(Math.round(third * 2.5) - 16, 32); ctx.fillStyle = GOLD[1]; ctx.fillRect(W / 2 - 5, 38, 2, 3); ctx.fillRect(W / 2 + 3, 38, 2, 3);
    }, [w - 0.7, tall, d - 0.7], base);
    const beam = pixelTexture(dancheong(), [1.6, 1]), y = base + tall; for (const x of [-w / 2 + 0.2, -0.98, 0.98, w / 2 - 0.2]) { s.drum(0.17, 0.19, tall, pillar, x, base + tall / 2, d / 2 - 0.05, undefined, 12); s.drum(0.27, 0.3, 0.16, marble, x, base + 0.08, d / 2 - 0.05, undefined, 10); s.box(0.5, 0.18, 0.56, clay.green, x, y - 0.12, d / 2 - 0.02); }
    s.box(w + 0.1, 0.34, 0.3, matte(beam), 0, y + 0.02, d / 2 - 0.05); for (const f of [-1, 1]) s.box(0.3, 0.34, d - 0.1, matte(beam), f * (w / 2 - 0.1), y + 0.02, 0);
    // 서까래와 기와지붕
    for (let i = 0; i < 17; i++) s.box(0.13, 0.12, d + 1.5, i % 2 ? clay.green : pillar, (i - 8) * ((w + 0.6) / 17), y + 0.24, 0);
    s.hanok(y + 0.28, [w + 1.9, d + 2], w - 1.1, 1.75, 0.62, "ink");
    // 현판, 북, 청사초롱
    s.plate(1.5, 0.62, (ctx, _, cw, ch) => { ctx.fillStyle = "#2c2028"; ctx.fillRect(0, 0, cw, ch); trim(ctx, 1, 1, cw - 2, ch - 2); ctx.fillStyle = "#33403f"; ctx.fillRect(3, 3, cw - 6, ch - 6); icon(ctx, "duel", cw / 2 - 6, 2, 1, "#ffe9b4", "#ffb45a"); for (const x of [6, cw - 12]) star(ctx, x, 5, 1, "#ffe3a0"); }, 0, y - 0.34, d / 2 + 0.14).rotation.x = 0.12;
    for (const x of [-1.95, 1.95]) { s.rod([x, y + 0.1, d / 2 + 0.5], [x, y - 0.32, d / 2 + 0.5], 0.02, iron); s.drum(0.19, 0.19, 0.24, glowing("#c0483c", "#b8402c", 0.45), x, y - 0.44, d / 2 + 0.5, undefined, 10); s.drum(0.19, 0.19, 0.24, glowing("#4f74b0", "#3a62a8", 0.45), x, y - 0.68, d / 2 + 0.5, undefined, 10); for (const q of [-0.3, -0.82]) s.drum(0.14, 0.14, 0.05, gold, x, y + q, d / 2 + 0.5, undefined, 10); }
    const drum = s.drum(0.46, 0.46, 0.5, clay.red, w / 2 - 0.62, base + 0.62, d / 2 + 0.06); drum.rotation.x = Math.PI / 2; s.plate(0.92, 0.92, (ctx, _, cw) => { disc(ctx, cw / 2, cw / 2, 11, "#4a2c28"); disc(ctx, cw / 2, cw / 2, 10, "#fbf0d0"); icon(ctx, "duel", cw / 2 - 6, cw / 2 - 6, 1, "#6b3a34", "#b5463e"); }, w / 2 - 0.62, base + 0.62, d / 2 + 0.33);
  }

  { // 반응속도: 순찰 훈련 본부. 지붕의 큰 초시계가 돌고, 망루에서 경광등이 번갈아 켜진다.
    const s = build("reaction"), { w, h, d } = s, rock: WallStyle = { kind: "stone", colors: ["#d2ccc4", "#b3aeac", "#918f98", "#70707e"] };
    s.body(rock, (ctx, g, W, H) => {
      ctx.fillStyle = "#3d5488"; ctx.fillRect(0, 8, W, 11); ctx.fillStyle = "#5a74aa"; ctx.fillRect(0, 8, W, 1); trim(ctx, 0, 19, W, 2); for (let x = 6; x < W; x += 14) star(ctx, x, 11, 1, "#ffe3a0");
      for (const x of [13, W - 43]) { pane(ctx, g, x, 31, 30, 20, { frame: "#3d5488", bars: [3, 1] }); // 과녁
        ctx.fillStyle = "#4a5470"; ctx.fillRect(x - 2, 58, 34, 10); for (let i = 0; i < 34; i += 8) { ctx.fillStyle = "#e6b84e"; for (let k = 0; k < 8; k++) ctx.fillRect(x - 2 + i + Math.min(k, 7) / 2, 58 + k + 1, 4, 1); } }
      door(ctx, g, W / 2, H, 28, 42, "#3d5488", { double: true, frame: "#d8c3a0", glass: 0.45 });
    });
    const slate = s.tiles(["#7d92bd", "#546c98", "#394a74"]); s.box(w + 0.4, 0.18, d + 0.4, marble, 0, h + 0.04, 0); s.hip(slate, h + 0.12, [w + 0.6, d + 0.6], [w - 2, 0.9], 1.15);
    // 초시계
    const Y = h + 1.35, Z = d / 2 - 0.05, frame = s.drum(1.2, 1.2, 0.4, gold, 0.25, Y, Z, undefined, 28); frame.rotation.x = Math.PI / 2; s.drum(0.2, 0.2, 0.34, gold, 0.25, Y + 1.32, Z); s.drum(0.3, 0.3, 0.16, clay.red, 0.25, Y + 1.54, Z); for (const f of [-1, 1]) s.rod([0.25 + f * 0.85, Y + 0.85, Z], [0.25 + f * 1.05, Y + 1.05, Z], 0.12, gold);
    s.plate(2.1, 2.1, (ctx, g, W) => { const c = W / 2; disc(ctx, c, c, 25, "#4a3a44"); disc(ctx, c, c, 23, "#fbf1d8"); disc(g, c, c, 23, "#7a5630"); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, r = i % 3 ? 20 : 18; ctx.fillStyle = i % 3 ? "#8a7a80" : "#b8493f"; ctx.fillRect(Math.round(c + Math.sin(a) * r) - 1, Math.round(c - Math.cos(a) * r) - 1, i % 3 ? 2 : 3, i % 3 ? 2 : 3); } for (let y = -23; y < 0; y++) for (let x = 0; x < 23; x++) if (Math.hypot(x, y) < 15 && x < -y * 0.8) { ctx.fillStyle = "#f0c48a"; ctx.fillRect(c + x, c + y, 1, 1); } }, 0.25, Y, Z + 0.21);
    const hand = moves(new THREE.Group()); hand.position.set(0.25, Y, Z + 0.27); s.group.add(hand); s.box(0.09, 0.86, 0.05, clay.red, 0, 0.32, 0, hand); s.box(0.2, 0.2, 0.08, iron, 0, 0, 0, hand); turning.push((t) => { hand.rotation.z = -(Math.floor(t * 2) / 30) * Math.PI; });
    // 망루와 경광등
    const X = -w / 2 + 0.62; s.box(1.15, 2.5, 1.15, s.skin(1.15, 2.5, s.walls(rock, "tower", (ctx, g, W) => pane(ctx, g, W / 2 - 5, 12, 10, 14, { arch: true, frame: "#3d5488" }))), X, h + 1.05, 0.2); s.box(1.6, 0.16, 1.6, darkWood, X, h + 2.36, 0.2); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) s.box(0.1, 1, 0.1, darkWood, X + a * 0.7, h + 2.9, 0.2 + b * 0.7); for (const f of [-1, 1]) { s.box(1.5, 0.08, 0.06, wood, X, h + 2.8, 0.2 + f * 0.7); s.box(0.06, 0.08, 1.5, wood, X + f * 0.7, h + 2.8, 0.2); } s.hip(slate, h + 3.38, [1.95, 1.95], [0.1, 0.1], 0.7, { x: X, z: 0.2 });
    const lights = [glowing("#e8786a", "#e0483a"), glowing("#86a8e0", "#4a78d0")]; lights.forEach((m, i) => s.box(0.34, 0.26, 0.3, m, X - 0.19 + i * 0.38, h + 2.58, 0.75)); turning.push((t) => lights.forEach((m, i) => { m.emissiveIntensity = Math.floor(t * 1.4) % 2 === i ? 2 : 0.25; }));
    flag(s, w / 2 - 0.4, h + 0.3, -0.2, clay.blue, 1.9); s.awning("#f1e2c0", "#3d5488", 1.7, 2.16, 0, 0.75); s.steps(1.7, 1);
  }

  { // 윷놀이 정자: 대결장과 짝을 이루는 청기와 정자. 처마 아래로 등이 늘어선다.
    const s = stand("pavilion", 3), { w, h, d } = s, pillar = grain(["#9a4a3c", "#8a3f35", "#ab5846"]), beam = matte(pixelTexture(dancheong(), [1.6, 1]));
    s.box(w, 0.22, d, stone, 0, 0.11, 0); s.box(w - 0.1, 0.12, d - 0.1, wood, 0, 0.27, 0); s.box(1.6, 0.12, 0.3, stone, 0, 0.06, d / 2 + 0.12);
    for (const x of [-1, 1]) for (const z of [-1, 1]) { const X = x * (w / 2 - 0.4), Z = z * (d / 2 - 0.3); s.drum(0.16, 0.18, h - 0.3, pillar, X, 0.3 + (h - 0.3) / 2, Z, undefined, 12); s.drum(0.25, 0.28, 0.16, marble, X, 0.38, Z, undefined, 10); s.box(0.5, 0.18, 0.5, clay.green, X, h - 0.3, Z); }
    for (const f of [-1, 1]) { s.box(w - 0.4, 0.34, 0.26, beam, 0, h - 0.06, f * (d / 2 - 0.3)); s.box(0.26, 0.34, d - 0.4, beam, f * (w / 2 - 0.4), h - 0.06, 0); s.box(0.1, 0.1, d - 0.9, pillar, f * (w / 2 - 0.4), 0.95, 0); for (let i = 0; i < 5; i++) s.box(0.07, 0.6, 0.07, pillar, f * (w / 2 - 0.4), 0.62, (i - 2) * 0.36); }
    s.box(w - 0.9, 0.08, 0.1, pillar, 0, 0.95, -d / 2 + 0.3); for (let i = 0; i < 13; i++) s.box(0.07, 0.6, 0.07, pillar, (i - 6) * 0.4, 0.62, -d / 2 + 0.3);
    s.hanok(h + 0.1, [w + 1.7, d + 1.9], w - 1.8, 1.45, 0.55, "jade");
    // 가운데 놓인 윷판과 윷가락
    s.drum(0.86, 0.86, 0.1, wood, 0, 0.78, 0.1); s.drum(0.24, 0.36, 0.42, darkWood, 0, 0.54, 0.1, undefined, 10); const board = s.put(new THREE.CircleGeometry(0.8, 20), matte(pixelTexture(paint(38, 38, (ctx) => { ctx.fillStyle = "#e6c98f"; ctx.fillRect(0, 0, 38, 38); ctx.fillStyle = "#7a4a34"; for (let i = 0; i < 5; i++) { const q = 7 + i * 6; for (const [x, y] of [[q, 7], [q, 31], [7, q], [31, q], [q, q], [q, 38 - q]] as const) ctx.fillRect(x - 1, y - 1, 2, 2); } }))), 0, 0.84, 0.1); board.rotation.x = -Math.PI / 2;
    for (let i = 0; i < 5; i++) { const x = (i - 2) * 1.05, c = i % 2; s.rod([x, h - 0.1, d / 2 - 0.1], [x, h - 0.4, d / 2 - 0.1], 0.02, iron); s.drum(0.17, 0.17, 0.2, glowing(c ? "#4f74b0" : "#c0483c", c ? "#3a62a8" : "#b8402c", 0.5), x, h - 0.5, d / 2 - 0.1, undefined, 10); s.drum(0.17, 0.17, 0.2, glowing("#f0c070", "#e08a40", 0.8), x, h - 0.7, d / 2 - 0.1, undefined, 10); }
  }

  { // 텃밭의 풍차: 돌로 쌓은 밑동, 나무 난간, 비늘 지붕. 날개는 살마다 천을 댄다.
    const s = stand("windmill", 4.4), { h, d } = s, plaster = matte(pixelTexture(paint(192, 84, (ctx) => { drawWall(ctx, 192, 98, { kind: "plaster", colors: ["#f6ecd4", "#e6d6b6", "#cdb997", "#cdb997"] }, createRandom("mill")); for (let x = 0; x < 192; x += 24) { ctx.fillStyle = "#6b4236"; ctx.fillRect(x, 0, 4, 84); ctx.fillStyle = "#8a5a48"; ctx.fillRect(x, 0, 1, 84); } }))), rock = matte(pixelTexture(paint(216, 40, (ctx) => { drawWall(ctx, 216, 40, { kind: "stone", colors: ["#c9bdb0", "#aa9f98", "#8c8285", "#6c646e"] }, createRandom("foot")); })));
    s.drum(1.36, 1.56, 1.5, rock, 0, 0.75, 0, undefined, 16); s.drum(1.62, 1.62, 0.14, wood, 0, 1.55, 0, undefined, 16); s.drum(0.98, 1.3, h - 1.6, plaster, 0, 1.6 + (h - 1.6) / 2, 0, undefined, 8); s.drum(1.16, 1.1, 0.16, darkWood, 0, h, 0, undefined, 16);
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; s.box(0.07, 0.46, 0.07, wood, Math.sin(a) * 1.55, 1.85, Math.cos(a) * 1.55); } const rail = s.put(new THREE.TorusGeometry(1.55, 0.04, 6, 24), wood, 0, 2.08, 0); rail.rotation.x = Math.PI / 2;
    const cap = s.tiles(["#cd8262", "#ab5a49", "#7c3d40"]); s.surface((u, v) => { const a = u * Math.PI * 2, r = 1.35 * Math.cos((v * Math.PI) / 2) ** 0.8 + 0.02; return [Math.sin(a) * r, Math.sin((v * Math.PI) / 2) * 1.35, Math.cos(a) * r]; }, 8, 3, cap, 0, h + 0.06, 0, 16, 6); s.ball(0.14, gold, 0, h + 1.5, 0);
    s.plate(1.3, 1.5, (ctx, g, W, H) => { drawWall(ctx, W, H, { kind: "stone", colors: ["#d8cdbf", "#b9aea6", "#978d90", "#756d77"] }, createRandom("mill-door")); door(ctx, g, W / 2, H, 18, 31, "#8a5a3c", { arch: true, frame: "#6b4236", glass: 0.35 }); }, 0, 0.75, d / 2 + 0.04);
    s.plate(0.8, 0.9, (ctx, g, W, H) => pane(ctx, g, 4, 5, W - 8, H - 11, { arch: true, frame: "#6b4236" }), 0, 2.65, 1.26).rotation.x = -0.1;
    const wing = matte(pixelTexture(paint(20, 48, (ctx) => { ctx.fillStyle = "#f3e2c0"; ctx.fillRect(1, 1, 18, 46); ctx.fillStyle = "#e0c698"; for (let y = 0; y < 48; y += 6) ctx.fillRect(1, y + 3, 18, 3); ctx.fillStyle = "#c4694f"; ctx.fillRect(1, 1, 18, 5); ctx.fillStyle = "#6b4236"; for (let y = 0; y < 48; y += 9) ctx.fillRect(0, y, 20, 1); for (const x of [0, 9, 19]) ctx.fillRect(x, 0, 1, 48); ctx.fillRect(0, 47, 20, 1); })), { side: THREE.DoubleSide });
    const blades = moves(new THREE.Group()); blades.position.set(0, h - 0.1, 1.55); s.group.add(blades); s.rod([0, h - 0.1, 0.8], [0, h - 0.1, 1.6], 0.12, darkWood); s.ball(0.2, gold, 0, 0, 0.06, blades);
    for (let i = 0; i < 4; i++) { const arm = new THREE.Group(); arm.rotation.z = (i * Math.PI) / 2; blades.add(arm); s.box(0.12, 2.75, 0.1, darkWood, 0, 1.37, 0, arm); s.put(new THREE.PlaneGeometry(0.84, 2), wing, 0.46, 1.68, 0.02, arm); } turning.push((t) => { blades.rotation.z = t * 0.35; });
    for (const [x, z, r] of [[1.45, 1.05, 0.26], [1.72, 0.7, 0.22]] as const) s.ball(r, grain(["#d8bd8c", "#c4a675", "#e6cf9f"]), x, r - 0.03, z); s.drum(0.24, 0.2, 0.5, wood, -1.5, 0.25, 1);
  }

  { // 옛 광산: 바위산에 뚫린 갱도. 위에는 도르래 탑이 서 있고 바위틈에서 수정이 빛난다.
    const s = stand("cave", 3), r = createRandom("cave"), rock = matte(pixelTexture(speckled(["#867b83", "#6f6671", "#9b9094", "#5c5463"], 48, 5), [3, 2]), { flatShading: true }), moss = matte(pixelTexture(speckled(["#6f8a4c", "#5a7440", "#86a05a"], 48, 3)), { flatShading: true });
    /** 모서리를 어긋나게 깎은 바위 */
    const boulder = (x: number, y: number, z: number, W: number, H: number, D: number, material: Mat = rock) => { const geometry = new THREE.SphereGeometry(0.5, 9, 6), p = geometry.attributes.position!; for (let i = 0; i < p.count; i++) { const a = [p.getX(i), p.getY(i), p.getZ(i)] as const, k = 1 + Math.sin(a[0] * 9 + x * 5) * Math.cos(a[1] * 8 + z * 3) * 0.16 + Math.sin(a[2] * 11 + y) * 0.07; p.setXYZ(i, a[0] * k, a[1] * k, a[2] * k); } geometry.scale(W, H, D); geometry.computeVertexNormals(); s.put(geometry, material, x, y, z); };
    for (const [x, y, z, W, H, D] of [[-3.5, 1, 0, 4.2, 4.2, 4.4], [3.5, 1.1, -0.1, 4.2, 4.6, 4.4], [0, 3, -0.7, 6.6, 2.7, 3.6], [-1.9, 3.9, -1.2, 3.4, 2, 2.6], [2.2, 3.8, -1.3, 3, 1.8, 2.6], [-4.5, 0.5, 1.2, 1.9, 1.7, 1.7], [4.5, 0.5, 1.3, 1.8, 1.6, 1.6], [-2.35, 0.4, 1.95, 1.1, 1.2, 0.9], [2.4, 0.4, 1.95, 1.2, 1.2, 0.9], [0, 0.9, -1.8, 7, 4, 2]] as const) boulder(x, y, z, W, H, D);
    for (const [x, y, z, W, D] of [[-3.3, 2.86, 0, 2.6, 2.4], [3.5, 3.14, -0.1, 2.4, 2.3], [-1.9, 4.72, -1.2, 1.8, 1.4]] as const) boulder(x, y, z, W, 0.6, D, moss);
    s.plate(3.3, 2.6, (ctx, g, W, H) => { ctx.fillStyle = "#1a1420"; ctx.fillRect(0, 0, W, H); for (const [k, c] of [[8, "#241b28"], [16, "#2e2230"]] as const) { ctx.fillStyle = c; ctx.fillRect(k, k, W - k * 2, H - k); ctx.fillStyle = "#4a3034"; ctx.fillRect(k, k, 2, H); ctx.fillRect(W - k - 2, k, 2, H); ctx.fillRect(k, k, W - k * 2, 2); } for (const [c, a, b] of [[ctx, "#ffd486", "#8a5230"], [g, "#ffb860", "#5a2f18"]] as const) { disc(c, W / 2, 26, 8, b); disc(c, W / 2, 26, 3, a); } }, 0, 1.3, 1.1);
    for (const f of [-1, 1]) { const leg = s.box(0.34, 2.6, 0.34, wood, f * 1.52, 1.3, 2); leg.rotation.z = f * 0.06; s.box(0.44, 0.1, 0.44, iron, f * 1.5, 1.9, 2); s.rod([f * 1.5, 1.95, 2.1], [f * 1.5, 1.95, 2.42], 0.03, iron); s.box(0.24, 0.32, 0.24, bulb, f * 1.5, 1.72, 2.42); s.box(0.3, 0.06, 0.3, iron, f * 1.5, 1.92, 2.42); }
    s.box(3.8, 0.38, 0.42, wood, 0, 2.68, 2); s.plate(1.4, 0.72, (ctx, _, W, H) => { ctx.fillStyle = "#4d3436"; ctx.fillRect(0, 0, W, H); ctx.fillStyle = "#8a5a48"; ctx.fillRect(1, 1, W - 2, H - 2); ctx.fillStyle = "#a06c54"; ctx.fillRect(1, 1, W - 2, 1); ctx.fillStyle = "#f3e4c4"; for (let i = 0; i < 11; i++) { ctx.fillRect(11 + i, 3 + i, 2, 2); ctx.fillRect(W - 13 - i, 3 + i, 2, 2); } ctx.fillStyle = "#cfd4de"; ctx.fillRect(8, 3, 7, 2); ctx.fillRect(W - 15, 3, 7, 2); }, 0, 2.72, 2.24);
    // 도르래 탑
    const top = 6.4; for (const x of [-1, 1]) for (const z of [-1, 1]) s.rod([x * 1.05, 3.6, -0.7 + z * 0.8], [x * 0.35, top, -0.7 + z * 0.3], 0.09, darkWood); for (const [y, k] of [[4.5, 0.82], [5.5, 0.57]] as const) for (const f of [-1, 1]) { s.box(k * 2.1, 0.1, 0.1, wood, 0, y, -0.7 + f * k * 0.75); s.box(0.1, 0.1, k * 1.5, wood, f * k, y, -0.7); }
    s.rod([-0.95, 3.7, 0.12], [0.8, 4.5, -0.05], 0.05, wood); s.rod([0.95, 3.7, 0.12], [-0.8, 4.5, -0.05], 0.05, wood); s.hip(s.tiles(["#a65f4e", "#84483f", "#5a3336"]), top + 0.62, [1.7, 1.5], [0.7, 0.1], 0.5, { z: -0.7 }); for (const f of [-1, 1]) s.box(0.1, 0.7, 0.1, darkWood, f * 0.5, top + 0.3, -0.7);
    const pulley = moves(new THREE.Group()); pulley.position.set(0, top + 0.12, -0.3); s.group.add(pulley); s.put(new THREE.TorusGeometry(0.42, 0.07, 6, 18), iron, 0, 0, 0, pulley); for (let i = 0; i < 3; i++) s.box(0.8, 0.06, 0.06, iron, 0, 0, 0, pulley).rotation.z = (i * Math.PI) / 3; turning.push((t) => { pulley.rotation.z = -Math.floor(t * 8) * 0.06; }); s.rod([0.42, top + 0.1, -0.3], [0.42, 3.9, -0.3], 0.025, iron);
    // 바위틈의 수정
    const gems = [glowing("#9fc4e8", "#5a8fd0", 0.7), glowing("#c3a6e0", "#8a60c0", 0.7), glowing("#a9dcc4", "#58a888", 0.6)];
    for (const [x, y, z, k] of [[-4.5, 1.25, 1.5, 0], [4.55, 1.2, 1.55, 1], [-2.6, 3.3, 1.25, 1], [2.75, 3.5, 1.1, 2], [0.4, 4.35, 0.5, 0]] as const) for (let i = 0; i < 4; i++) { const tall = 0.4 + r.next() * 0.5, m = s.drum(0.02, 0.13, tall, gems[k]!, x + (i - 1.5) * 0.18, y + tall / 2 - 0.1, z + (i % 2) * 0.1, undefined, 5); m.rotation.z = -(i - 1.5) * 0.32; }
  }
  return (elapsed) => turning.forEach((turn) => turn(elapsed));
}
