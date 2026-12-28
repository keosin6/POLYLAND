import * as THREE from "three";
import { createRandom } from "@/games/sdk/rng";
import { lookFromItems } from "@/modules/avatar/catalog";
import { ICONS, isIconName, type IconName } from "@/ui/PixelIcon";
import { paint, pixelTexture, PPU, speckled } from "../pixels";
import { blockedIn, PODIUM, ROOMS, STAND_SIZE, STANDS, STEPS } from "../rooms";
import type { Place, Stage, StageKit, Standing } from "../stage";

/** 전당에 세울 사람들. podium은 종합 1위부터 3위, champions는 받침대마다의 1위다. */
export interface HallCast { podium: readonly (readonly string[])[]; champions: Readonly<Record<string, readonly string[]>> }

const HALF = 22, WALL_Z = -7.3, WALL_H = 9.6, FRONT = 6.6;
const GOLD = ["#fbe3a0", "#e0b055", "#b07a35", "#6f4629"] as const;
type Ctx = CanvasRenderingContext2D;
/** 빛이 위에서 드는 금빛 띠 */
const trim = (ctx: Ctx, x: number, y: number, w: number, h: number) => {
  GOLD.forEach((color, i) => { ctx.fillStyle = color; const at = Math.round((h * i) / 4); ctx.fillRect(x, y + at, w, Math.round((h * (i + 1)) / 4) - at); });
};
/** 위가 둥근 창이나 벽감. inset만큼 안쪽을 칠한다. */
const arch = (ctx: Ctx, cx: number, top: number, w: number, h: number, color: string, inset = 0) => {
  const r = w / 2 - inset;
  ctx.fillStyle = color;
  for (let y = 0; y < r; y++) { const half = Math.round(Math.sqrt(r * r - (r - y) ** 2)); ctx.fillRect(cx - half, top + inset + y, half * 2, 1); }
  ctx.fillRect(cx - Math.round(r), top + Math.round(w / 2), Math.round(r) * 2, h - Math.round(w / 2));
};

/** 결이 흐르는 대리석 바닥. 두 색 판을 엇갈려 깔고 금빛 선으로 테를 두른다. */
function marble(w: number, h: number) {
  const r = createRandom("hall-floor"), T = 36;
  return paint(w, h, (ctx) => {
    for (let ty = 0; ty * T < h; ty++) for (let tx = 0; tx * T < w; tx++) {
      const dark = (tx + ty) % 2, tones = dark ? ["#6a5f7c", "#75698a", "#5f5570", "#857899"] : ["#cbbba9", "#d7c8b4", "#bdac9d", "#e4d7c3"];
      const x = tx * T, y = ty * T;
      ctx.fillStyle = tones[0]!; ctx.fillRect(x, y, T, T);
      for (let i = 0; i < 26; i++) { ctx.fillStyle = tones[1 + r.int(2)]!; ctx.fillRect(x + r.int(T - 6), y + r.int(T), 2 + r.int(8), 1); }
      // 비스듬히 지나가는 돌결
      let vx = x + r.int(T), vy = y;
      ctx.fillStyle = tones[3]!;
      while (vy < y + T && vx >= x && vx < x + T) { ctx.fillRect(vx, vy, 1 + r.int(2), 1); vy++; vx += r.int(3) - (dark ? 0 : 2); }
      ctx.fillStyle = "rgba(255,246,226,.28)"; ctx.fillRect(x, y, T, 1); ctx.fillRect(x, y, 1, T);
      ctx.fillStyle = "rgba(38,22,50,.38)"; ctx.fillRect(x, y + T - 1, T, 1); ctx.fillRect(x + T - 1, y, 1, T);
    }
  });
}

/** 뒷벽. 아래는 나무 판, 위는 무늬 벽지이고 받침대마다 벽감이, 그 위에는 저녁 하늘이 비치는 창이 있다. */
function backWall(niches: readonly number[]) {
  const w = HALF * 2 * PPU, h = Math.round(WALL_H * PPU), r = createRandom("hall-wall"), at = (x: number) => Math.round((x + HALF) * PPU);
  const glow = paint(w, h, (ctx) => { ctx.fillStyle = "#000"; ctx.fillRect(0, 0, w, h); }), g = glow.getContext("2d")!;
  const wall = paint(w, h, (ctx) => {
    ctx.fillStyle = "#3d3763"; ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 24) for (let x = (y / 24) % 2 ? 12 : 0; x < w; x += 24) {
      ctx.fillStyle = "#4a4376"; for (const [dx, dy, k] of [[11, 3, 2], [9, 5, 6], [10, 7, 4], [11, 9, 2], [6, 8, 3], [15, 8, 3]] as const) ctx.fillRect(x + dx, y + dy, k, 2);
      ctx.fillStyle = "#33305a"; ctx.fillRect(x + 11, y + 13, 2, 5); ctx.fillRect(x + 9, y + 15, 6, 1);
    }
    for (let i = 0; i < 1500; i++) { ctx.fillStyle = r.next() < 0.5 ? "rgba(255,226,190,.05)" : "rgba(20,10,40,.1)"; ctx.fillRect(r.int(w), r.int(h), 2 + r.int(6), 1); }
    trim(ctx, 0, 8, w, 8); ctx.fillStyle = "#2b2647"; ctx.fillRect(0, 0, w, 8); ctx.fillRect(0, 16, w, 3);
    for (let x = 0; x < w; x += 12) { ctx.fillStyle = GOLD[1]; ctx.fillRect(x + 3, 19, 6, 3); ctx.fillStyle = GOLD[2]; ctx.fillRect(x + 4, 22, 4, 2); }
    // 나무 판
    const base = h - 54;
    ctx.fillStyle = "#5b3b3c"; ctx.fillRect(0, base, w, 54);
    for (let x = 0; x < w; x += 32) {
      ctx.fillStyle = "#3f2830"; ctx.fillRect(x + 4, base + 10, 24, 32);
      ctx.fillStyle = "#6f4a45"; ctx.fillRect(x + 6, base + 12, 22, 30);
      ctx.fillStyle = "#87604f"; ctx.fillRect(x + 6, base + 12, 22, 1); ctx.fillRect(x + 6, base + 12, 1, 30);
    }
    trim(ctx, 0, base, w, 5); ctx.fillStyle = "#33202b"; ctx.fillRect(0, h - 6, w, 6);
    // 벽감과 그 위의 창
    for (const n of niches) {
      const cx = at(n);
      arch(ctx, cx, h - 116, 62, 112, GOLD[2]); arch(ctx, cx, h - 116, 62, 112, GOLD[1], 2); arch(ctx, cx, h - 116, 62, 112, "#241d3e", 4);
      ctx.fillStyle = "#312850"; for (let y = h - 96; y < h - 8; y += 8) ctx.fillRect(cx - 20, y, 40, 3);
      ctx.fillStyle = "#4a3d6e"; ctx.fillRect(cx - 12, h - 104, 24, 2); ctx.fillRect(cx - 18, h - 98, 36, 1);
      arch(ctx, cx, h - 196, 40, 66, "#2b2140"); arch(ctx, cx, h - 196, 40, 66, GOLD[2], 1);
      for (const [c, sky] of [[ctx, ["#6c6cae", "#a07eae", "#e09a86", "#ffcb84"]], [g, ["#3d3d78", "#6b4d78", "#a8644e", "#d99348"]]] as const) {
        arch(c, cx, h - 196, 40, 66, sky[0]!, 4);
        sky.forEach((color, i) => { if (!i) return; c.fillStyle = color; c.fillRect(cx - 16, h - 196 + 20 + (i - 1) * 15, 32, i === 3 ? 16 : 15); });
        c.fillStyle = c === g ? "#000" : "#3a2b48"; c.fillRect(cx - 1, h - 192, 2, 62); c.fillRect(cx - 16, h - 172, 32, 2); c.fillRect(cx - 16, h - 152, 32, 2);
      }
      trim(ctx, cx - 23, h - 130, 46, 4);
    }
    // 바닥에 가까울수록 어두워진다.
    for (let i = 0; i < 4; i++) { ctx.fillStyle = "rgba(24,12,40,.12)"; ctx.fillRect(0, h - 40 + i * 10, w, 40 - i * 10); }
  });
  return { wall, glow };
}

/** 단상 뒤의 둥근 색유리 창 */
function roseWindow() {
  const R = 58, colors = ["#f7c873", "#e08a5f", "#c75f6c", "#7d6bb8", "#5b8fc0", "#8fc09a"];
  return paint(R * 2, R * 2, (ctx) => {
    for (let y = 0; y < R * 2; y++) for (let x = 0; x < R * 2; x++) {
      const dx = x - R + 0.5, dy = y - R + 0.5, d = Math.hypot(dx, dy);
      if (d > R) continue;
      const a = ((Math.atan2(dy, dx) / Math.PI / 2 + 1) * 12) % 12, slice = Math.floor(a), edge = Math.min(a - slice, 1 - (a - slice)) * d;
      const ring = d > 52 ? -1 : d > 34 ? 2 : d > 16 ? 1 : 0;
      const lead = edge < 1.6 && ring > 0 || Math.abs(d - 34) < 1.3 || Math.abs(d - 16) < 1.3 || (ring === 2 && Math.abs(Math.hypot(d - 43, edge < 40 ? (a - slice - 0.5) * d * 0.5 : 9) - 7) < 0.9);
      ctx.fillStyle = ring < 0 ? GOLD[d > 56 ? 3 : d > 54 ? 1 : 2] : lead ? "#33243f" : ring === 0 ? (Math.abs(dx) + Math.abs(dy) < 12 || Math.abs(dx) < 3 || Math.abs(dy) < 3 ? "#fff0bd" : "#f0b45e") : colors[(slice + ring * 2 + (ring === 2 && Math.hypot(d - 43, (a - slice - 0.5) * d * 0.5) < 7 ? 3 : 0)) % 6]!;
      ctx.fillRect(x, y, 1, 1);
    }
  });
}

/** 순위를 새긴 금빛 명판. 게임 아이콘을 두 배로 새긴다. */
const plaque = (icon: IconName) => paint(36, 15 + 13, (ctx, w, h) => {
  ctx.fillStyle = "#4a2f35"; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = GOLD[2]; ctx.fillRect(1, 1, w - 2, h - 2);
  ctx.fillStyle = "#3a2742"; ctx.fillRect(3, 3, w - 6, h - 6);
  ICONS[icon].forEach((row, y) => [...row].forEach((c, x) => { if (c === ".") return; ctx.fillStyle = c === "o" ? "#ffe3a0" : "#d9a552"; ctx.fillRect(6 + x * 2, 2 + y * 2, 2, 2); }));
});
const banner = (color: readonly [string, string, string], mark: string) => paint(30, 84, (ctx) => {
  for (let x = 0; x < 30; x++) { const deep = 84 - Math.abs(x - 14.5) * 0.9; ctx.fillStyle = color[x % 10 < 2 ? 2 : x % 10 < 5 ? 0 : 1]!; ctx.fillRect(x, 0, 1, deep); ctx.fillStyle = GOLD[1]; ctx.fillRect(x, deep - 3, 1, 3); }
  trim(ctx, 0, 0, 30, 5);
  ctx.fillStyle = GOLD[1]; ctx.fillRect(2, 5, 1, 64); ctx.fillRect(27, 5, 1, 64);
  ctx.fillStyle = mark;
  for (const [y, half] of [[26, 1], [27, 1], [28, 2], [29, 2], [30, 9], [31, 8], [32, 7], [33, 6], [34, 5], [35, 5], [36, 6], [37, 6], [38, 7], [39, 7]] as const) ctx.fillRect(15 - half, y, half * 2, 1);
  ctx.fillStyle = color[1]; ctx.fillRect(12, 38, 6, 2);
});
/** 아직 주인이 없는 받침대에 놓는 빈 우승컵 */
const cup = () => paint(26, 30, (ctx) => {
  const row = (y: number, half: number, h = 1) => { for (let i = 0; i < h; i++) { ctx.fillStyle = "#5d5672"; ctx.fillRect(13 - half, y + i, half * 2, 1); ctx.fillStyle = "#8d86a3"; ctx.fillRect(13 - half + 1, y + i, Math.ceil(half * 0.6), 1); ctx.fillStyle = "#453f59"; ctx.fillRect(13 + half - 2, y + i, 2, 1); } };
  ctx.fillStyle = "#6f6886"; for (const x of [2, 21]) { ctx.fillRect(x, 5, 3, 2); ctx.fillRect(x === 2 ? 2 : 22, 7, 2, 6); ctx.fillRect(x, 13, 3, 2); }
  row(2, 9, 2); row(4, 8, 8); row(12, 7, 3); row(15, 5, 2); row(17, 2, 5); row(22, 4, 2); row(24, 7, 4);
});
const shaft = () => paint(16, 64, (ctx) => { for (let y = 0; y < 64; y += 4) for (let x = 0; x < 16; x += 2) { const a = Math.round((1 - y / 64) * (1 - Math.abs(x - 7) / 9) * 6) / 6; ctx.fillStyle = `rgba(255,214,150,${a})`; ctx.fillRect(x, y, 2, 4); } });

export const hallPlace = (cast: HallCast): Place => ({
  background: "#17122a", fog: ["#241c3c", 34, 70], sky: ["#a99ad6", "#6a4a4e", 1.5], sun: ["#ffd3a0", 2.1], lamp: ["#ffb566", 12, 9],
  start: ROOMS.hall.start, facingIn: true,
  room: { x0: -HALF - 0.4, x1: HALF + 0.4, z0: -4.4, z1: 0.9 },
  blocked: (x, z) => blockedIn(ROOMS.hall, x, z),
  build: (kit) => buildHall(kit, cast),
});

function buildHall({ add, box, matte, scene }: StageKit, cast: HallCast): Stage {
  const stone = matte(pixelTexture(speckled(["#cdbfae", "#bfb0a1", "#ddd0bd", "#a99a92"], 48, 5)));
  const shade = matte(pixelTexture(speckled(["#8f8390", "#7f7484", "#9f929b"], 48, 5)));
  const gold = new THREE.MeshStandardMaterial({ color: "#e2ad50", roughness: 0.35, metalness: 0.55, emissive: "#7a4a18", emissiveIntensity: 0.5 });
  const wood = matte(pixelTexture(speckled(["#5b3b3c", "#4b3034", "#6f4a45"], 24, 6))), velvet = matte(pixelTexture(speckled(["#8e3143", "#7c2939", "#a13c4b"], 48, 3)));
  const still = <T extends THREE.Mesh>(mesh: T) => { mesh.castShadow = false; return mesh; };
  const plane = (w: number, h: number) => new THREE.PlaneGeometry(w, h);
  const cutout = { alphaTest: 0.5, side: THREE.DoubleSide } as const;

  // ---- 바닥과 양탄자 ----
  const depth = FRONT - WALL_Z, floor = still(add(plane(HALF * 2, depth), matte(pixelTexture(marble(HALF * 2 * PPU, Math.round(depth * PPU))), { roughness: 0.42 }), 0, 0, (FRONT + WALL_Z) / 2));
  floor.rotation.x = -Math.PI / 2;
  still(add(box(HALF * 2 + 0.8, 0.5, 0.5), shade, 0, -0.26, FRONT + 0.25));
  const carpet = (x: number, z: number, w: number, d: number) => { still(add(box(w, 0.05, d), gold, x, 0.01, z)); still(add(box(w - 0.24, 0.06, d - 0.24), velvet, x, 0.015, z)); };
  carpet(0, 1.6, 3.4, 9.6);
  for (const s of [-1, 1]) carpet(s * 11.4, -2.1, 19, 1.9);

  // ---- 벽 ----
  const niches = STANDS.filter((s) => s.z < -4).map((s) => s.x), { wall, glow } = backWall(niches);
  const paper = matte(pixelTexture(wall), { emissiveMap: pixelTexture(glow), emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.85 });
  still(add(plane(HALF * 2, WALL_H), paper, 0, WALL_H / 2, WALL_Z));
  const flank = matte(pixelTexture(backWall([]).wall, [depth / (HALF * 2), 1]));
  for (const s of [-1, 1]) { still(add(plane(depth, WALL_H), flank, s * HALF, WALL_H / 2, (FRONT + WALL_Z) / 2)).rotation.y = (-s * Math.PI) / 2; still(add(box(0.6, WALL_H + 0.3, 0.6), wood, s * (HALF + 0.3), WALL_H / 2, FRONT)); }
  const pillars = [...new Set([3.4, ...niches.map(Math.abs).sort((a, b) => a - b).map((x) => x + 1.6)])];
  for (const px of pillars.flatMap((x) => [-x, x])) {
    const z = WALL_Z + 0.45, slim = Math.abs(px) !== 5 && Math.abs(px) > 4 ? 0.26 : 0.42;
    add(box(slim * 2.9, 0.5, slim * 2.6), stone, px, 0.25, z);
    add(new THREE.CylinderGeometry(slim, slim * 1.12, 6.6, 10), stone, px, 3.7, z);
    still(add(new THREE.CylinderGeometry(slim * 1.2, slim * 1.2, 0.16, 10), gold, px, 0.62, z));
    still(add(new THREE.CylinderGeometry(slim * 1.5, slim * 1.05, 0.44, 10), gold, px, 7.05, z));
    still(add(box(slim * 3.2, 0.3, slim * 2.8), stone, px, 7.4, z));
  }

  // ---- 단상 ----
  const glass = pixelTexture(roseWindow());
  still(add(new THREE.CircleGeometry(2.42, 32), new THREE.MeshStandardMaterial({ map: glass, emissive: "#ffffff", emissiveMap: glass, emissiveIntensity: 0.8 }), 0, 6.1, WALL_Z + 0.06));
  const drape = pixelTexture(banner(["#8e3143", "#74273a", "#a84452"], "#f3cf82"));
  for (const s of [-1, 1]) still(add(plane(1.25, 3.5), matte(drape, cutout), s * 2.05, 2.7, WALL_Z + 0.14));
  still(add(box(PODIUM.w, 0.22, PODIUM.d), stone, PODIUM.x, 0.11, PODIUM.z)).receiveShadow = true;
  STEPS.forEach(([x, z, h], i) => {
    add(box(2.3, h - 0.2, 1.7), i ? shade : stone, x, 0.2 + (h - 0.2) / 2, z);
    still(add(box(2.42, 0.12, 1.82), gold, x, h - 0.06, z));
    still(add(box(2.1, 0.05, 1.5), velvet, x, h + 0.005, z));
    const digit = paint(20, 20, (ctx) => {
      ctx.fillStyle = "#4a2f35"; ctx.fillRect(3, 0, 14, 20); ctx.fillRect(1, 2, 18, 16); ctx.fillRect(0, 4, 20, 12);
      ctx.fillStyle = ["#f6cf74", "#d5d8e2", "#d79a68"][i]!; ctx.fillRect(4, 1, 12, 18); ctx.fillRect(2, 3, 16, 14); ctx.fillRect(1, 5, 18, 10);
      ctx.fillStyle = "#4a2f35"; [..."010110010010111 111001111100111 111001111001111".split(" ")[i]!].forEach((on, k) => { if (on === "1") ctx.fillRect(7 + (k % 3) * 2, 5 + Math.floor(k / 3) * 2, 2, 2); });
    });
    still(add(plane(0.5, 0.5), matte(pixelTexture(digit), cutout), x, (h + 0.12) / 2 + 0.04, z + 0.87));
  });
  // 금빛 기둥과 늘어진 줄
  for (const x of [-4.35, 4.35]) {
    for (const z of [-6.1, -3.7]) { add(new THREE.CylinderGeometry(0.05, 0.06, 0.85, 6), gold, x, 0.43, z); still(add(new THREE.CylinderGeometry(0.17, 0.2, 0.07, 8), gold, x, 0.04, z)); still(add(box(0.14, 0.14, 0.14), gold, x, 0.9, z)); }
    for (let i = -5; i <= 5; i++) still(add(box(0.07, 0.07, 0.24), velvet, x, 0.6 + (i * i) / 110, -4.9 + i * 0.22));
  }

  // ---- 받침대 ----
  const { w, h, d } = STAND_SIZE, empty = matte(pixelTexture(cup()), cutout);
  for (const { id, x, z } of STANDS) {
    add(box(w, 0.14, d), shade, x, 0.07, z);
    add(box(w - 0.24, h - 0.2, d - 0.22), stone, x, h / 2, z);
    still(add(box(w - 0.06, 0.1, d - 0.06), gold, x, h - 0.05, z)).receiveShadow = true;
    const icon: IconName = id === "week" ? "hall" : id === "achievements" ? "flag" : isIconName(id) ? id : "arcade";
    still(add(plane(0.62, 0.48), matte(pixelTexture(plaque(icon)), { emissive: "#ffcf7a", emissiveIntensity: 0.06 }), x, h / 2 + 0.02, z + d / 2 - 0.09));
    if (!cast.champions[id]) still(add(plane(1.08, 1.25), empty, x, h + 0.62, z));
  }

  // ---- 등불, 샹들리에, 화분 ----
  const flame = new THREE.MeshStandardMaterial({ color: "#ffe2a6", emissive: "#ffb45a", emissiveIntensity: 1.9 });
  const lamps: [number, number, number][] = [];
  for (const px of [-19.4, -13, -6.6, 6.6, 13, 19.4]) {
    // 벽감 사이 기둥의 등
    const x = px + Math.sign(px) * 1.6, z = WALL_Z + 0.95;
    if (Math.abs(x) > HALF - 0.6) continue;
    still(add(box(0.12, 0.5, 0.3), gold, x, 3.1, z - 0.1)); still(add(box(0.3, 0.36, 0.26), flame, x, 3.45, z)); still(add(box(0.4, 0.08, 0.34), gold, x, 3.67, z));
    lamps.push([x, 3.4, z + 0.5]);
  }
  for (const x of [-19.8, -13, -5.6, 5.6, 13, 19.8]) {
    // 바깥 줄 사이의 키 큰 촛대
    const z = x === -5.6 || x === 5.6 ? -0.3 : 1;
    if (STANDS.some((s) => s.z > 0 && Math.abs(s.x - x) < 1.3)) continue;
    add(new THREE.CylinderGeometry(0.06, 0.08, 1.7, 6), gold, x, 0.9, z); still(add(new THREE.CylinderGeometry(0.24, 0.3, 0.1, 8), gold, x, 0.05, z)); still(add(box(0.7, 0.06, 0.12), gold, x, 1.72, z));
    for (const s of [-0.3, 0, 0.3]) { still(add(box(0.09, 0.22, 0.09), stone, x + s, 1.86, z)); still(add(box(0.08, 0.14, 0.08), flame, x + s, 2.04, z)); }
    lamps.push([x, 2.2, z + 0.2]);
  }
  for (const x of [-13, 0, 13]) {
    const z = -3.6, y = 6.7;
    still(add(new THREE.TorusGeometry(1.05, 0.07, 5, 14), gold, x, y, z)).rotation.x = Math.PI / 2;
    still(add(new THREE.CylinderGeometry(0.05, 0.05, 3, 5), gold, x, y + 1.5, z)); still(add(box(0.3, 0.4, 0.3), gold, x, y, z));
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; still(add(box(0.13, 0.26, 0.13), flame, x + Math.cos(a) * 1.05, y + 0.2, z + Math.sin(a) * 1.05)); }
  }
  const leaf = matte(pixelTexture(speckled(["#5f7d48", "#4a673f", "#7b9a56", "#3a5338"], 48, 3)));
  for (const x of [-4.1, 4.1]) {
    add(new THREE.CylinderGeometry(0.38, 0.28, 0.6, 8), gold, x, 0.3, 4.9);
    for (const [y, r] of [[0.95, 0.52], [1.45, 0.42], [1.9, 0.28]] as const) add(new THREE.SphereGeometry(r, 7, 5), leaf, x, y, 4.9);
  }
  // 문간의 깔개
  still(add(box(2.6, 0.08, 0.9), wood, 0, 0.03, 5.9));

  // ---- 창으로 드는 빛줄기 ----
  const beam = new THREE.MeshBasicMaterial({ map: pixelTexture(shaft()), transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
  const beams = niches.filter((_, i) => i % 4 < 2).map((x) => { const mesh = new THREE.Mesh(plane(1.6, 6.4), beam); mesh.position.set(x + 0.7, 3.5, WALL_Z + 2.1); mesh.rotation.set(-0.6, 0, 0.22); mesh.userData.moves = true; mesh.renderOrder = 3; scene.add(mesh); return mesh; });

  const folk: Standing[] = [
    ...cast.podium.slice(0, 3).map((items, i): Standing => ({ id: `podium${i}`, look: lookFromItems(items), path: [[STEPS[i]![0], STEPS[i]![1]]], y: STEPS[i]![2] + 0.02 })),
    ...STANDS.flatMap(({ id, x, z }): Standing[] => (cast.champions[id] ? [{ id, look: lookFromItems(cast.champions[id]), path: [[x, z]], y: h }] : [])),
  ];
  return {
    folk, lamps,
    tick(elapsed) { beam.opacity = 0.15 + Math.sin(elapsed * 0.5) * 0.035; beams.forEach((b, i) => { b.scale.x = 1 + Math.sin(elapsed * 0.35 + i) * 0.08; }); },
  };
}
