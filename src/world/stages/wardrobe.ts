import * as THREE from "three";
import { createRandom } from "@/games/sdk/rng";
import { lookFromItems, type DressSlot } from "@/modules/avatar/catalog";
import { moves } from "../merge";
import { paint, pixelTexture, PPU } from "../pixels";
import type { Place, Standing } from "../stage";
import { CHEST, CLOSET, CLOSETS, MIRROR, MIRROR_ID, TAILOR, WARDROBE, WARDROBE_HALF as HALF } from "../wardrobe";
import { GOODS_PPU, goodsPicture, shelve } from "./goods";
import { DEPTH, herringbone, placeOf, shell, shellOf, WALL_H } from "./library";
import { parcel, spread } from "./shop";
import { signBoard, SIGNS } from "./signs";
import { arch, GOLD, trim } from "./trim";

const PAPER = ["#8a5a6c", "#99687a", "#5f3b4c"] as const, FLOOR = ["#a87a58", "#9c6e4f", "#b48763", "#916548"];
const VELVET = ["#7a2f48", "#8f3b54", "#5e2239", "#a64c62"] as const;
/** 옷장 하나에 그려 두는 물건의 수. 나머지는 카드에서 본다. */
const SHOWN = 36;

/** 거울이 뚫려 있는 뒷벽 */
function mirrorWall() {
  const w = Math.round(HALF * 2 * PPU), h = Math.round(WALL_H * PPU), W = Math.round(MIRROR.w * PPU), H = Math.round(MIRROR.h * PPU), cx = Math.round(w / 2 + MIRROR.x * PPU), top = h - H;
  return paint(w, h, (ctx) => {
    ctx.drawImage(shell(w, h, PAPER, "wardrobe"), 0, 0);
    // 거울 위의 커튼 상자와 양옆으로 걷어 둔 벨벳
    const reach = W / 2 + 26, rail = top - 34;
    for (const s of [-1, 1]) for (let y = 0; y < h - rail; y++) {
      const t = y / (h - rail), fold = Math.round(30 - Math.sin(Math.min(1, t * 1.25) * Math.PI) * 13);
      for (let x = 0; x < fold; x++) { ctx.fillStyle = VELVET[[0, 1, 3, 1, 0, 2][Math.floor(x + t * 6) % 6]!]!; ctx.fillRect(cx + s * (reach - x) - (s > 0 ? 1 : 0), rail + y, 1, 1); }
    }
    for (const s of [-1, 1]) trim(ctx, cx + s * (reach - 9) - 9, rail + Math.round((h - rail) * 0.42), 18, 5);
    for (let x = -reach; x < reach; x++) { const swag = Math.round(20 + Math.sin((((x + reach) % 36) / 36) * Math.PI) * 11); for (let y = 0; y < swag; y++) { ctx.fillStyle = y > swag - 3 ? GOLD[2] : VELVET[[1, 0, 1, 3, 1, 2][Math.floor((x + reach) / 3 + y / 5) % 6]!]!; ctx.fillRect(cx + x, rail + y, 1, 1); } }
    trim(ctx, cx - reach - 6, rail - 6, (reach + 6) * 2, 8);
    // 금테. 안쪽은 비워 벽 너머가 보이게 한다.
    arch(ctx, cx, top - 9, W + 18, H + 9, "#3a2030"); arch(ctx, cx, top - 8, W + 16, H + 8, GOLD[2]); arch(ctx, cx, top - 7, W + 14, H + 7, GOLD[1]); arch(ctx, cx, top - 4, W + 8, H + 4, GOLD[2]); arch(ctx, cx, top - 2, W + 4, H + 2, GOLD[3]);
    ctx.globalCompositeOperation = "destination-out"; arch(ctx, cx, top, W, H, "#000"); ctx.globalCompositeOperation = "source-over";
  });
}

export interface WardrobeCast { /** 칸마다 가진 아이템. 앞의 것부터 옷장에 보인다. */ goods: Readonly<Partial<Record<DressSlot, readonly string[]>>> }

export const wardrobePlace = (cast: WardrobeCast): Place => placeOf(WARDROBE, HALF, WARDROBE.start, (kit) => {
  const { add, box, matte } = kit, high = Math.round(WALL_H * PPU);
  const k = shellOf(kit, HALF, mirrorWall(), null, shell(Math.round(DEPTH * PPU), high, PAPER, "wardrobe-side"), 0, { floor: herringbone(Math.round(HALF * 2 * PPU), Math.round(DEPTH * PPU), FLOOR), shade: ["#a86a78", "#9c5f6d", "#b47684"], hole: true });
  const ivory = k.grain(["#efe0c8", "#e4d2b6", "#f6ead6"], 4), rose = k.grain([VELVET[0], VELVET[1], VELVET[2]], 3), blush = k.grain(["#d9a7a4", "#cf9a9a", "#e3b5af"], 3);
  const D = GOODS_PPU, px = (n: number) => Math.round(n * D);
  const place = (canvas: HTMLCanvasElement, x: number, y: number, z: number, strength = 0.22) => k.still(add(k.plane(canvas.width / D, canvas.height / D), k.cutout(canvas, strength), x, y + canvas.height / D / 2, z));

  // ---- 거울 너머의 방 ----
  const { x: mx, z: mz, w: mw, h: mh, depth } = MIRROR, wide = 13;
  k.still(add(k.plane(wide, depth), matte(pixelTexture(herringbone(wide * PPU, Math.round(depth * PPU), ["#866a62", "#7c6059", "#90746a", "#735751"]))), mx, -0.005, mz - depth / 2)).rotation.x = -Math.PI / 2;
  const far = paint(wide * PPU, high, (ctx, w, h) => {
    ctx.drawImage(shell(w, h, ["#6d5268", "#785d73", "#4c384c"], "wardrobe-far"), 0, 0);
    arch(ctx, w / 2, h - 104, 66, 104, "#3a2030"); arch(ctx, w / 2, h - 104, 66, 104, GOLD[2], 3); arch(ctx, w / 2, h - 104, 66, 104, "#6b4a50", 5);
    ctx.fillStyle = "#4a3038"; ctx.fillRect(w / 2 - 1, h - 98, 2, 98); ctx.fillStyle = GOLD[1]; ctx.fillRect(w / 2 - 6, h - 46, 3, 5); ctx.fillRect(w / 2 + 3, h - 46, 3, 5);
  });
  k.still(add(k.plane(wide, WALL_H), matte(pixelTexture(far)), mx, WALL_H / 2, mz - depth));
  k.still(add(box(2.4, 0.04, depth), blush, mx, 0, mz - depth / 2));
  // 유리에 비스듬히 지나가는 빛
  const sheen = pixelTexture(paint(Math.round(mw * PPU), Math.round(mh * PPU), (ctx, w, h) => {
    arch(ctx, w / 2, 0, w, h, "rgba(168,196,232,.03)");
    ctx.globalCompositeOperation = "source-atop";
    for (const [from, width, alpha] of [[24, 16, 0.12], [46, 5, 0.1], [112, 9, 0.08]] as const) { ctx.fillStyle = `rgba(255,250,240,${alpha})`; for (let y = 0; y < h; y += 2) ctx.fillRect(from + Math.round((h - y) * 0.42) - 26, y, width, 2); }
  }));
  const glass = moves(k.still(add(k.plane(mw, mh), new THREE.MeshBasicMaterial({ map: sheen, transparent: true, depthWrite: false, fog: false }), mx, mh / 2, mz + 0.02)));
  glass.renderOrder = 6;
  // 테를 따라 박은 전구
  const bulb = new THREE.MeshStandardMaterial({ color: "#fff0cc", emissive: "#ffd89a", emissiveIntensity: 1.1 }), radius = mw / 2 + 0.2, spring = mh - mw / 2;
  const bulbs: [number, number][] = [...[0.9, 1.7, 2.45].flatMap((y): [number, number][] => [[-radius, y], [radius, y]]), ...Array.from({ length: 9 }, (_, i): [number, number] => { const a = (Math.PI * i) / 8; return [Math.cos(a) * radius, spring + Math.sin(a) * radius]; })];
  for (const [x, y] of bulbs) k.still(add(new THREE.SphereGeometry(0.1, 8, 6), bulb, mx + x, y, mz + 0.14));
  k.lamps.push([mx, 3.6, mz + 1.6], [mx, 3.6, mz - 2]);

  // ---- 바닥의 깔개와 단 ----
  const disc = (r: number, y: number, material: THREE.Material, z: number) => k.still(add(new THREE.CylinderGeometry(r, r, 0.03, 32), material, mx, y, z));
  k.rug(blush, 0, 1.8, 2.6, 7.4);
  disc(2.35, 0.03, k.gold, -4.4); disc(2.22, 0.045, rose, -4.4); disc(1.5, 0.06, blush, -4.4);
  for (const s of [-1, 1]) k.rug(rose, s * 10.6, -3.7, 14.6, 1.7);

  // ---- 옷장 ----
  for (const { slot, kind, x, z } of CLOSETS) {
    const { motif, cloth } = SIGNS[slot], goods = (cast.goods[slot] ?? []).slice(0, SHOWN).flatMap((id) => goodsPicture(id) ?? []), tall = (row: readonly HTMLCanvasElement[]) => Math.max(...row.map((c) => c.height)) + 5;
    if (kind === "wall") {
      const { w, h, d } = CLOSET, y = 0.5, inside = w - 0.3, back = z - d / 2 + 0.1;
      add(box(w, y, d), ivory, x, y / 2, z); k.still(add(box(w + 0.1, 0.07, d + 0.1), k.gold, x, y, z));
      // 서랍
      for (const s of [-1, 1]) { k.still(add(box(w / 2 - 0.2, 0.3, 0.04), blush, x + s * (w / 4), 0.25, z + d / 2 + 0.01)); k.still(add(box(0.3, 0.06, 0.06), k.gold, x + s * (w / 4), 0.27, z + d / 2 + 0.05)); }
      k.still(add(k.plane(inside, h), k.dark, x, y + h / 2, back));
      for (const s of [-1, 1]) {
        add(box(0.16, h, d), ivory, x + s * (w / 2 - 0.08), y + h / 2, z);
        // 활짝 열어 둔 문
        const door = add(box(0.1, h - 0.1, 0.86), ivory, x + s * (w / 2 + 0.16), y + h / 2, z + d / 2 + 0.36); door.rotation.y = s * 0.42;
      }
      add(box(w + 0.1, 0.18, d + 0.08), ivory, x, y + h + 0.09, z); k.still(add(box(w + 0.2, 0.07, d + 0.16), k.gold, x, y + h + 0.2, z));
      add(box(w * 0.62, 0.3, d * 0.7), ivory, x, y + h + 0.36, z); k.still(add(box(w * 0.66, 0.06, d * 0.76), k.gold, x, y + h + 0.52, z));
      const rows = shelve(goods, px(inside - 0.1), px(h - 0.05)), hang = slot === "outfit" && goods.length > 0;
      if (rows.length < 2 && px(h) - rows.reduce((sum, r) => sum + tall(r), 0) > 22) rows.unshift([0, 1, 2, 3].map((i) => parcel(`closet-${slot}-${i}`, cloth[0])));
      const extra = (px(h) - rows.reduce((sum, r) => sum + tall(r), 0)) / Math.max(1, rows.length);
      let bottom = y + h;
      rows.forEach((row, i) => {
        const each = (tall(row) + extra) / D;
        bottom -= each;
        if (i < rows.length - 1) k.still(add(box(inside, 0.07, d - 0.14), k.wood, x, bottom, z - 0.04));
        place(spread(row, px(inside - 0.06), px(each - 0.16), hang && (rows.length === 1 || i > 0 || row.length !== 4)), x, bottom + 0.05, z + 0.06, slot === "effect" ? 0.55 : 0.26);
      });
      place(signBoard(motif), x, y + h + 0.42, z + 0.42, 0.06);
      k.lamps.push([x, 4.6, z + 2.4]);
    } else {
      const { w, h, d } = CHEST, rise = 0.45;
      add(box(w, h - 0.12, d), ivory, x, (h - 0.12) / 2 + 0.06, z); k.still(add(box(w + 0.12, 0.1, d + 0.12), k.wood, x, h - 0.04, z)); k.still(add(box(w + 0.14, 0.04, d + 0.14), k.gold, x, h - 0.1, z)); k.still(add(box(w + 0.04, 0.08, d + 0.04), k.dark, x, 0.04, z));
      for (const c of [-1, 0, 1]) { k.still(add(box(w / 3 - 0.14, 0.44, 0.04), blush, x + (c * w) / 3, 0.36, z + d / 2 + 0.01)); k.still(add(new THREE.SphereGeometry(0.06, 8, 6), k.gold, x + (c * w) / 3, 0.4, z + d / 2 + 0.07)); }
      add(box(w - 0.3, rise, d * 0.4), rose, x, h + rise / 2, z - d * 0.26); k.still(add(box(w - 0.26, 0.05, d * 0.43), k.gold, x, h + rise, z - d * 0.26));
      const halves = [0, 1].map((side) => goods.filter((_, i) => i % 2 === side)).map((half) => shelve(half, px(w - 0.4), 60, 1)[0] ?? []);
      if (!goods.length) halves[1] = [0, 1, 2].map((i) => parcel(`chest-${slot}-${i}`, cloth[0]));
      halves.forEach((row, i) => { if (row.length) place(spread(row, px(w - 0.3), Math.max(...row.map((c) => c.height)), false), x, h + (i ? rise : 0) + 0.02, z + (i ? -d * 0.2 : d * 0.24)); });
      k.lamps.push([x, 4.6, z + 0.8]);
    }
  }

  // ---- 의자와 꽃, 천 두루마리 ----
  add(new THREE.CylinderGeometry(0.4, 0.44, 0.46, 16), rose, 2.95, 0.27, -6.2); k.still(add(new THREE.CylinderGeometry(0.46, 0.46, 0.06, 16), k.gold, 2.95, 0.1, -6.2)); k.still(add(new THREE.CylinderGeometry(0.43, 0.38, 0.12, 16), blush, 2.95, 0.55, -6.2));
  const bouquet = paint(30, 42, (ctx) => {
    const r = createRandom("bouquet");
    for (let i = 0; i < 30; i++) { const a = -Math.PI * r.next(), n = 4 + r.next() * 11; ctx.fillStyle = ["#4c6a48", "#6b8a58", "#8aa86a"][r.int(3)]!; ctx.fillRect(Math.round(15 + Math.cos(a) * n) - 1, Math.round(20 + Math.sin(a) * n), 3, 2); }
    for (let i = 0; i < 9; i++) { const a = -Math.PI * ((i + 0.5) / 9), n = 7 + r.int(6), x = Math.round(15 + Math.cos(a) * n), y = Math.round(18 + Math.sin(a) * n), [lit, main, low] = ([["#ffe3dc", "#f0a8a8", "#b8607a"], ["#fff6e4", "#f2dcb8", "#c09a80"]] as const)[i % 2]!; ctx.fillStyle = low; ctx.fillRect(x - 3, y - 2, 6, 5); ctx.fillStyle = main; ctx.fillRect(x - 2, y - 3, 5, 5); ctx.fillStyle = lit; ctx.fillRect(x - 2, y - 3, 2, 2); ctx.fillStyle = low; ctx.fillRect(x, y - 1, 1, 1); }
    ctx.fillStyle = "#c8b8d0"; ctx.fillRect(9, 26, 12, 14); ctx.fillStyle = "#e6daea"; ctx.fillRect(9, 26, 4, 14); ctx.fillStyle = "#94829e"; ctx.fillRect(18, 26, 3, 14); ctx.fillStyle = GOLD[1]; ctx.fillRect(8, 25, 14, 2); ctx.fillRect(10, 40, 10, 2);
  });
  for (const [x, z] of [[-4.1, 4.9], [4.1, 4.9]] as const) { add(box(0.7, 0.62, 0.6), k.wood, x, 0.31, z); k.still(add(box(0.78, 0.06, 0.68), k.gold, x, 0.62, z)); place(bouquet, x, 0.64, z, 0.1); }
  for (const s of [-1, 1]) k.pendant(s * 3.4, 6, -1);

  const folk: Standing[] = [{ id: MIRROR_ID, look: lookFromItems(["hair.buns", "#6b4a3c", "face.calm", "outfit.tea-dress", "shoes.boots", "glasses.round"]), path: [[...TAILOR]] }];
  return { folk, lamps: k.lamps, mirror: MIRROR, tick() {} };
});
