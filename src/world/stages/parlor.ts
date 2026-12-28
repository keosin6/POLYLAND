import * as THREE from "three";
import { createRandom } from "@/games/sdk/rng";
import { lookFromItems } from "@/modules/avatar/catalog";
import { ICONS, type IconName } from "@/ui/PixelIcon";
import { moves } from "../merge";
import { ARCADE_HALF, ARCADE_YARD, CABINETS, CASINO_HALF, CASINO_STATIONS, DEALERS, DUEL_BENCHES, DUEL_HALF, DUEL_TABLES, PARLORS, type Station } from "../parlors";
import { boardFace, dieFace, paint, pixelTexture, PPU } from "../pixels";
import type { Place, StageKit, Standing } from "../stage";
import { chestCard } from "./gacha";
import { DEPTH, herringbone, placeOf, shell, shellOf, WALL_H, WALL_Z } from "./library";
import { arch, GOLD, trim } from "./trim";

type Ctx = CanvasRenderingContext2D;
const px = (n: number) => Math.round(n * PPU);
const icon = (ctx: Ctx, name: IconName, x: number, y: number, k: number, ink: string, accent: string) => ICONS[name].forEach((row, r) => [...row].forEach((c, i) => { if (c !== ".") { ctx.fillStyle = c === "o" ? accent : ink; ctx.fillRect(x + i * k, y + r * k, k, k); } }));
const disc = (ctx: Ctx, cx: number, cy: number, r: number, color: string) => { ctx.fillStyle = color; for (let y = -r; y < r; y++) { const half = Math.round(Math.sqrt(r * r - (y + 0.5) ** 2)); ctx.fillRect(cx - half, cy + y, half * 2, 1); } };

/** 벽 한 면. draw가 벽지 위에 창과 액자를 그리고, 빛나는 곳은 두 번째 붓으로 한 번 더 그린다. */
function wallOf(half: number, paper: readonly [string, string, string], seed: string, draw: (ctx: Ctx, glow: Ctx, at: (x: number) => number, h: number) => void) {
  const w = px(half * 2), h = px(WALL_H), glow = paint(w, h, (ctx) => { ctx.fillStyle = "#000"; ctx.fillRect(0, 0, w, h); });
  return { glow, wall: paint(w, h, (ctx) => { ctx.drawImage(shell(w, h, paper, seed), 0, 0); draw(ctx, glow.getContext("2d")!, (x) => px(x + half), h); }) };
}
/** 저녁 하늘이 보이는 아치 창 */
function nightWindow(ctx: Ctx, g: Ctx, cx: number, top: number, w: number, h: number, seed: string) {
  const r = createRandom(seed), sky = ["#3f4c88", "#5f5a9a", "#94709a", "#c98a86"], dim = ["#222a58", "#363264", "#5a4058", "#7c4e48"];
  const stars = Array.from({ length: 16 }, () => [r.int(w - 16), r.int(Math.round(h * 0.45))] as const);
  arch(ctx, cx, top, w, h, "#2c1d2a"); arch(ctx, cx, top, w, h, GOLD[2], 1); arch(ctx, cx, top, w, h, "#2c1d2a", 3);
  for (const [c, tones] of [[ctx, sky], [g, dim]] as const) {
    arch(c, cx, top, w, h - 3, tones[0]!, 5);
    const from = top + Math.round(w / 2), step = Math.round((h - w / 2) / 3);
    for (let i = 1; i < 4; i++) { c.fillStyle = tones[i]!; c.fillRect(cx - w / 2 + 5, from + (i - 1) * step, w - 10, Math.max(1, h - w / 2 - (i - 1) * step - 3)); }
    stars.forEach(([x, y], i) => { c.fillStyle = i % 3 ? "#c8cef0" : "#fff0c0"; c.fillRect(cx - w / 2 + 8 + x, top + 10 + y, 1, 1); });
    c.fillStyle = c === g ? "#1c1830" : "#4a4470"; for (let x = -w / 2 + 5; x < w / 2 - 5; x++) { const y = Math.round(h - 16 + Math.sin((x + cx) / 7) * 3); c.fillRect(cx + x, top + y, 1, h - y - 3); }
    c.fillStyle = c === g ? "#000" : "#2c1d2a"; c.fillRect(cx - 1, top + 3, 2, h - 4); c.fillRect(cx - w / 2 + 4, top + Math.round(h * 0.55), w - 8, 2);
  }
  trim(ctx, cx - w / 2 - 3, top + h - 1, w + 6, 5);
}
/** 바깥 놀이를 알리는 게시판 */
const yardBoard = (names: readonly IconName[]) => paint(48, 36, (ctx) => {
  ctx.fillStyle = "#4a3034"; ctx.fillRect(0, 0, 48, 36); trim(ctx, 1, 1, 46, 4); ctx.fillStyle = "#b98a5c"; ctx.fillRect(2, 5, 44, 29); ctx.fillStyle = "#a87a4e"; for (let i = 0; i < 40; i++) ctx.fillRect(2 + ((i * 17) % 43), 5 + ((i * 11) % 28), 2, 1);
  names.slice(0, 6).forEach((name, i) => { const x = 4 + (i % 3) * 14, y = 6 + Math.floor(i / 3) * 14; ctx.fillStyle = "#7a5538"; ctx.fillRect(x + 1, y + 1, 12, 13); ctx.fillStyle = "#f3e6cb"; ctx.fillRect(x, y, 12, 13); icon(ctx, name, x, y, 1, "#5a3a4a", "#c4693c"); });
});
type Shell = ReturnType<typeof shellOf>;
function easel({ add, box }: StageKit, k: Shell, { x, z, w }: Station, names: readonly IconName[]) {
  for (const s of [-1, 1]) add(box(0.14, 2.3, 0.14), k.wood, x + s * (w / 2 - 0.1), 1.15, z - 0.1);
  k.still(add(k.plane(w, w * 0.75), k.cutout(yardBoard(names), 0.12), x, 1.55, z + 0.01)); add(box(w + 0.2, 0.12, 0.34), k.dark, x, 2.36, z);
}
const doorLamps = ({ add, box }: StageKit, k: Shell) => { for (const x of [-4.1, 4.1]) { add(box(0.8, 0.6, 0.6), k.wood, x, 0.3, 4.9); k.still(add(box(0.86, 0.07, 0.66), k.gold, x, 0.62, 4.9)); k.still(add(new THREE.SphereGeometry(0.3, 10, 8), k.shade, x, 0.95, 4.9)); k.lamps.push([x, 1.2, 5.1]); } };
const person = (id: string, look: readonly string[], x: number, z: number, y = 0): Standing => ({ id, look: lookFromItems([...look]), path: [[x, z]], y });

// ---- 오락실 ----
/** 기계마다 다른 몸통과 화면의 색 */
const SKINS: Readonly<Record<string, readonly [body: string, light: string, shade: string, screen: string, ink: string, accent: string]>> = {
  "block-stack": ["#8a4046", "#ab5a56", "#5f2c38", "#2b2850", "#f0c878", "#e0785c"], "2048": ["#b07a3c", "#d09c58", "#7c5230", "#4a2f3a", "#f6e2b4", "#e89a54"], "bubble-shooter": ["#4f7f8a", "#74a3a6", "#365864", "#23344e", "#bfe3ea", "#f0a0a8"],
  gomoku: ["#7a5a44", "#9c785a", "#543c34", "#c99a5c", "#2c2432", "#fbf3e2"], "tic-tac-toe": ["#4a5a86", "#7084b0", "#333f62", "#2c2748", "#f0b8a0", "#8fc0dd"], reaction: ["#5f7d48", "#86a562", "#425a38", "#2a3040", "#ffe3a0", "#f0b95f"],
  typing: ["#6a4a70", "#8e6c94", "#48324e", "#262a40", "#cfe0c0", "#f0c878"], sudoku: ["#8a5a78", "#ac7c98", "#5e3e54", "#34305a", "#f3e2c0", "#e8a87c"], solitaire: ["#3f6b58", "#5f9076", "#2c4a40", "#2f5a48", "#fbf3e2", "#e07a62"],
  "memory-cards": ["#a5604a", "#c98468", "#743f38", "#3a2c50", "#f3d9b0", "#8fc0b0"], "number-guess": ["#48647a", "#6c8a9e", "#32465a", "#2c2438", "#f6d58a", "#d98a6a"],
};
function cabinetFace(id: string, w: number, h: number) {
  const [body, light, shade, screen, ink, accent] = SKINS[id]!, name = id as IconName, r = createRandom(id);
  const draw = (glow: boolean) => paint(w, h, (ctx) => {
    ctx.fillStyle = glow ? "#000" : body; ctx.fillRect(0, 0, w, h);
    const k = Math.floor((w - 8) / 12), sw = k * 12 + 4, sh = k * 12 + 2, sx = Math.round((w - sw) / 2), sy = 15;
    if (!glow) {
      ctx.fillStyle = light; ctx.fillRect(0, 0, 2, h); ctx.fillStyle = shade; ctx.fillRect(w - 2, 0, 2, h);
      for (let i = 0; i < 26; i++) { ctx.fillStyle = i % 2 ? shade : light; ctx.globalAlpha = 0.3; ctx.fillRect(2 + r.int(w - 6), r.int(h), 3, 1); ctx.globalAlpha = 1; }
      ctx.fillStyle = "#1c1626"; ctx.fillRect(sx - 2, sy - 2, sw + 4, sh + 4);
    }
    // 불이 들어온 간판
    ctx.fillStyle = glow ? "#8a5a2c" : "#f3cf8c"; ctx.fillRect(3, 2, w - 6, 9); ctx.fillStyle = glow ? "#3a2018" : accent; for (let x = 6; x < w - 7; x += 5) ctx.fillRect(x, 4 + ((x / 5) & 1), 3, 4);
    ctx.fillStyle = screen; ctx.fillRect(sx, sy, sw, sh); icon(ctx, name, sx + 2, sy + 1, k, ink, accent);
    ctx.fillStyle = "rgba(255,255,255,.08)"; for (let y = sy; y < sy + sh; y += 3) ctx.fillRect(sx, y, sw, 1);
  });
  return [draw(false), draw(true)] as const;
}
const coinDoor = (id: string, w: number, h: number) => paint(w, h, (ctx) => {
  const [body, light, shade, , , accent] = SKINS[id]!;
  ctx.fillStyle = body; ctx.fillRect(0, 0, w, h); ctx.fillStyle = shade; ctx.fillRect(0, h - 4, w, 4); ctx.fillRect(w - 2, 0, 2, h); ctx.fillStyle = light; ctx.fillRect(0, 0, 2, h); ctx.fillStyle = accent; ctx.fillRect(2, 3, w - 4, 1); ctx.fillRect(2, 5, w - 4, 1);
  const c = w / 2; ctx.fillStyle = "#241c2c"; ctx.fillRect(c - 7, h - 17, 14, 12); ctx.fillStyle = "#4c4454"; ctx.fillRect(c - 6, h - 16, 12, 10); ctx.fillStyle = "#17121c"; ctx.fillRect(c - 3, h - 14, 1, 5); ctx.fillRect(c + 2, h - 14, 1, 5); ctx.fillStyle = "#e0785c"; ctx.fillRect(c - 3, h - 13, 1, 1); ctx.fillRect(c + 2, h - 13, 1, 1);
});

export const arcadePlace = (): Place => ({ ...placeOf(PARLORS.arcade, ARCADE_HALF, PARLORS.arcade.start, (kit) => {
  const { add, box, flat } = kit, paper = ["#454f7c", "#525d8e", "#333b62"] as const;
  const posters: readonly (readonly [number, IconName, string, string, string])[] = [[-5.8, "snake", "#6f8a4e", "#fbecc4", "#e07a5c"], [5.8, "fishing", "#4f7f96", "#f3e6cb", "#f0b95f"], [-9, "whack-a-mole", "#a5604a", "#fbecc4", "#f0c878"], [9, "endless-run", "#c98a3e", "#4a2f3a", "#fbf0d0"], [13.2, "minesweeper", "#6a5a80", "#f3e6cb", "#e8a05c"]];
  const { wall, glow } = wallOf(ARCADE_HALF, paper, "arcade", (ctx, g, at, h) => {
    for (const x of [-12.9, -3.9, 3.9]) nightWindow(ctx, g, at(x), h - 150, 50, 66, `arcade${x}`);
    for (const [x, name, ground, ink, accent] of posters) { const l = at(x) - 21, t = h - 146; ctx.fillStyle = "#2c1d2a"; ctx.fillRect(l - 1, t - 1, 44, 56); trim(ctx, l, t, 42, 54); ctx.fillStyle = ground; ctx.fillRect(l + 3, t + 3, 36, 48); ctx.fillStyle = "rgba(255,240,205,.16)"; ctx.fillRect(l + 3, t + 3, 36, 14); icon(ctx, name, l + 3, t + 5, 3, ink, accent); ctx.fillStyle = ink; ctx.fillRect(l + 9, t + 44, 24, 2); ctx.fillRect(l + 14, t + 48, 14, 1); }
  });
  // 별이 박힌 양탄자가 깔린 마루
  const w = px(ARCADE_HALF * 2), d = px(DEPTH), floor = paint(w, d, (ctx) => {
    ctx.drawImage(herringbone(w, d, ["#6e4a48", "#644242", "#78524e", "#5a3a3e"]), 0, 0); const r = createRandom("arcade-carpet"), l = 24, t = px(1.6);
    trim(ctx, l - 3, t - 3, w - l * 2 + 6, d - t * 2 + 40); ctx.fillStyle = "#38406a"; ctx.fillRect(l, t, w - l * 2, d - t * 2 + 34);
    for (let y = t + 8; y < d - t + 24; y += 22) for (let x = l + 10 + ((y - t) % 44 > 20 ? 16 : 0); x < w - l - 10; x += 32) { const c = ["#e0a95c", "#c4705c", "#74a0a4", "#8f78a8"][r.int(4)]!; ctx.fillStyle = c; if (r.int(2)) { ctx.fillRect(x, y - 2, 1, 5); ctx.fillRect(x - 2, y, 5, 1); } else { ctx.fillRect(x - 2, y - 2, 4, 1); ctx.fillRect(x - 2, y + 1, 4, 1); ctx.fillRect(x - 3, y - 1, 1, 2); ctx.fillRect(x + 2, y - 1, 1, 2); } ctx.fillStyle = "#434c7a"; ctx.fillRect(x + 11, y + 6, 6, 1); }
  });
  const k = shellOf(kit, ARCADE_HALF, wall, glow, shell(px(DEPTH), px(WALL_H), paper, "arcade-side"), 0, { floor, shade: ["#8a4046", "#7c383f", "#96494c"] });
  // 가운데 큰 간판과 전구
  const sign = paint(108, 44, (ctx) => { ctx.fillStyle = "#3a2230"; ctx.fillRect(0, 2, 108, 40); ctx.fillRect(2, 0, 104, 44); trim(ctx, 2, 2, 104, 40); ctx.fillStyle = "#7a3a40"; ctx.fillRect(5, 5, 98, 34); ctx.fillStyle = "#94504c"; ctx.fillRect(5, 5, 98, 3); icon(ctx, "arcade", 36, 5, 3, "#ffe9b4", "#ffb45a"); for (const x of [14, 82]) { ctx.fillStyle = "#ffe9b4"; ctx.fillRect(x + 5, 13, 2, 18); ctx.fillRect(x - 3, 21, 18, 2); ctx.fillRect(x + 2, 18, 8, 8); } });
  k.still(add(k.plane(5, 2.04), k.cutout(sign, 0.42), 0, 6.55, WALL_Z + 0.24));
  const bulb = new THREE.MeshStandardMaterial({ color: "#ffe2a4", emissive: "#ffb45a", emissiveIntensity: 1.5 });
  for (let i = 0; i <= 12; i++) for (const y of [5.42, 7.68]) k.still(add(box(0.12, 0.12, 0.1), bulb, -2.4 + i * 0.4, y, WALL_Z + 0.32));
  for (let x = -ARCADE_HALF + 0.8; x < ARCADE_HALF; x += 0.95) { if (Math.abs(x) < 2.7) continue; const y = 7.5 - Math.abs(Math.sin((x * Math.PI) / 3.8)) * 0.42; k.still(add(box(0.95, 0.03, 0.03), k.dark, x, y + 0.14, -6.4)); k.still(add(box(0.14, 0.18, 0.14), bulb, x, y, -6.4)); }

  for (const { id, x, z, w, d } of CABINETS) {
    const grand = w > 1.5, [body, , shade] = SKINS[id]!, low = grand ? 1.3 : 0.95, high = grand ? 2.2 : 1.6, back = d * 0.62, side = k.grain([body, body, shade], 4);
    add(box(w + 0.1, 0.12, d + 0.1), k.dark, x, 0.06, z); add(box(w, low, d - 0.1), side, x, 0.12 + low / 2, z);
    k.still(add(k.plane(w, low), kit.matte(pixelTexture(coinDoor(id, px(w), px(low)))), x, 0.12 + low / 2, z + d / 2 - 0.04));
    // 조종판
    const deck = add(box(w, 0.1, d * 0.5), side, x, low + 0.17, z + d * 0.2); deck.rotation.x = 0.14;
    k.still(add(box(0.05, 0.22, 0.05), k.dark, x - w * 0.24, low + 0.3, z + d * 0.24)); k.still(add(new THREE.SphereGeometry(0.075, 8, 6), flat("#d9584a"), x - w * 0.24, low + 0.42, z + d * 0.24));
    ["#f0c878", "#74a0c4", "#8fb56a"].forEach((c, i) => k.still(add(box(0.12, 0.05, 0.1), flat(c), x + w * (0.06 + i * 0.13), low + 0.24, z + d * (0.25 - (i % 2) * 0.05))));
    const at = z - d / 2 + back / 2, y = 0.12 + low;
    add(box(w, high, back), side, x, y + high / 2, at);
    const [face, lit] = cabinetFace(id, px(w - 0.06), px(high));
    k.still(add(k.plane(w - 0.06, high), kit.matte(pixelTexture(face), { emissive: "#ffffff", emissiveMap: pixelTexture(lit), emissiveIntensity: 0.46 }), x, y + high / 2, at + back / 2 + 0.01));
    add(box(w + 0.08, 0.14, back + 0.3), side, x, y + high + 0.06, at + 0.1); k.still(add(box(w + 0.1, 0.05, 0.05), k.gold, x, y + high - 0.02, at + back / 2 + 0.24));
    for (const s of [-1, 1]) add(box(0.07, high + 0.1, back + 0.24), side, x + s * (w / 2), y + high / 2, at + 0.1);
  }
  easel(kit, k, ARCADE_YARD, ["fishing", "minesweeper", "whack-a-mole", "snake", "endless-run", "yut"]);
  // 기다리며 앉는 의자
  for (const [x, z] of [[-13, -5.8], [-13.7, 1.2], [12.6, 1.4], [13.7, 1]] as const) { add(new THREE.CylinderGeometry(0.42, 0.36, 0.1, 12), k.grain(["#a24a45", "#94423f", "#b0554c"], 3), x, 0.72, z); add(new THREE.CylinderGeometry(0.08, 0.26, 0.68, 8), k.dark, x, 0.34, z); }
  doorLamps(kit, k);
  for (const x of [-11, -7, -2.6, 2.6, 7, 11]) k.lamps.push([x, 3.4, -4]);
  for (const x of [-7.4, 7.4]) k.pendant(x, 5.6, 1.6);
  return { folk: [person("keeper", ["hair.part", "#6a4636", "face.bright", "outfit.town", "hat.feather", "shoes.boots"], -2.15, -5.9)], lamps: k.lamps, tick() {} };
}), background: "#171830", fog: ["#262742", 36, 74], sky: ["#b8b4e0", "#70505a", 1.55], sun: ["#ffd0a0", 1.9] });

// ---- 도박장 ----
/** 천을 깐 놀이대의 윗면 */
const felt = (w: number, h: number, base: string, line: string, draw: (ctx: Ctx) => void) => paint(w, h, (ctx) => { const r = createRandom(base); ctx.fillStyle = base; ctx.fillRect(0, 0, w, h); for (let i = 0; i < w * 2; i++) { ctx.fillStyle = i % 2 ? "rgba(255,240,210,.06)" : "rgba(20,8,24,.1)"; ctx.fillRect(r.int(w), r.int(h), 2, 1); } ctx.fillStyle = line; ctx.fillRect(3, 3, w - 6, 1); ctx.fillRect(3, h - 4, w - 6, 1); ctx.fillRect(3, 3, 1, h - 6); ctx.fillRect(w - 4, 3, 1, h - 6); draw(ctx); });
const RED = "#b8443c", INK = "#2c2432";
/** 트럼프 한 장. pip은 0이면 뒷면 */
function card(ctx: Ctx, x: number, y: number, pip: number, w = 9, h = 13) {
  ctx.fillStyle = "rgba(20,8,24,.4)"; ctx.fillRect(x + 1, y + 1, w, h); ctx.fillStyle = pip ? "#f8efda" : "#4a5a94"; ctx.fillRect(x, y, w, h);
  if (!pip) { ctx.fillStyle = "#e0b055"; for (let i = 2; i < h - 2; i += 3) for (let j = 2 + (i % 2); j < w - 2; j += 3) ctx.fillRect(x + j, y + i, 1, 1); return; }
  const c = pip % 2 ? RED : INK, mx = x + Math.floor(w / 2), my = y + Math.floor(h / 2), s = Math.max(1, Math.round(w / 9)); ctx.fillStyle = c; ctx.fillRect(mx - s, my - s, s * 3, s * 2); ctx.fillRect(mx, my - s * 2, s, s * 5); ctx.fillRect(x + 1, y + 1, s * 2, s * 2); ctx.fillRect(x + w - 1 - s * 2, y + h - 1 - s * 2, s * 2, s * 2);
}
/** 화투 한 장. 붉은 테두리 안에 달마다 다른 그림 */
function flowerCard(ctx: Ctx, x: number, y: number, kind: number) {
  ctx.fillStyle = "rgba(20,8,24,.4)"; ctx.fillRect(x + 1, y + 1, 9, 14); ctx.fillStyle = "#b03a36"; ctx.fillRect(x, y, 9, 14); if (kind < 0) { ctx.fillStyle = "#c9584c"; ctx.fillRect(x + 1, y + 1, 7, 1); return; }
  ctx.fillStyle = "#f3e6cb"; ctx.fillRect(x + 1, y + 1, 7, 12);
  const [stem, bloom] = [["#3a2838", "#d9584a"], ["#4d6a4a", "#e79aa4"], ["#6b4636", "#e0a94a"], ["#2c2432", "#f6d58a"]][kind % 4]!;
  ctx.fillStyle = stem!; ctx.fillRect(x + 2, y + 9, 5, 3); ctx.fillRect(x + 4, y + 5, 1, 5); ctx.fillStyle = bloom!; ctx.fillRect(x + 3, y + 3, 3, 3); if (kind % 2) ctx.fillRect(x + 2, y + 6, 2, 2); else ctx.fillRect(x + 5, y + 6, 2, 2);
}
const CHIPS = ["#b8443c", "#43639a", "#e0b055", "#4f7a58"] as const;

export const casinoPlace = (): Place => ({ ...placeOf(PARLORS.casino, CASINO_HALF, PARLORS.casino.start, (kit) => {
  const { add, box, flat } = kit, paper = ["#5e3843", "#6c444e", "#472a36"] as const, at = Object.fromEntries(CASINO_STATIONS.map((s) => [s.id, s]));
  const { wall, glow } = wallOf(CASINO_HALF, paper, "casino", (ctx, g, on, h) => {
    for (const x of [-16.6, -12.3, -7.6, 7.6, 12.3, 16.6]) {
      const c = on(x), top = h - 172; nightWindow(ctx, g, c, top, 52, 96, `casino${x}`);
      // 양옆으로 묶은 커튼
      for (const s of [-1, 1]) for (let y = 0; y < 104; y++) { const fold = Math.round(y < 62 ? 20 - y * 0.16 : 10 + Math.sin((y - 62) / 14) * 3); for (let i = 0; i < fold; i++) { const X = c + s * (31 - i) - (s > 0 ? 1 : 0); ctx.fillStyle = i % 4 === 0 ? "#c9685c" : i % 4 === 3 ? "#7a2c38" : "#a34549"; ctx.fillRect(X, top - 4 + y, 1, 1); g.fillStyle = "#000"; g.fillRect(X, top - 4 + y, 1, 1); } if (y === 62) { ctx.fillStyle = GOLD[1]; ctx.fillRect(c + (s < 0 ? -31 : 21), top - 4 + y, 10, 3); } }
      ctx.fillStyle = "#8a343e"; ctx.fillRect(c - 33, top - 10, 66, 10); trim(ctx, c - 34, top - 13, 68, 4); for (let i = 0; i < 66; i += 6) { ctx.fillStyle = GOLD[1]; ctx.fillRect(c - 33 + i, top, 3, 2); }
    }
    // 가운데 금빛 벽감
    const c = on(0); arch(ctx, c, h - 196, 132, 164, "#35181f"); arch(ctx, c, h - 196, 132, 164, GOLD[1], 1); arch(ctx, c, h - 196, 132, 164, GOLD[2], 4); arch(ctx, c, h - 196, 132, 164, "#3c1c2c", 7);
    for (let i = 0; i < 16; i++) { const a = (Math.PI * (i + 0.5)) / 16; for (let r = 30; r < 57; r++) { ctx.fillStyle = i % 2 ? "#542a3a" : "#482234"; ctx.fillRect(Math.round(c + Math.cos(a) * r), Math.round(h - 130 - Math.sin(a) * r), 2, 2); } }
  });
  const w = px(CASINO_HALF * 2), d = px(DEPTH), floor = paint(w, d, (ctx) => {
    ctx.drawImage(herringbone(w, d, ["#5e3a3a", "#543236", "#684240", "#4c2c32"]), 0, 0); const l = 22, t = px(1.5);
    trim(ctx, l - 3, t - 3, w - l * 2 + 6, d - t * 2 + 44); ctx.fillStyle = "#663540"; ctx.fillRect(l, t, w - l * 2, d - t * 2 + 38);
    for (let y = t + 14, row = 0; y < d - t + 30; y += 18, row++) for (let x = l + 14 + (row % 2) * 18; x < w - l - 10; x += 36) { ctx.fillStyle = "#7a434b"; for (let i = 0; i < 7; i++) { ctx.fillRect(x - i, y - 7 + i, i * 2 + 1, 1); ctx.fillRect(x - i, y + 7 - i, i * 2 + 1, 1); } ctx.fillStyle = "#b98a52"; ctx.fillRect(x - 1, y - 1, 3, 3); ctx.fillStyle = "#562c37"; ctx.fillRect(x + 17, y - 1, 2, 2); }
  });
  const k = shellOf(kit, CASINO_HALF, wall, glow, shell(px(DEPTH), px(WALL_H), paper, "casino-side"), 0, { floor, shade: ["#c98f45", "#b87e3a", "#dba454"] });
  const wood = k.grain(["#6a3a34", "#5c302e", "#78443a"]), stool = k.grain(["#a24a45", "#94423f", "#b0554c"], 3), chip = CHIPS.map((c) => flat(c));
  for (const x of [3, 5.4, 10, 14.45, 18.2]) for (const s of [-1, 1]) { add(box(0.4, 8.6, 0.4), wood, s * x, 4.3, WALL_Z + 0.3); for (const [y, W, H] of [[0.35, 0.56, 0.7], [7.1, 0.62, 0.16], [1, 0.5, 0.08]] as const) k.still(add(box(W, H, W), y < 0.5 ? k.dark : k.gold, s * x, y, WALL_Z + 0.34)); }
  const chips = (x: number, y: number, z: number, stacks: readonly number[]) => stacks.forEach((n, i) => k.still(add(new THREE.CylinderGeometry(0.1, 0.1, n * 0.05, 10), chip[(i + n) % 4]!, x + i * 0.23, y + n * 0.025, z + (i % 2) * 0.06)));
  /** 네모난 놀이대. 윗면의 그림은 24칸이 한 걸음이다. */
  const bench = (s: Station, top: HTMLCanvasElement, depth = 1.25) => { add(box(s.w, 0.16, depth), wood, s.x, 0.86, s.z); k.still(add(box(s.w + 0.06, 0.05, depth + 0.06), k.gold, s.x, 0.79, s.z)); add(box(s.w - 0.3, 0.7, depth - 0.3), k.dark, s.x, 0.42, s.z); const p = k.still(add(k.plane(s.w - 0.2, depth - 0.18), kit.matte(pixelTexture(top)), s.x, 0.945, s.z)); p.rotation.x = -Math.PI / 2; p.receiveShadow = true; };
  const seat = (x: number, z: number) => { add(new THREE.CylinderGeometry(0.32, 0.28, 0.12, 12), stool, x, 0.56, z); add(new THREE.CylinderGeometry(0.07, 0.22, 0.5, 8), k.dark, x, 0.26, z); };

  // 룰렛: 벽감 앞의 큰 바퀴와 무대
  const { roulette, slots, blackjack, dice, plinko, chests, hilo, seotda, seotda3, poker, yard } = at as Record<string, Station>;
  add(box(4.6, 0.2, 2.3), wood, 0, 0.1, roulette!.z); k.still(add(box(4.68, 0.06, 2.38), k.gold, 0, 0.2, roulette!.z)); for (const s of [-1, 1]) { const leg = add(box(0.26, 2.9, 0.26), wood, s * 0.95, 1.5, roulette!.z - 0.35); leg.rotation.z = s * 0.24; }
  const wheel = moves(new THREE.Group()); wheel.position.set(0, 2.75, roulette!.z); kit.scene.add(wheel);
  const face = paint(96, 96, (ctx) => {
    disc(ctx, 48, 48, 48, GOLD[3]); disc(ctx, 48, 48, 46, GOLD[1]); disc(ctx, 48, 48, 43, "#4a2830");
    for (let y = 0; y < 96; y++) for (let x = 0; x < 96; x++) { const dx = x - 47.5, dy = y - 47.5, r = Math.hypot(dx, dy); if (r > 41 || r < 17) continue; const turn = ((Math.atan2(dy, dx) / (Math.PI * 2) + 1) % 1) * 24, i = Math.floor(turn); ctx.fillStyle = turn - i < 0.09 || (r > 29 && r < 30.4) ? GOLD[1] : i === 0 ? "#5f8a4f" : i % 2 ? (r > 30 ? "#b8443c" : "#9c363a") : r > 30 ? "#322a3a" : "#28212f"; ctx.fillRect(x, y, 1, 1); if (r > 34 && r < 38 && Math.abs(turn - i - 0.54) < 0.18) { ctx.fillStyle = "#f8efda"; ctx.fillRect(x, y, 1, 1); } }
    disc(ctx, 48, 48, 17, GOLD[2]); disc(ctx, 48, 48, 15, "#8a4a3c"); disc(ctx, 48, 48, 7, GOLD[1]); disc(ctx, 47, 46, 3, GOLD[0]); ctx.fillStyle = GOLD[1]; ctx.fillRect(34, 47, 28, 2); ctx.fillRect(47, 34, 2, 28);
  });
  const map = pixelTexture(face), rim = add(new THREE.CylinderGeometry(1.68, 1.68, 0.2, 28), wood, 0, 0, -0.12, wheel); rim.rotation.x = Math.PI / 2;
  k.still(add(k.plane(3.5, 3.5), kit.matte(map, { alphaTest: 0.5, emissive: "#ffffff", emissiveMap: map, emissiveIntensity: 0.22 }), 0, 0, 0.02, wheel));
  const pointer = add(box(0.26, 0.42, 0.14), k.gold, 0, 4.6, roulette!.z + 0.08); pointer.rotation.z = Math.PI / 4;

  // 슬롯머신 세 대
  ([["#a24a45", "#c4695c", "#6e2e36"], ["#4f6794", "#7088b4", "#36476c"], ["#6a7d48", "#8c9e62", "#48583a"]] as const).forEach(([body, light, shade], i) => {
    const x = slots!.x + (i - 1) * 1.1, z = slots!.z, side = k.grain([body, body, shade], 4);
    const front = (lit: boolean) => paint(24, 48, (ctx) => {
      ctx.fillStyle = lit ? "#000" : body; ctx.fillRect(0, 0, 24, 48); if (!lit) { ctx.fillStyle = light; ctx.fillRect(0, 0, 2, 48); ctx.fillStyle = shade; ctx.fillRect(22, 0, 2, 48); ctx.fillStyle = GOLD[1]; ctx.fillRect(2, 13, 20, 15); ctx.fillRect(3, 38, 18, 7); ctx.fillStyle = "#1c1626"; ctx.fillRect(4, 39, 16, 5); }
      ctx.fillStyle = lit ? "#a8682c" : "#ffdc94"; ctx.fillRect(3, 2, 18, 8); ctx.fillStyle = "#a8413c"; for (let j = 0; j < 3; j++) { ctx.fillRect(5 + j * 5, 4, 4, 1); ctx.fillRect(7 + j * 5, 5, 1, 3); }
      for (let j = 0; j < 3; j++) { ctx.fillStyle = lit ? "#6a5a40" : "#f8efda"; ctx.fillRect(3 + j * 6, 14, 6, 13); ctx.fillStyle = ["#e0a02c", "#b8443c", "#4f7a58"][(i + (i === 1 ? 0 : j)) % 3]!; ctx.fillRect(4 + j * 6, 18, 4, 4); ctx.fillRect(5 + j * 6, 17, 2, 6); ctx.fillStyle = "rgba(30,12,30,.3)"; ctx.fillRect(3 + j * 6, 14, 6, 2); ctx.fillRect(3 + j * 6, 25, 6, 2); }
      ["#f0c878", "#d9584a", "#74a0c4"].forEach((c, j) => { ctx.fillStyle = c; ctx.fillRect(4 + j * 6, 31, 4, 3); });
    });
    add(box(1, 2, 0.8), side, x, 1.06, z); k.still(add(k.plane(1, 2), kit.matte(pixelTexture(front(false)), { emissive: "#ffffff", emissiveMap: pixelTexture(front(true)), emissiveIntensity: 0.8 }), x, 1.06, z + 0.41));
    add(box(1.06, 0.1, 0.94), k.gold, x, 2.1, z); k.still(add(new THREE.SphereGeometry(0.14, 10, 8), k.shade, x, 2.25, z)); add(box(0.06, 0.5, 0.06), k.gold, x + 0.53, 1.35, z + 0.2); k.still(add(new THREE.SphereGeometry(0.1, 8, 6), chip[0]!, x + 0.53, 1.64, z + 0.2));
  });

  bench(blackjack!, felt(72, 26, "#3f6650", "#cfae62", (ctx) => { card(ctx, 25, 5, 0); card(ctx, 33, 5, 5); [[10, 3], [30, 8], [50, 9]].forEach(([x, p]) => { card(ctx, x!, 12, p!); card(ctx, x! + 5, 11, p! + 3); }); })); chips(blackjack!.x + 0.75, 0.95, blackjack!.z - 0.35, [5, 3, 6]); for (const x of [-1, 0, 1]) seat(blackjack!.x + x, blackjack!.z + 0.98);
  bench(dice!, felt(67, 26, "#45507e", "#cfae62", (ctx) => { ctx.fillStyle = "#cfae62"; ctx.fillRect(33, 4, 1, 18); disc(ctx, 18, 13, 7, "#b8443c"); disc(ctx, 49, 13, 7, "#28212f"); ctx.fillStyle = "#f8efda"; ctx.fillRect(17, 12, 2, 2); ctx.fillRect(46, 12, 2, 2); ctx.fillRect(50, 12, 2, 2); })); chips(dice!.x - 1.25, 0.95, dice!.z - 0.3, [4, 6]);
  const pips = [1, 2, 3, 4, 5, 6].map((n) => kit.matte(pixelTexture(dieFace(n)))), reds = [1, 2, 3, 4, 5, 6].map((n) => kit.matte(pixelTexture(dieFace(n, "red"))));
  for (const [dx, turn, faces, set] of [[-0.36, 0.4, [2, 4, 5, 1, 3, 0], pips], [0.34, -0.3, [1, 3, 2, 5, 4, 0], reds]] as const) add(box(0.46, 0.46, 0.46), faces.map((n) => set[n]!), dice!.x + dx, 1.18, dice!.z + 0.05).rotation.y = turn;

  // 구슬 떨구기: 못이 박힌 높은 판
  const ROWS = 8, pegs = paint(60, 76, (ctx) => {
    ctx.fillStyle = "#4a2830"; ctx.fillRect(0, 0, 60, 76); trim(ctx, 1, 1, 58, 74); ctx.fillStyle = "#2f3a62"; ctx.fillRect(4, 4, 52, 68); ctx.fillStyle = "#3a4674"; ctx.fillRect(4, 4, 52, 6);
    for (let r = 0; r < ROWS; r++) for (let i = 0; i <= r + 1; i++) { const x = 30 + Math.round((i - (r + 1) / 2) * 5.4), y = 14 + r * 6; ctx.fillStyle = "#1c2444"; ctx.fillRect(x, y + 1, 2, 2); ctx.fillStyle = GOLD[0]; ctx.fillRect(x - 1, y, 2, 2); }
    ["#d9584a", "#e0a94a", "#5f8a6f", "#4a6a8a", "#5f8a6f", "#e0a94a", "#d9584a"].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(5 + i * 7, 62, 7, 10); ctx.fillStyle = "rgba(255,245,215,.35)"; ctx.fillRect(5 + i * 7, 62, 7, 2); ctx.fillStyle = GOLD[2]; ctx.fillRect(4 + i * 7, 60, 1, 12); });
  });
  const P = { w: 2.4, h: 3.04, y: 2.15 }; add(box(P.w + 0.1, P.h + 0.1, 0.2), wood, plinko!.x, P.y, plinko!.z - 0.12); add(box(P.w + 0.3, 0.6, 0.9), wood, plinko!.x, 0.3, plinko!.z); k.still(add(box(P.w + 0.36, 0.06, 0.96), k.gold, plinko!.x, 0.6, plinko!.z)); k.still(add(k.plane(P.w, P.h), k.cutout(pegs, 0.2), plinko!.x, P.y, plinko!.z));
  const ball = moves(k.still(add(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshStandardMaterial({ color: "#ffe2a4", emissive: "#e8a04c", emissiveIntensity: 0.7 }), plinko!.x, 3, plinko!.z + 0.1)));

  // 보물 상자 셋
  for (const [dx, dz, id, size] of [[-0.95, 0.1, "treasure", 1.15], [0.95, 0.1, "legend", 1.15], [0, 0.35, "police", 1.3]] as const) { const map = pixelTexture(chestCard(id)); k.still(add(k.plane(size, size), kit.matte(map, { alphaTest: 0.5, side: THREE.DoubleSide, emissive: "#ffffff", emissiveMap: map, emissiveIntensity: 0.22 }), chests!.x + dx, 0.42 + size / 2, chests!.z + dz)).castShadow = true; }
  add(box(3, 0.42, 1.3), wood, chests!.x, 0.21, chests!.z); k.still(add(box(3.06, 0.06, 1.36), k.gold, chests!.x, 0.42, chests!.z));

  // 하이로우: 세워 둔 큰 카드 두 장
  bench(hilo!, felt(67, 26, "#6a4a70", "#cfae62", (ctx) => { for (let i = 0; i < 4; i++) card(ctx, 6 + i * 4, 8, i + 2); card(ctx, 52, 7, 0); })); chips(hilo!.x + 0.4, 0.95, hilo!.z + 0.3, [3, 5]);
  for (const [dx, pip, turn] of [[-0.55, 7, 0.12], [0.55, 0, -0.12]] as const) { const big = paint(22, 31, (ctx) => { ctx.fillStyle = GOLD[2]; ctx.fillRect(0, 0, 22, 31); card(ctx, 1, 1, pip, 20, 29); }); const m = add(k.plane(0.92, 1.29), k.cutout(big, 0.2), hilo!.x + dx, 1.6, hilo!.z - 0.2); m.rotation.y = turn; }

  // 앞줄의 화투판과 포커 탁자
  const table = (s: Station, top: HTMLCanvasElement) => {
    const base = add(new THREE.CylinderGeometry(1.42, 1.42, 0.16, 28), wood, s.x, 0.74, s.z), gold = k.still(add(new THREE.CylinderGeometry(1.45, 1.45, 0.05, 28), k.gold, s.x, 0.68, s.z)), cloth = k.still(add(new THREE.CircleGeometry(1.3, 28), kit.matte(pixelTexture(top)), s.x, 0.83, s.z));
    base.scale.z = gold.scale.z = 0.62; cloth.scale.y = 0.62; cloth.rotation.x = -Math.PI / 2; cloth.receiveShadow = true; add(new THREE.CylinderGeometry(0.34, 0.6, 0.66, 10), k.dark, s.x, 0.33, s.z);
    for (const [dx, dz] of [[-1.72, 0], [1.72, 0], [-0.75, 1.05], [0.75, 1.05]] as const) seat(s.x + dx, s.z + dz);
  };
  const hwatoo = (base: string, hand: number) => felt(64, 64, base, base, (ctx) => { for (const [x, y] of [[8, 24], [44 - (hand - 2) * 4, 24], [22, 6], [22, 44]] as const) for (let i = 0; i < hand; i++) flowerCard(ctx, x + i * 8, y, i === hand - 1 ? -1 : x + i); flowerCard(ctx, 30, 25, -1); });
  table(seotda!, hwatoo("#46654e", 2)); table(seotda3!, hwatoo("#44517c", 3)); chips(seotda!.x - 0.2, 0.84, seotda!.z + 0.3, [3, 2, 4]); chips(seotda3!.x - 0.2, 0.84, seotda3!.z + 0.3, [2, 4, 3]);
  table(poker!, felt(64, 64, "#7a3440", "#7a3440", (ctx) => { for (let i = 0; i < 5; i++) card(ctx, 7 + i * 10, 25, [3, 8, 5, 12, 0][i]!); for (const [x, y] of [[14, 6], [36, 6], [14, 45], [36, 45]] as const) { card(ctx, x, y, 0); card(ctx, x + 5, y, 0); } })); chips(poker!.x - 0.3, 0.84, poker!.z + 0.32, [5, 3, 6, 2]);
  easel(kit, k, yard!, ["crash", "race"]);

  // 샹들리에
  for (const x of [-12.6, -6.4, 6.4, 12.6]) { k.still(add(box(0.05, 2.2, 0.05), k.gold, x, 7.7, 0.2)); k.still(add(new THREE.CylinderGeometry(0.8, 0.62, 0.1, 14), k.gold, x, 6.6, 0.2)); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; k.still(add(box(0.09, 0.2, 0.09), k.shade, x + Math.cos(a) * 0.72, 6.76, 0.2 + Math.sin(a) * 0.72)); } k.lamps.push([x, 4.8, 1]); }
  for (const x of [-10, -5.2, 0, 5.4, 9.9, 14.4]) k.lamps.push([x, 3.6, -3.4]);
  doorLamps(kit, k);
  const house = ["outfit.white-tuxedo", "shoes.boots"], looks: Record<keyof typeof DEALERS, readonly string[]> = { roulette: ["hair.part", "#2c2a3a", "face.wink", "hat.top", ...house], blackjack: ["hair.ponytail", "#8a4f3a", "face.smile", ...house], dice: ["hair.crop", "#4a4038", "face.calm", "glasses.gold-chain", ...house], hilo: ["hair.long-part", "#6a4a4a", "face.bright", ...house] };
  return {
    folk: Object.entries(DEALERS).map(([id, [x, z]]) => person(`dealer-${id}`, looks[id as keyof typeof DEALERS], x, z, id === "roulette" ? 0.24 : 0.36)), lamps: k.lamps,
    tick(elapsed, still) {
      wheel.rotation.z = -Math.floor(elapsed * 10) * 0.035;
      // 구슬이 못을 하나씩 튕기며 내려온다. 길은 떨어질 때마다 다르다.
      const drop = still ? 0 : Math.floor(elapsed / 3.2), t = still ? 0.4 : Math.min(1, (elapsed % 3.2) / 2.6), row = Math.min(ROWS, t * (ROWS + 1)), done = Math.floor(row);
      const lean = (n: number) => { let x = 0; for (let i = 0; i < n; i++) x += ((drop * 7 + i * i * 5 + i * 3 + (drop >> i)) % 2 ? 1 : -1) * 0.108; return x; };
      ball.position.set(plinko!.x + lean(done) + (lean(done + 1) - lean(done)) * (row - done), 3.2 - (row / ROWS) * 1.98 + Math.sin((row - done) * Math.PI) * 0.09, plinko!.z + 0.1);
    },
  };
}), background: "#1c0f1c", fog: ["#341c2a", 38, 78], sky: ["#dcb4b0", "#7a4438", 1.5], sun: ["#ffcf96", 1.9] });

// ---- 대결장 ----
/** 놀이마다 벽에 거는 깃발의 문양. 가로세로 9칸 */
export const DUEL_MOTIFS: Readonly<Record<string, string>> = {
  chess: "...##.... ..#####.. .####.##. ####..... ..####... ...####.. ..#####.. .#######. #########",
  janggi: "..#####.. .#.....#. #..#.#..# #.#####.# #...#...# #.#####.# #..#.#..# .#.....#. ..#####..",
  omok: "......##. ......##. ......... ...##.... ...##.... ......... ##....... ##....... .........",
  othello: "..#####.. .###...#. ####....# ####....# ####....# ####....# ####....# .###...#. ..#####..",
  alkkagi: "......... ......... .##...... ####.#..# ####..#.# ####.#..# .##...... ......... .........",
};
export const duelPlace = (): Place => ({ ...placeOf(PARLORS.duel, DUEL_HALF, PARLORS.duel.start, (kit) => {
  const { add, box, flat } = kit, paper = ["#d8c49c", "#cdb78c", "#b09a72"] as const;
  const { wall, glow } = wallOf(DUEL_HALF, paper, "duel", (ctx, g, at, h) => {
    // 불빛이 비치는 창호
    for (const x of [-14, -8.4, -2.8, 2.8, 8.4, 14]) for (const [c, sheet, bar, edge] of [[ctx, "#fbe9c0", "#6b4334", "#4a2c28"], [g, "#a87440", "#1c0e0c", "#000"]] as const) {
      const w = 58, H = 106, l = at(x) - w / 2, t = h - 146; c.fillStyle = edge; c.fillRect(l - 4, t - 4, w + 8, H + 8); c.fillStyle = bar; c.fillRect(l - 2, t - 2, w + 4, H + 4);
      for (const s of [0, 1]) { const X = l + s * 30; c.fillStyle = sheet; c.fillRect(X, t, 28, H); c.fillStyle = bar; for (let i = 6; i < 28; i += 7) c.fillRect(X + i, t, 1, 72); for (let y = 6; y < 72; y += 7) c.fillRect(X, t + y, 28, 1); c.fillRect(X, t + 72, 28, 3); c.fillRect(X, t + 92, 28, 2); for (const [a, b] of [[7, 80], [20, 80], [13, 85]] as const) c.fillRect(X + a, t + b, 2, 2); }
    }
  });
  const w = px(DUEL_HALF * 2), d = px(DEPTH), floor = paint(w, d, (ctx) => {
    const r = createRandom("maru"), tones = ["#a8764c", "#9c6b45", "#b38257", "#916240"];
    // 우물마루: 짧은 널을 긴 틀 사이에 끼운다.
    for (let x = 0; x < w; x += 72) { for (let y = 0; y < d; y += 12) { ctx.fillStyle = tones[r.int(4)]!; ctx.fillRect(x, y, 66, 12); ctx.fillStyle = "rgba(255,226,170,.2)"; ctx.fillRect(x, y, 66, 1); ctx.fillStyle = "rgba(50,24,24,.42)"; ctx.fillRect(x, y + 11, 66, 1); for (let i = 0; i < 4; i++) { ctx.fillStyle = "rgba(70,36,26,.22)"; ctx.fillRect(x + r.int(50), y + 2 + r.int(8), 8 + r.int(10), 1); } } ctx.fillStyle = "#7c5036"; ctx.fillRect(x + 66, 0, 6, d); ctx.fillStyle = "#93643f"; ctx.fillRect(x + 66, 0, 1, d); ctx.fillStyle = "#4e3028"; ctx.fillRect(x + 71, 0, 1, d); }
  });
  const k = shellOf(kit, DUEL_HALF, wall, glow, shell(px(DEPTH), px(WALL_H), paper, "duel-side"), 0, { floor, shade: ["#e6d0a0", "#dcc492", "#efdcb2"] });
  const red = k.grain(["#8a4a38", "#7e4132", "#965542"]), blueCloth = k.grain(["#4a628e", "#425882", "#546d9a"], 3), redCloth = k.grain(["#a8493f", "#9a4039", "#b55549"], 3);
  k.rug(redCloth, 0, 1.9, 2.8, 7.4);
  for (const x of [5.6, 11.2]) for (const s of [-1, 1]) { add(new THREE.CylinderGeometry(0.24, 0.27, 8.6, 12), red, s * x, 4.3, WALL_Z + 0.4); add(new THREE.CylinderGeometry(0.4, 0.46, 0.34, 10), k.cream, s * x, 0.17, WALL_Z + 0.45); }
  // 단청을 두른 들보
  const beam = paint(96, 14, (ctx) => { ctx.fillStyle = "#3f6a62"; ctx.fillRect(0, 0, 96, 14); ctx.fillStyle = "#a8493f"; ctx.fillRect(0, 0, 96, 2); ctx.fillRect(0, 12, 96, 2); for (let x = 0; x < 96; x += 24) { disc(ctx, x + 12, 7, 4, "#e6c88a"); disc(ctx, x + 12, 7, 3, "#a8493f"); ctx.fillStyle = "#e6c88a"; ctx.fillRect(x + 11, 6, 2, 2); ctx.fillStyle = "#6f9a86"; ctx.fillRect(x + 1, 4, 4, 6); ctx.fillStyle = "#4a628e"; ctx.fillRect(x + 19, 4, 4, 6); } });
  add(box(DUEL_HALF * 2, 0.62, 0.5), kit.matte(pixelTexture(beam, [DUEL_HALF / 2, 1])), 0, 6.9, WALL_Z + 0.45); add(box(DUEL_HALF * 2, 0.24, 0.66), red, 0, 7.34, WALL_Z + 0.45);

  // 가운데 큰북
  const skin = paint(56, 56, (ctx) => { disc(ctx, 28, 28, 28, "#4a2c28"); disc(ctx, 28, 28, 26, "#f1e0b8"); disc(ctx, 28, 28, 23, "#fbf0d0"); icon(ctx, "duel", 10, 10, 3, "#6b3a34", "#b5463e"); });
  const drum = add(new THREE.CylinderGeometry(1.25, 1.25, 0.9, 24), redCloth, 0, 3.95, WALL_Z + 0.75); drum.rotation.x = Math.PI / 2; k.still(add(k.plane(2.5, 2.5), k.cutout(skin, 0.18), 0, 3.95, WALL_Z + 1.22)); for (const s of [-1, 1]) add(box(0.2, 5.4, 0.2), red, s * 1.5, 2.7, WALL_Z + 0.75); add(box(3.5, 0.22, 0.3), red, 0, 5.4, WALL_Z + 0.75);

  const black = flat("#2e2836"), white = flat("#f3ead4"), boxwood = k.grain(["#dcb27a", "#d2a66c", "#e6c08c"], 3);
  const stone = (x: number, y: number, z: number, r: number, side: 0 | 1) => { const m = add(new THREE.SphereGeometry(r, 10, 6), side ? white : black, x, y, z); m.scale.y = 0.42; };
  const faces: Record<string, HTMLCanvasElement> = {
    chess: boardFace(68, 8, "#e6cf9f", "#6b4334", Array.from({ length: 64 }, (_, i) => [Math.floor(i / 8), i % 8, "#8f6448"] as const).filter(([r, c]) => (r + c) % 2)),
    janggi: boardFace(68, 9, "#e2b878", "#7a5230", [], true), omok: boardFace(68, 9, "#d9a95c", "#7a5230", [], true), othello: boardFace(68, 8, "#4f7f5a", "#2f5240", []), alkkagi: boardFace(68, 9, "#d0a05a", "#7a5230", [], true),
  };
  const spots: Record<string, readonly (readonly [col: number, row: number, side: 0 | 1])[]> = {
    chess: [[0, 0, 0], [2, 0, 0], [4, 0, 0], [7, 0, 0], [1, 1, 0], [3, 1, 0], [4, 3, 0], [6, 1, 0], [3, 4, 1], [5, 5, 1], [0, 6, 1], [2, 6, 1], [6, 6, 1], [4, 7, 1], [7, 7, 1], [1, 7, 1]],
    janggi: [[4, 1, 0], [0, 0, 0], [8, 0, 0], [2, 3, 0], [6, 3, 0], [1, 2, 0], [4, 7, 1], [0, 8, 1], [8, 8, 1], [2, 5, 1], [6, 5, 1], [7, 6, 1]],
    omok: [[4, 4, 0], [5, 3, 0], [3, 5, 0], [6, 2, 0], [5, 5, 1], [3, 3, 1], [4, 5, 1], [4, 3, 1], [2, 6, 1]], othello: [[3, 3, 1], [4, 4, 1], [3, 4, 0], [4, 3, 0], [2, 3, 0], [5, 4, 1], [5, 3, 0], [2, 4, 0], [4, 5, 1], [3, 2, 1]],
    alkkagi: [[1, 1, 0], [4, 1, 0], [7, 1, 0], [2.6, 3, 0], [1, 7, 1], [4, 7, 1], [7, 7, 1], [5.6, 5, 1]],
  };
  for (const { id, x, z } of DUEL_TABLES) {
    const top = 0.86, size = 1.62, cells = id === "chess" || id === "othello" ? 8 : 9;
    k.still(add(box(4, 0.06, 1.9), k.cream, x, 0.03, z)); k.still(add(box(3.8, 0.07, 1.7), id === "chess" ? redCloth : k.grain(["#6f8a7e", "#667f74", "#7a968a"], 3), x, 0.035, z));
    add(box(1.9, 0.14, 1.72), red, x, top - 0.16, z); for (const a of [-1, 1]) for (const b of [-1, 1]) add(box(0.2, 0.66, 0.2), k.dark, x + a * 0.78, 0.33, z + b * 0.68);
    add(box(size + 0.1, 0.12, size + 0.1), boxwood, x, top - 0.05, z); const face = k.still(add(k.plane(size, size), kit.matte(pixelTexture(faces[id]!)), x, top + 0.015, z)); face.rotation.x = -Math.PI / 2; face.receiveShadow = true;
    for (const [c, r, side] of spots[id]!) {
      const step = (size * 64) / 68 / cells, X = x + (c - (cells - 1) / 2) * step, Z = z + (r - (cells - 1) / 2) * step;
      if (id === "chess") { const tall = r === 0 || r === 7; add(new THREE.CylinderGeometry(0.05, 0.075, tall ? 0.24 : 0.14, 8), side ? white : black, X, top + (tall ? 0.13 : 0.08), Z); k.still(add(new THREE.SphereGeometry(0.055, 8, 6), side ? white : black, X, top + (tall ? 0.28 : 0.18), Z)); }
      else if (id === "janggi") { const big = c === 4 && (r === 1 || r === 7), R = big ? 0.12 : 0.085; add(new THREE.CylinderGeometry(R, R, 0.07, 8), boxwood, X, top + 0.05, Z); k.still(add(new THREE.CylinderGeometry(R * 0.6, R * 0.6, 0.075, 8), side ? flat("#3f7a68") : flat("#b5463e"), X, top + 0.052, Z)); }
      else stone(X, top + 0.05, Z, id === "alkkagi" ? 0.11 : 0.082, side);
    }
    // 마주 앉는 방석. 청과 홍이 겨룬다.
    for (const s of [-1, 1] as const) { add(box(0.8, 0.16, 0.8), s < 0 ? blueCloth : redCloth, x + s * 1.5, 0.15, z); k.still(add(box(0.16, 0.03, 0.16), k.gold, x + s * 1.5, 0.24, z)); }
    if (id === "chess") continue;
    const flag = paint(34, 62, (ctx) => { const cloth = x < 0 ? ["#4a628e", "#6480ac"] : ["#a8493f", "#c76a58"]; ctx.fillStyle = "#4a2c28"; ctx.fillRect(0, 0, 34, 3); ctx.fillStyle = cloth[0]!; ctx.fillRect(2, 3, 30, 52); for (let i = 0; i < 30; i++) ctx.fillRect(2 + i, 55, 1, 6 - Math.abs((i % 10) - 5)); ctx.fillStyle = cloth[1]!; ctx.fillRect(2, 3, 2, 52); disc(ctx, 17, 27, 13, "#f3e2b8"); DUEL_MOTIFS[id]!.split(" ").forEach((row, y) => [...row].forEach((c, X) => { if (c === "#") { ctx.fillStyle = "#4a2c34"; ctx.fillRect(8 + X * 2, 18 + y * 2, 2, 2); } })); ctx.fillStyle = "#e6c88a"; ctx.fillRect(4, 6, 26, 1); ctx.fillRect(4, 49, 26, 1); });
    k.still(add(k.plane(1.42, 2.58), k.cutout(flag, 0.12), x, 4.5, WALL_Z + 0.72));
  }
  for (const { x, z, w: W } of DUEL_BENCHES) { add(box(W, 0.14, 0.7), red, x, 0.5, z); add(box(W - 0.1, 0.1, 0.6), blueCloth, x, 0.6, z); for (const s of [-1, 1]) add(box(0.16, 0.44, 0.6), k.dark, x + s * (W / 2 - 0.2), 0.22, z); }
  for (const x of [-11.2, -5.6, 5.6, 11.2]) k.lamps.push([x, 3.4, -3]);
  k.lamps.push([0, 3.4, -3]);
  for (const x of [-7.5, 7.5]) k.pendant(x, 5.8, 1);
  doorLamps(kit, k);
  return { folk: [person("referee", ["hair.top-knot", "#c8c6c0", "face.calm", "outfit.hanbok-coat", "shoes.boots"], 2.75, -5.7)], lamps: k.lamps, tick() {} };
}), background: "#241a1c", fog: ["#4a3630", 38, 78], sky: ["#e8d8c0", "#8a6248", 1.5], sun: ["#ffdca8", 1.9] });
