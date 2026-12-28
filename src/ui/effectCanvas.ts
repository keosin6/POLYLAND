import { playEffects, type Stage } from "@/modules/avatar/effects";
import { CELL, GLYPHS } from "@/modules/avatar/glyphs";
import type { Facing } from "@/modules/avatar/sprite";
import { drawPlates } from "./plateCanvas";

/** 앞뒤로 떨어진 거리를 위아래로 얼마나 옮겨 보일지. 살짝 내려다보는 광장의 시점과 비슷하다. */
const LEAN = 0.42;
const stamps = new Map<string, HTMLCanvasElement>();
const stamp = (key: string, size: number, draw: (ctx: CanvasRenderingContext2D) => void) => {
  let canvas = stamps.get(key);
  if (!canvas) { canvas = document.createElement("canvas"); canvas.width = canvas.height = size; draw(canvas.getContext("2d")!); stamps.set(key, canvas); }
  return canvas;
};
const glyphStamp = (name: keyof typeof GLYPHS, color: string) => stamp(name + color, CELL, (ctx) => {
  GLYPHS[name].forEach((row, y) => [...row].forEach((key, x) => {
    if (key === " ") return;
    ctx.fillStyle = color; ctx.fillRect(x, y, 1, 1);
    if (key !== "#") { ctx.fillStyle = key === "o" ? "rgb(255 255 255 / 0.55)" : "rgb(20 12 40 / 0.4)"; ctx.fillRect(x, y, 1, 1); }
  }));
});
const glowStamp = (color: string) => stamp(`glow${color}`, 64, (ctx) => {
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (const [at, a] of [[0, "a0"], [0.3, "60"], [0.65, "1c"], [1, "00"]] as const) g.addColorStop(at, color + a);
  ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
});

/** 캐릭터 앞이나 뒤의 그림판과 효과를 그린다. (cx, floor)는 캔버스에서 발바닥 가운데의 자리다. */
export function drawEffects(ctx: CanvasRenderingContext2D, ids: readonly string[], facing: Facing, t: number, side: "behind" | "before", cx: number, floor: number) {
  drawPlates(ctx, ids, facing, t, side, cx, floor, LEAN);
  ctx.save();
  const emit: Stage["emit"] = (shape, color, x, y, z, alpha = 1, size = 1) => {
    if (z < 0 !== (side === "behind") || alpha <= 0.02) return;
    const u = cx + x, v = floor - y + z * LEAN;
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.globalCompositeOperation = shape === "glow" ? "lighter" : "source-over";
    if (shape === "dot") { ctx.fillStyle = color; ctx.fillRect(Math.round(u - size / 2), Math.round(v - size / 2), size, size); return; }
    if (shape === "glow") { ctx.imageSmoothingEnabled = true; ctx.drawImage(glowStamp(color), u - size / 2, v - size / 2, size, size); ctx.imageSmoothingEnabled = false; return; }
    const w = CELL * size;
    ctx.drawImage(glyphStamp(shape, color), Math.round(u - w / 2), Math.round(v - w / 2), w, w);
  };
  playEffects(ids, { t, facing, emit });
  ctx.restore();
}
