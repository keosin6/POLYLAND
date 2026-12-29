import * as THREE from "three";
import { createRandom } from "@/games/sdk/rng";
import { lookFromItems } from "@/modules/avatar/catalog";
import { BENCH_Z, benchesOf, DOOR, doorOf, DOORS, LECTERN, LIBRARIAN, LOBBY, LOBBY_HALF, PEDESTAL_Y, PEDESTALS, type Wing, wingRoom } from "../library";
import { paint, pixelTexture, PPU, speckled } from "../pixels";
import { blockedIn, type Room } from "../rooms";
import type { Place, Stage, StageKit, Standing } from "../stage";
import { signBoard, SIGNS } from "./signs";
import { specimen } from "./specimen";
import { arch, GOLD, trim } from "./trim";

export const WALL_Z = -7.3, WALL_H = 9.6, FRONT = 6.6, DEPTH = FRONT - WALL_Z, MIDDLE = (FRONT + WALL_Z) / 2;
type Ctx = CanvasRenderingContext2D;
const BOOKS = [["#8a4046", "#b0605a"], ["#4f6a5a", "#74907a"], ["#4a5a86", "#7084b0"], ["#a8743c", "#d09c58"], ["#6a4a70", "#8e6c94"], ["#c0a880", "#e0cca4"], ["#3e4a5c", "#5e6c80"]] as const;

/** 책이 꽂힌 한 줄. 책의 높이와 두께, 기울기가 조금씩 다르다. */
function books(ctx: Ctx, x: number, y: number, w: number, h: number, r: ReturnType<typeof createRandom>) {
  ctx.fillStyle = "#2c1d26"; ctx.fillRect(x, y, w, h); ctx.fillStyle = "#3a2730"; ctx.fillRect(x, y, w, 3);
  for (let at = x + 1; at < x + w - 4;) {
    const [main, light] = BOOKS[r.int(BOOKS.length)]!, tw = 3 + r.int(3), th = h - 5 - r.int(6), top = y + h - th;
    if (r.int(14) === 0) { at += 4; continue; }
    ctx.fillStyle = main; ctx.fillRect(at, top, tw, th); ctx.fillStyle = light; ctx.fillRect(at, top, 1, th);
    ctx.fillStyle = "rgba(24,12,30,.4)"; ctx.fillRect(at + tw - 1, top, 1, th);
    if (r.int(3)) { ctx.fillStyle = GOLD[1]; ctx.fillRect(at + 1, top + 3, tw - 2, 1); ctx.fillRect(at + 1, top + th - 5, tw - 2, 1); }
    at += tw;
  }
}
/** 벽지와 몰딩, 아래쪽 판자 */
export const shell = (w: number, h: number, paper: readonly [string, string, string], seed: string) => paint(w, h, (ctx) => {
  const r = createRandom(seed);
  ctx.fillStyle = paper[0]; ctx.fillRect(0, 0, w, h);
  for (let y = 26, row = 0; y < h - 50; y += 12, row++) for (let x = (row % 2) * 10; x < w; x += 20) { ctx.fillStyle = paper[1]; for (const [dx, dy, k] of [[4, 0, 2], [3, 1, 4], [2, 3, 2], [6, 3, 2], [4, 4, 2]] as const) ctx.fillRect(x + dx, y + dy, k, 1); }
  for (let i = 0; i < w; i++) { ctx.fillStyle = r.next() < 0.5 ? "rgba(255,230,180,.05)" : "rgba(20,10,30,.08)"; ctx.fillRect(r.int(w), r.int(h), 2 + r.int(6), 1); }
  ctx.fillStyle = "#4a3034"; ctx.fillRect(0, 0, w, 20); trim(ctx, 0, 18, w, 5); for (let x = 0; x < w; x += 12) { ctx.fillStyle = "#6a4840"; ctx.fillRect(x + 2, 7, 8, 7); ctx.fillStyle = "#35222a"; ctx.fillRect(x + 2, 13, 8, 1); }
  const base = h - 34; ctx.fillStyle = "#5e3f3c"; ctx.fillRect(0, base, w, 34); trim(ctx, 0, base - 2, w, 4);
  for (let x = 0; x < w; x += 26) { ctx.fillStyle = "#40292f"; ctx.fillRect(x + 3, base + 7, 21, 19); ctx.fillStyle = "#6f4c44"; ctx.fillRect(x + 4, base + 8, 20, 18); ctx.fillStyle = "#87604f"; ctx.fillRect(x + 4, base + 8, 20, 1); }
  ctx.fillStyle = paper[2]; ctx.fillRect(0, 24, w, 1);
});
/** 가운데 홀의 뒷벽: 천장까지 닿는 책장 사이로 전시실의 문이 나 있다. */
function bookWall() {
  const w = Math.round(LOBBY_HALF * 2 * PPU), h = Math.round(WALL_H * PPU), r = createRandom("library"), at = (x: number) => Math.round((x + LOBBY_HALF) * PPU);
  const glow = paint(w, h, (ctx) => { ctx.fillStyle = "#000"; ctx.fillRect(0, 0, w, h); }), g = glow.getContext("2d")!;
  const wall = paint(w, h, (ctx) => {
    ctx.drawImage(shell(w, h, ["#46604f", "#527060", "#32463a"], "lobby"), 0, 0);
    const post = (x: number, top: number, high: number) => { ctx.fillStyle = "#35222a"; ctx.fillRect(x - 1, top, 8, high); ctx.fillStyle = "#6a4840"; ctx.fillRect(x, top, 6, high); ctx.fillStyle = "#87604f"; ctx.fillRect(x, top, 2, high); };
    const board = (x: number, y: number, width: number) => { ctx.fillStyle = "#87604f"; ctx.fillRect(x, y, width, 1); ctx.fillStyle = "#6a4840"; ctx.fillRect(x, y + 1, width, 2); ctx.fillStyle = "#35222a"; ctx.fillRect(x, y + 3, width, 1); };
    for (const s of [-1, 1]) {
      const a = at(s < 0 ? -LOBBY_HALF + 0.3 : 2.9), b = at(s < 0 ? -2.9 : LOBBY_HALF - 0.3);
      for (let y = 26, i = 0; y < h - 34; y += 25, i++) { for (let x = a; x < b; x += 46) books(ctx, x, y, Math.min(46, b - x), 21, r); board(a, y + 21, b - a); }
      for (let x = a; x < b; x += 46) post(x, 24, h - 58); post(b - 6, 24, h - 58);
    }
    // 가운데의 큰 창: 별이 뜨는 저녁
    const W = 104, top = 40, H = 118, cx = w / 2;
    arch(ctx, cx, top, W, H, "#35222a"); arch(ctx, cx, top, W, H, GOLD[2], 2); arch(ctx, cx, top, W, H, "#35222a", 4);
    const stars = Array.from({ length: 26 }, () => [r.int(70), r.int(34)] as const);
    for (const [c, sky] of [[ctx, ["#4c5a94", "#7a70aa", "#c08a9c", "#f0b48c"]], [g, ["#2a3464", "#4a4274", "#80505e", "#b0744c"]]] as const) {
      arch(c, cx, top, W, H, sky[0]!, 6); sky.forEach((color, i) => { if (i) { c.fillStyle = color; c.fillRect(cx - 46, top + 46 + (i - 1) * 24, 92, H - 46 - (i - 1) * 24); } });
      for (let i = 0; i < 26; i++) { c.fillStyle = i % 3 ? "#cfd4f0" : "#fff2c4"; const [sx, sy] = stars[i]!; c.fillRect(cx - 34 + sx, top + 12 + sy, 1, 1); }
      c.fillStyle = "#fff0c0"; for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) if (x * x + y * y < 50 && (x - 4) ** 2 + (y + 2) ** 2 > 40) c.fillRect(cx + 20 + x, top + 34 + y, 1, 1);
      c.fillStyle = c === g ? "#2c2440" : "#5a5078"; for (let x = -46; x < 46; x++) { const y = Math.round(top + 98 + Math.sin(x / 10) * 5); c.fillRect(cx + x, y, 1, top + H - y); }
      c.fillStyle = c === g ? "#000" : "#35222a"; for (const x of [-24, -1, 22]) c.fillRect(cx + x, top + 5, 3, H - 6); for (const y of [48, 84]) c.fillRect(cx - 46, top + y, 92, 3);
    }
    trim(ctx, cx - 56, top + H - 2, 112, 6);
    for (const { slot, x } of DOORS) {
      const c = at(x), dw = Math.round((DOOR.w + 0.5) * PPU), dh = Math.round((DOOR.h + 0.3) * PPU), t = h - dh, [cloth] = SIGNS[slot].cloth;
      arch(ctx, c, t, dw, dh, "#35222a"); arch(ctx, c, t, dw, dh, "#87604f", 1); arch(ctx, c, t, dw, dh, "#5e3f3c", 4); arch(ctx, c, t, dw, dh, GOLD[2], 6); arch(ctx, c, t, dw, dh, "#271a2c", 7);
      // 문 너머로 전시실의 불빛과 진열장이 비친다.
      for (const k of [ctx, g]) { arch(k, c, t + 7, dw - 14, dh - 7, k === g ? "#4a2f20" : "#8a6248", 3); k.fillStyle = k === g ? "#7a5230" : "#dcc08c"; k.fillRect(c - 14, t + 34, 28, 30); k.fillStyle = k === g ? "#5a3a24" : "#a8845c"; k.fillRect(c - 14, t + 44, 28, 1); k.fillRect(c - 14, t + 54, 28, 1); for (let i = 0; i < 9; i++) { k.fillStyle = k === g ? "#40281c" : ["#8a5a4c", "#5c6e86", "#7c8a5c"][i % 3]!; k.fillRect(c - 11 + (i % 3) * 9, t + 38 + Math.floor(i / 3) * 10, 4, 6); } }
      ctx.fillStyle = "#6e4a3c"; ctx.fillRect(c - dw / 2 + 10, h - 16, dw - 20, 16); ctx.fillStyle = cloth; ctx.fillRect(c - 9, h - 16, 18, 16);
      for (const s of [-1, 1]) for (let y = 0; y < dh - 26; y++) { const fold = Math.round(9 - Math.sin((y / (dh - 26)) * Math.PI) * 4); for (let i = 0; i < fold; i++) { const px = c + s * (dw / 2 - 8 - i) - (s > 0 ? 1 : 0); ctx.fillStyle = cloth; ctx.fillRect(px, t + 20 + y, 1, 1); if (i % 3 === 2) { ctx.fillStyle = "rgba(30,12,30,.3)"; ctx.fillRect(px, t + 20 + y, 1, 1); } g.fillStyle = "#000"; g.fillRect(px, t + 20 + y, 1, 1); } }
    }
    for (let i = 0; i < 3; i++) { ctx.fillStyle = "rgba(24,10,30,.1)"; ctx.fillRect(0, h - 36 + i * 12, w, 36 - i * 12); }
  });
  return { wall, glow };
}
export const herringbone = (w: number, h: number, tones: readonly string[] = ["#7c5444", "#70493d", "#885e4a", "#66423a"]) => paint(w, h, (ctx) => {
  const r = createRandom("library-floor");
  for (let y = 0; y < h; y += 8) for (let x = -((y / 8) % 4) * 8; x < w; x += 32) { ctx.fillStyle = tones[r.int(4)]!; ctx.fillRect(x, y, 32, 8); ctx.fillStyle = "rgba(255,220,170,.16)"; ctx.fillRect(x, y, 31, 1); ctx.fillStyle = "rgba(30,12,24,.4)"; ctx.fillRect(x, y + 7, 32, 1); ctx.fillRect(x + 31, y, 1, 8); ctx.fillStyle = "rgba(40,18,26,.22)"; ctx.fillRect(x + 3 + r.int(12), y + 3, 6 + r.int(9), 1); }
});

/** 서고와 놀이 건물이 함께 쓰는 재료, 바닥, 옆벽, 등 */
export function shellOf({ add, box, matte }: StageKit, half: number, wall: HTMLCanvasElement, glow: HTMLCanvasElement | null, side: HTMLCanvasElement, door = 0, own: { floor?: HTMLCanvasElement; shade?: readonly string[]; /** 뒷벽의 그림에 비운 곳을 실제로 뚫는다. */ hole?: boolean } = {}) {
  const gold = new THREE.MeshStandardMaterial({ color: "#e2ad50", roughness: 0.35, metalness: 0.55, emissive: "#7a4a18", emissiveIntensity: 0.4 });
  const grain = (colors: readonly string[], n = 5) => matte(pixelTexture(speckled(colors, 48, n)));
  const wood = grain(["#7a5244", "#6c463b", "#875d4b"]), dark = grain(["#4a3034", "#3f282e", "#573a3b"]), cream = grain(["#e6d3ae", "#dcc79f", "#eedcba"], 3), moss = grain(own.shade ?? ["#4a6454", "#415a4b", "#55705f"], 3);
  const still = <T extends THREE.Mesh>(mesh: T) => { mesh.castShadow = false; return mesh; };
  const plane = (w: number, h: number) => new THREE.PlaneGeometry(w, h);
  const cutout = (canvas: HTMLCanvasElement, strength: number) => { const map = pixelTexture(canvas); return matte(map, { alphaTest: 0.5, side: THREE.DoubleSide, emissive: "#ffffff", emissiveMap: map, emissiveIntensity: strength }); };
  still(add(plane(half * 2, DEPTH), matte(pixelTexture(own.floor ?? herringbone(Math.round(half * 2 * PPU), Math.round(DEPTH * PPU))), { roughness: 0.6 }), 0, 0, MIDDLE)).rotation.x = -Math.PI / 2;
  still(add(box(half * 2 + 0.8, 0.5, 0.5), dark, 0, -0.26, FRONT + 0.25));
  still(add(plane(half * 2, WALL_H), matte(pixelTexture(wall), glow ? { emissiveMap: pixelTexture(glow), emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.75 } : own.hole ? { alphaTest: 0.5 } : {}), 0, WALL_H / 2, WALL_Z));
  for (const s of [-1, 1]) { still(add(plane(DEPTH, WALL_H), matte(pixelTexture(side)), s * half, WALL_H / 2, MIDDLE)).rotation.y = (-s * Math.PI) / 2; still(add(box(0.6, WALL_H + 0.3, 0.6), dark, s * (half + 0.3), WALL_H / 2, FRONT)); }
  const rug = (cloth: THREE.Material, x: number, z: number, w: number, d: number) => { still(add(box(w, 0.05, d), cream, x, 0.01, z)); still(add(box(w - 0.24, 0.06, d - 0.24), cloth, x, 0.015, z)); };
  const lamps: [number, number, number][] = [], shade = new THREE.MeshStandardMaterial({ color: "#6a5238", emissive: "#ffcf8a", emissiveIntensity: 0.95 });
  const pendant = (x: number, y: number, z: number) => { still(add(box(0.04, 8.4 - y, 0.04), dark, x, (8.4 + y) / 2, z)); still(add(new THREE.CylinderGeometry(0.16, 0.42, 0.3, 12), moss, x, y, z)); still(add(new THREE.CylinderGeometry(0.36, 0.36, 0.05, 12), shade, x, y - 0.16, z)); lamps.push([x, y - 0.5, z + 0.5]); };
  /** 문간의 책 더미 */
  const pile = (x: number, z: number, seed: string, y = 0) => { const r = createRandom(seed); let at = y; for (let i = 0; i < 4 + r.int(3); i++) { const [main] = BOOKS[r.int(BOOKS.length)]!, h = 0.1 + r.next() * 0.08, w = 0.5 + r.next() * 0.25; const book = add(box(w, h, 0.42), grain([main, main, main]), x + (r.next() - 0.5) * 0.12, at + h / 2, z); book.rotation.y = (r.next() - 0.5) * 0.5; at += h; } };
  still(add(box(2.6, 0.08, 0.9), dark, door, 0.03, 5.9));
  return { gold, wood, dark, cream, moss, grain, still, plane, cutout, rug, lamps, shade, pendant, pile };
}
const AIR = { background: "#1f1826", fog: ["#3a2c38", 36, 74], sky: ["#cdbccc", "#80584c", 1.6], sun: ["#ffd29a", 2], lamp: ["#ffb469", 8, 9], facingIn: true } as const;
export const placeOf = (room: Room, half: number, start: Place["start"], build: Place["build"]): Place => ({ ...AIR, start, room: { x0: -half - 0.4, x1: half + 0.4, z0: -4.4, z1: 0.9 }, blocked: (x, z) => blockedIn(room, x, z), build });

// ---- 가운데 홀 ----
export interface LobbyCast { /** 받침마다 선 마네킹. 없으면 책과 지구본을 놓는다. */ sets: readonly (readonly string[] | null)[]; percent: number }
export const lobbyPlace = (cast: LobbyCast): Place => placeOf(LOBBY, LOBBY_HALF, LOBBY.start, (kit) => {
  const { add, box } = kit, { wall, glow } = bookWall();
  const k = shellOf(kit, LOBBY_HALF, wall, glow, shell(Math.round(DEPTH * PPU), Math.round(WALL_H * PPU), ["#46604f", "#527060", "#32463a"], "lobby-side"));
  const wine = k.grain(["#8a4046", "#7c383f", "#96494c"], 3);
  k.rug(wine, 0, 1.4, 3, 8.8);
  for (const s of [-1, 1]) k.rug(k.moss, s * 14.6, -3.9, 21.8, 1.9);
  for (const { slot, x } of DOORS) {
    const sign = signBoard(SIGNS[slot].motif); k.still(add(k.plane(sign.width / 18, sign.height / 18), k.cutout(sign, 0.08), x, DOOR.h + 1.6, WALL_Z + 0.2));
    for (const s of [-1, 1]) add(box(0.22, DOOR.h - 0.6, 0.3), k.wood, x + s * (DOOR.w / 2 + 0.2), (DOOR.h - 0.6) / 2, WALL_Z + 0.16);
    k.lamps.push([x, 4.2, -5.6]);
  }
  for (const s of [-1, 1]) for (const x of [3.1, 10.7, 18.3, 25.9]) add(box(0.36, WALL_H - 0.8, 0.4), k.wood, s * x, (WALL_H - 0.8) / 2, WALL_Z + 0.2);
  // 큰 책을 펼쳐 둔 단
  const { x, z, w, d } = LECTERN;
  add(box(w, 0.24, d + 0.5), k.wood, x, 0.12, z - 0.1); k.still(add(box(w + 0.08, 0.06, d + 0.58), k.gold, x, 0.24, z - 0.1));
  add(box(1.1, 0.9, 0.6), k.dark, x - 0.35, 0.69, z); k.still(add(box(1.2, 0.08, 0.7), k.gold, x - 0.35, 1.14, z));
  const page = paint(54, 34, (ctx) => {
    ctx.fillStyle = "#6a3434"; ctx.fillRect(0, 2, 54, 32); ctx.fillStyle = GOLD[1]; for (const [a, b] of [[0, 2], [51, 2], [0, 31], [51, 31]] as const) ctx.fillRect(a, b, 3, 3);
    ctx.fillStyle = "#f4e8cc"; ctx.fillRect(2, 1, 24, 30); ctx.fillRect(28, 1, 24, 30); ctx.fillStyle = "#d8c49c"; ctx.fillRect(24, 1, 2, 30); ctx.fillRect(28, 1, 2, 30); ctx.fillStyle = "#8a6a5a"; ctx.fillRect(26, 1, 2, 30);
    ctx.fillStyle = "#a08a78"; for (let i = 0; i < 7; i++) ctx.fillRect(5, 5 + i * 4, 10 + ((i * 7) % 8), 1);
    // 오른쪽 장에는 모은 만큼 금빛이 차오른다.
    ctx.fillStyle = "#c9b48a"; ctx.fillRect(33, 5, 15, 22); const high = Math.round(20 * cast.percent); ctx.fillStyle = "#4a3a4a"; ctx.fillRect(34, 6, 13, 20); ctx.fillStyle = "#f0b45e"; ctx.fillRect(34, 26 - high, 13, high); ctx.fillStyle = "#ffe3a0"; ctx.fillRect(34, 26 - high, 13, high ? 1 : 0);
  });
  const book = k.still(add(k.plane(page.width / 30, page.height / 30), k.cutout(page, 0.3), x - 0.35, 1.52, z + 0.18)); book.rotation.x = -0.62;
  for (const s of [-1, 1]) { const cx = x + s * 1.45; add(box(0.12, 1.5, 0.12), k.gold, cx, 0.95, z + 0.5); k.still(add(new THREE.SphereGeometry(0.2, 10, 8), k.shade, cx, 1.85, z + 0.5)); }
  k.pendant(-3, 5.6, z + 0.6); k.pendant(3, 5.6, z + 0.6);
  // 받침
  const globe = new THREE.MeshStandardMaterial({ map: pixelTexture(paint(32, 16, (ctx) => { const r = createRandom("globe"); ctx.fillStyle = "#5c86a0"; ctx.fillRect(0, 0, 32, 16); ctx.fillStyle = "#a8a86a"; for (let i = 0; i < 9; i++) ctx.fillRect(r.int(28), 2 + r.int(11), 3 + r.int(5), 1 + r.int(3)); })), roughness: 0.7 });
  PEDESTALS.forEach((p, i) => {
    add(new THREE.CylinderGeometry(0.8, 0.88, PEDESTAL_Y - 0.06, 14), k.wood, p.x, (PEDESTAL_Y - 0.06) / 2, p.z); k.still(add(new THREE.CylinderGeometry(0.84, 0.84, 0.08, 14), k.gold, p.x, PEDESTAL_Y - 0.05, p.z)); k.still(add(new THREE.CylinderGeometry(0.74, 0.74, 0.04, 14), wine, p.x, PEDESTAL_Y - 0.01, p.z));
    k.lamps.push([p.x, 4.6, p.z + 1]);
    if (cast.sets[i]) return;
    if (i % 2) { add(box(0.5, 0.1, 0.5), k.dark, p.x, PEDESTAL_Y + 0.05, p.z); add(box(0.1, 0.4, 0.1), k.gold, p.x, PEDESTAL_Y + 0.3, p.z); add(new THREE.SphereGeometry(0.42, 14, 10), globe, p.x, PEDESTAL_Y + 0.85, p.z); }
    else { k.pile(p.x - 0.28, p.z, `pile-${i}`, PEDESTAL_Y); k.pile(p.x + 0.36, p.z + 0.12, `pile-b${i}`, PEDESTAL_Y); }
  });
  for (const [px, pz] of [[-4.1, 4.9], [4.1, 4.9], [-25, 3.6], [25, 3.6]] as const) k.pile(px, pz, `floor-${px}`);
  const folk: Standing[] = [
    { id: "book", look: lookFromItems(["hair.half-up", "#8a90a8", "face.calm", "outfit.tea-dress", "shoes.boots", "glasses.round"]), path: [[...LIBRARIAN]], y: 0.26 },
    ...PEDESTALS.flatMap((p, i): Standing[] => { const look = cast.sets[i]; return look ? [{ id: `set-${i}`, look: lookFromItems(look), path: [[p.x, p.z]], y: PEDESTAL_Y + 0.01 }] : []; }),
  ];
  return { folk, lamps: k.lamps, tick() {} };
});

// ---- 전시실 ----
export interface Shown { id: string; owned: boolean }
/** 진열장 하나의 그림. 앞 번호의 물건일수록 가운데에 건다. */
function bayPicture({ cell, cols, rows, slot }: Wing, goods: readonly Shown[]) {
  const spots = Array.from({ length: cols * rows }, (_, i) => ({ c: i % cols, r: Math.floor(i / cols) })).sort((a, b) => Math.hypot(a.c - (cols - 1) / 2, (a.r - (rows - 1) / 2) * 1.3) - Math.hypot(b.c - (cols - 1) / 2, (b.r - (rows - 1) / 2) * 1.3));
  return paint(cols * cell.w, rows * cell.h, (ctx, w, h) => {
    const rnd = createRandom(`bay-${slot}`);
    ctx.fillStyle = "#e6d4ac"; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < (w * h) / 60; i++) { ctx.fillStyle = rnd.next() < 0.5 ? "rgba(255,246,216,.35)" : "rgba(150,110,70,.13)"; ctx.fillRect(rnd.int(w), rnd.int(h), 1 + rnd.int(4), 1); }
    ctx.fillStyle = "rgba(70,36,40,.32)"; ctx.fillRect(0, 0, w, 2); ctx.fillRect(0, 0, 1, h);
    for (let r = 0; r < rows; r++) { const y = (r + 1) * cell.h; ctx.fillStyle = "#a8794c"; ctx.fillRect(0, y - 2, w, 1); ctx.fillStyle = "#6f4a3a"; ctx.fillRect(0, y - 1, w, 1); if (r < rows - 1) { ctx.fillStyle = "rgba(90,54,44,.28)"; ctx.fillRect(0, y, w, 2); } }
    goods.forEach(({ id, owned }, i) => {
      const s = specimen(id, owned); if (!s) return;
      const { c, r } = spots[i]!, x = c * cell.w, y = r * cell.h, floor = y + cell.h - (s.night ? 5 : 2);
      if (s.night) { ctx.fillStyle = owned ? GOLD[2] : "#a08a68"; ctx.fillRect(x + 1, y + 2, cell.w - 2, cell.h - 5); ctx.fillStyle = owned ? "#3b3a66" : "#2c2846"; ctx.fillRect(x + 2, y + 3, cell.w - 4, cell.h - 7); }
      const pic = s.canvas, k = Math.min(1, (cell.w + 6) / pic.width, (cell.h - 4) / pic.height), pw = Math.round(pic.width * k), ph = Math.round(pic.height * k);
      if (!s.night && owned) { ctx.fillStyle = "rgba(90,54,44,.3)"; ctx.fillRect(x + Math.round((cell.w - pw * 0.7) / 2), floor - 1, Math.round(pw * 0.7), 1); }
      ctx.save(); if (s.night) { ctx.beginPath(); ctx.rect(x + 2, y + 3, cell.w - 4, cell.h - 7); ctx.clip(); }
      ctx.imageSmoothingEnabled = false; ctx.drawImage(pic, x + Math.round((cell.w - pw) / 2), floor - ph, pw, ph); ctx.restore();
    });
  });
}
export const wingPlace = (wing: Wing, title: string, goods: readonly Shown[]): Place => { const room = wingRoom(wing, title); return placeOf(room, wing.half, room.start, (kit): Stage => {
  const { add, box } = kit, { half, bay, slot } = wing, [cloth] = SIGNS[slot].cloth, wide = Math.round(half * 2 * PPU), high = Math.round(WALL_H * PPU), door = doorOf(wing), paper = ["#46604f", "#527060", "#32463a"] as const;
  const k = shellOf(kit, half, shell(wide, high, paper, slot), null, shell(Math.round(DEPTH * PPU), high, paper, `${slot}-side`), door);
  const deep = (t: number) => `#${new THREE.Color(cloth).lerp(new THREE.Color("#4a2c3a"), t).getHexString()}`, velvet = k.grain([deep(0.42), deep(0.54), deep(0.3)], 3); k.rug(velvet, door, 2.6, 2.6, 6.4); k.rug(velvet, 0, -3.9, half * 2 - 2.4, 1.7);
  const y = 0.62;
  wing.bays.forEach(({ x, from, to }) => {
    const pic = pixelTexture(bayPicture(wing, goods.slice(from, to))), z = WALL_Z + 0.42;
    add(box(bay.w + 0.36, y, 0.95), k.wood, x, y / 2, WALL_Z + 0.48); k.still(add(box(bay.w + 0.42, 0.07, 1), k.gold, x, y, WALL_Z + 0.48));
    add(box(bay.w + 0.36, bay.h + 0.3, 0.4), k.wood, x, y + (bay.h + 0.3) / 2, WALL_Z + 0.2);
    k.still(add(k.plane(bay.w - 0.3, bay.h - 0.3), kit.matte(pic, { emissive: "#ffffff", emissiveMap: pic, emissiveIntensity: 0.16 }), x, y + 0.15 + (bay.h - 0.3) / 2, z));
    for (const s of [-1, 1]) k.still(add(box(0.12, bay.h, 0.2), k.gold, x + s * (bay.w / 2 - 0.08), y + bay.h / 2, z));
    add(box(bay.w + 0.56, 0.2, 0.7), k.dark, x, y + bay.h + 0.3, WALL_Z + 0.36); k.still(add(box(bay.w + 0.6, 0.06, 0.74), k.gold, x, y + bay.h + 0.42, WALL_Z + 0.36));
    k.lamps.push([x, 4.4, -4.6]);
  });
  for (const x of benchesOf(wing)) { add(box(2.6, 0.18, 0.8), velvet, x, 0.52, BENCH_Z); add(box(2.7, 0.1, 0.86), k.wood, x, 0.4, BENCH_Z); for (const s of [-1, 1]) add(box(0.16, 0.36, 0.7), k.dark, x + s * 1.1, 0.18, BENCH_Z); }
  k.lamps.push([-half + 2, 4.4, 2], [half - 2, 4.4, 2]);
  k.pile(door - 3.4, 4.9, `${slot}-a`); k.pile(door + 3.4, 4.9, `${slot}-b`);
  return { folk: [], lamps: k.lamps, tick() {} };
}); };
