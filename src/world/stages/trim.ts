export const GOLD = ["#fbe3a0", "#e0b055", "#b07a35", "#6f4629"] as const;
type Ctx = CanvasRenderingContext2D;
/** 빛이 위에서 드는 금빛 띠 */
export const trim = (ctx: Ctx, x: number, y: number, w: number, h: number) => {
  GOLD.forEach((color, i) => { ctx.fillStyle = color; const at = Math.round((h * i) / 4); ctx.fillRect(x, y + at, w, Math.round((h * (i + 1)) / 4) - at); });
};
/** 위가 둥근 창이나 벽감. inset만큼 안쪽을 칠한다. */
export const arch = (ctx: Ctx, cx: number, top: number, w: number, h: number, color: string, inset = 0) => {
  const r = w / 2 - inset;
  ctx.fillStyle = color;
  for (let y = 0; y < r; y++) { const half = Math.round(Math.sqrt(r * r - (r - y) ** 2)); ctx.fillRect(cx - half, top + inset + y, half * 2, 1); }
  ctx.fillRect(cx - Math.round(r), top + Math.round(w / 2), Math.round(r) * 2, h - Math.round(w / 2));
};
