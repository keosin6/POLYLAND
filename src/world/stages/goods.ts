import { drawBackdrop, BACKDROP_H, BACKDROP_W } from "@/modules/avatar/backdrops";
import { findItem, lookFromItems } from "@/modules/avatar/catalog";
import { BODY_H, composeAvatar, FRAME_H, FRAME_W, GROUND_Y } from "@/modules/avatar/sprite";
import { paint } from "../pixels";
import { GOLD } from "./trim";

/** 캐릭터와 같은 도트 굵기. 진열한 물건도 입었을 때와 같은 크기로 보인다. */
export const GOODS_PPU = BODY_H / 2.2;

export const ONE = { facings: 1, frames: 1 } as const;
/** 천으로 만든 머리 모형의 살색 */
export const LINEN = "skin:#d9bf98";

/** 빈 곳을 잘라 낸다. */
export function crop(source: HTMLCanvasElement, bottom = source.height) {
  const { width } = source, { data } = source.getContext("2d")!.getImageData(0, 0, width, bottom);
  let x0 = width, x1 = -1, y0 = bottom, y1 = -1;
  for (let y = 0; y < bottom; y++) for (let x = 0; x < width; x++) if (data[(y * width + x) * 4 + 3]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (x1 < 0) return null;
  return paint(x1 - x0 + 1, y1 - y0 + 1, (ctx) => ctx.drawImage(source, -x0, -y0));
}
const framed = (w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) => paint(w + 4, h + 4, (ctx) => {
  ctx.fillStyle = GOLD[3]; ctx.fillRect(0, 0, w + 4, h + 4); ctx.fillStyle = GOLD[1]; ctx.fillRect(0, 0, w + 3, h + 3); ctx.fillStyle = GOLD[2]; ctx.fillRect(1, 1, w + 2, h + 2);
  ctx.save(); ctx.translate(2, 2); ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip(); draw(ctx); ctx.restore();
});

const GLOWS = [["#ffc4d0", "#f0869c", "#a84a6a"], ["#d8f2ff", "#8cc8e8", "#4a7ca8"], ["#f2ffb0", "#b8dc68", "#5e8a44"], ["#fff0b0", "#f2c050", "#a8702c"], ["#e8d0ff", "#b08ce0", "#6a4a9c"]] as const;
/** 효과를 담아 둔 유리병 */
const jar = (id: string) => paint(15, 21, (ctx) => {
  const kind = ["hearts", "bubbles", "fireflies", "aura"].findIndex((k) => id.includes(k)), [light, mid, deep] = GLOWS[kind < 0 ? 4 : kind]!;
  ctx.fillStyle = "#2b2038"; ctx.fillRect(1, 5, 13, 16); ctx.fillRect(4, 1, 7, 5); ctx.fillRect(0, 7, 15, 12);
  ctx.fillStyle = "#b98a54"; ctx.fillRect(5, 0, 5, 3); ctx.fillStyle = "#e0b880"; ctx.fillRect(5, 0, 5, 1);
  ctx.fillStyle = "#8d93b4"; ctx.fillRect(5, 3, 5, 3);
  ctx.fillStyle = deep; ctx.fillRect(1, 7, 13, 12); ctx.fillRect(2, 6, 11, 14);
  ctx.fillStyle = mid; ctx.fillRect(3, 10, 9, 8); ctx.fillRect(2, 12, 11, 5);
  ctx.fillStyle = light; ctx.fillRect(5, 12, 5, 4); ctx.fillRect(4, 8, 1, 1); ctx.fillRect(10, 9, 1, 1); ctx.fillRect(8, 7, 1, 1);
  ctx.fillStyle = "#ffffff"; ctx.fillRect(3, 8, 1, 6); ctx.fillRect(6, 13, 2, 1);
});

/** 진열대에 올리는 물건 하나의 그림. 의상실에서 입는 그 그림을 그대로 쓴다. */
export function goodsPicture(id: string): HTMLCanvasElement | null {
  const { slot } = findItem(id)!;
  if (slot === "background") { const w = 26, h = 17; return framed(w, h, (ctx) => { ctx.translate(-Math.round((BACKDROP_W - w) / 2), -(BACKDROP_H - h - 14)); drawBackdrop(ctx, id); }); }
  if (slot === "effect") return jar(id);
  if (slot === "face") return framed(20, 17, (ctx) => { ctx.fillStyle = "#4a5478"; ctx.fillRect(0, 0, 20, 17); ctx.drawImage(composeAvatar(lookFromItems(["hair.short-chestnut", id]), ONE), -(FRAME_W / 2 - 10), -(GROUND_Y - 30)); });
  // 머리와 안경은 천으로 만든 머리 모형에 씌운다.
  if (slot === "hair" || slot === "glasses") return crop(composeAvatar(lookFromItems([id, LINEN]), ONE), GROUND_Y - 13);
  const look = lookFromItems([id]);
  return crop(composeAvatar({ ...look, parts: look.parts.slice(1) }, ONE), FRAME_H);
}

/** 폭과 높이에 맞춰 줄을 나눈다. 줄의 높이는 그 줄에서 가장 큰 물건을 따른다. 다 들어가지 않는 물건은 카드에서만 보여 준다. */
export function shelve<T extends { width: number; height: number }>(goods: readonly T[], width: number, height: number, most = 3, gap = 3): T[][] {
  const pack = (list: readonly T[]) => {
    const rows: T[][] = [], tallest = (row: readonly T[]) => Math.max(...row.map((g) => g.height)) + 5;
    for (const g of list) {
      const room = height - rows.reduce((sum, r) => sum + tallest(r), 0);
      const row = rows.find((r) => r.reduce((sum, o) => sum + o.width + gap, g.width) <= width && g.height + 5 - tallest(r) <= room);
      if (row) row.push(g); else if (rows.length < most && g.width <= width && g.height + 5 <= room) rows.push([g]);
    }
    return rows;
  };
  // 귀한 것부터 놓되, 작은 것부터 놓을 때 더 많이 들어가면 그렇게 한다.
  const first = pack(goods), small = pack([...goods].sort((a, b) => a.height - b.height));
  return small.flat().length > first.flat().length ? small : first;
}
