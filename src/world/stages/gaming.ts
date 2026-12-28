import { paint } from "../pixels";
import { GOLD } from "./trim";

/** 놀이 건물의 안과 밖이 함께 쓰는 그림 */
type Ctx = CanvasRenderingContext2D;
export const disc = (ctx: Ctx, cx: number, cy: number, r: number, color: string) => { ctx.fillStyle = color; for (let y = -r; y < r; y++) { const half = Math.round(Math.sqrt(r * r - (y + 0.5) ** 2)); ctx.fillRect(cx - half, cy + y, half * 2, 1); } };
/** 스물네 칸 룰렛 바퀴 */
export const wheelFace = () => paint(96, 96, (ctx) => {
  disc(ctx, 48, 48, 48, GOLD[3]); disc(ctx, 48, 48, 46, GOLD[1]); disc(ctx, 48, 48, 43, "#4a2830");
  for (let y = 0; y < 96; y++) for (let x = 0; x < 96; x++) { const dx = x - 47.5, dy = y - 47.5, r = Math.hypot(dx, dy); if (r > 41 || r < 17) continue; const turn = ((Math.atan2(dy, dx) / (Math.PI * 2) + 1) % 1) * 24, i = Math.floor(turn); ctx.fillStyle = turn - i < 0.09 || (r > 29 && r < 30.4) ? GOLD[1] : i === 0 ? "#5f8a4f" : i % 2 ? (r > 30 ? "#b8443c" : "#9c363a") : r > 30 ? "#322a3a" : "#28212f"; ctx.fillRect(x, y, 1, 1); if (r > 34 && r < 38 && Math.abs(turn - i - 0.54) < 0.18) { ctx.fillStyle = "#f8efda"; ctx.fillRect(x, y, 1, 1); } }
  disc(ctx, 48, 48, 17, GOLD[2]); disc(ctx, 48, 48, 15, "#8a4a3c"); disc(ctx, 48, 48, 7, GOLD[1]); disc(ctx, 47, 46, 3, GOLD[0]); ctx.fillStyle = GOLD[1]; ctx.fillRect(34, 47, 28, 2); ctx.fillRect(47, 34, 2, 28);
});
const RED = "#b8443c", INK = "#2c2432";

/** 트럼프 한 장. pip은 0이면 뒷면 */
export function card(ctx: Ctx, x: number, y: number, pip: number, w = 9, h = 13) {
  ctx.fillStyle = "rgba(20,8,24,.4)"; ctx.fillRect(x + 1, y + 1, w, h); ctx.fillStyle = pip ? "#f8efda" : "#4a5a94"; ctx.fillRect(x, y, w, h);
  if (!pip) { ctx.fillStyle = "#e0b055"; for (let i = 2; i < h - 2; i += 3) for (let j = 2 + (i % 2); j < w - 2; j += 3) ctx.fillRect(x + j, y + i, 1, 1); return; }
  const c = pip % 2 ? RED : INK, mx = x + Math.floor(w / 2), my = y + Math.floor(h / 2), s = Math.max(1, Math.round(w / 9)); ctx.fillStyle = c; ctx.fillRect(mx - s, my - s, s * 3, s * 2); ctx.fillRect(mx, my - s * 2, s, s * 5); ctx.fillRect(x + 1, y + 1, s * 2, s * 2); ctx.fillRect(x + w - 1 - s * 2, y + h - 1 - s * 2, s * 2, s * 2);
}
/** 들보에 두르는 단청 */
export const dancheong = () => paint(96, 14, (ctx) => { ctx.fillStyle = "#3f6a62"; ctx.fillRect(0, 0, 96, 14); ctx.fillStyle = "#a8493f"; ctx.fillRect(0, 0, 96, 2); ctx.fillRect(0, 12, 96, 2); for (let x = 0; x < 96; x += 24) { disc(ctx, x + 12, 7, 4, "#e6c88a"); disc(ctx, x + 12, 7, 3, "#a8493f"); ctx.fillStyle = "#e6c88a"; ctx.fillRect(x + 11, 6, 2, 2); ctx.fillStyle = "#6f9a86"; ctx.fillRect(x + 1, 4, 4, 6); ctx.fillStyle = "#4a628e"; ctx.fillRect(x + 19, 4, 4, 6); } });
