/** 풍등이 오르는 밤하늘. 240x150 점으로 그리고 화면에서 크게 늘린다. */
export const SKY_W = 240, SKY_H = 150;
const BANDS = ["#1b2038", "#242a49", "#31345a", "#46406a", "#6b5074", "#96637a"];
const at = (seed: number) => { const x = Math.sin(seed * 127.1) * 43758.5453; return x - Math.floor(x); };

export interface SkyState { /** 지금까지 오른 초 */ rise: number; phase: "ready" | "flying" | "out" | "taken"; /** 끝난 뒤 지난 초 */ since: number; time: number }

export function drawSky(ctx: CanvasRenderingContext2D, { rise, phase, since, time }: SkyState) {
  const px = (c: string, x: number, y: number, w = 1, h = 1) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
  const height = rise * 14;
  BANDS.forEach((c, i) => px(c, 0, i * 25 + Math.min(150, height * 0.35) * (i > 0 ? 1 : 0), SKY_W, 150));
  // 가까운 별일수록 빨리 내려간다.
  for (let i = 0; i < 70; i++) { const depth = 0.4 + at(i + 9) * 0.6, y = (at(i) * SKY_H + height * depth) % SKY_H; if (y < 105 || height > 90) px(at(i + time * 0.0001) > 0.7 ? "#fff3da" : "#a9a4c4", at(i + 50) * SKY_W, y, depth > 0.85 ? 2 : 1, depth > 0.85 ? 2 : 1); }
  for (let i = 0; i < 5; i++) { const y = ((at(i + 200) * 260 + height * 1.6) % 260) - 40, x = at(i + 300) * SKY_W; if (height > 20) { px("#4d4a73", x - 18, y, 40, 5); px("#5d5985", x - 10, y - 4, 24, 4); px("#4d4a73", x - 26, y + 5, 58, 3); } }
  // 마을: 오르면 아래로 사라진다.
  const land = 112 + height * 1.5;
  for (let x = 0; x < SKY_W; x += 2) px("#2c3350", x, land - 8 - Math.round(Math.sin(x * 0.045) * 7 + Math.sin(x * 0.11) * 3), 2, 80);
  for (let i = 0; i < 9; i++) { const x = 8 + i * 27, w = 16 + at(i) * 6, h = 11 + Math.round(at(i + 3) * 6); px("#231f35", x, land + 16 - h, Math.round(w), h + 40); for (let r = 0; r < 5; r++) px("#3f3350", x - 3 + r, land + 15 - h - r, Math.round(w) + 6 - r * 2, 1); px("#f0b95f", x + 4, land + 20 - h, 3, 4); px("#f0b95f", x + 10, land + 20 - h, 3, 4); }
  px("#1e1b2f", 0, land + 22, SKY_W, 80);

  const drop = phase === "out" ? since * since * 26 : 0, lift = phase === "taken" ? since * 8 : 0;
  const cx = 120 + Math.sin(time * 1.3) * (phase === "ready" ? 0 : 5), cy = (phase === "ready" ? 96 : Math.max(76, 96 - rise * 8)) + drop - lift;
  if (cy > SKY_H + 40) return;
  const lit = phase !== "out", flicker = Math.sin(time * 9) > 0 ? 1 : 0;
  if (lit) for (const [r, a] of [[44, 0.07], [32, 0.09], [23, 0.13]] as const) { ctx.fillStyle = `rgb(255 178 84 / ${a})`; for (let y = -r; y <= r; y += 2) { const w = Math.sqrt(r * r - y * y); ctx.fillRect(Math.round(cx - w), Math.round(cy + y), Math.round(w * 2), 2); } }
  const [hi, main, low, edge] = lit ? ["#ffe3a0", "#f3b059", "#d97c3c", "#8a4530"] : ["#8b8194", "#6f6680", "#564e69", "#3b3450"];
  for (let y = 0; y < 30; y++) { const w = y < 5 ? 9 + y * 2 : y < 20 ? 18 : 18 - Math.floor((y - 20) * 0.7), row = cy - 18 + y; px(edge!, cx - w / 2 - 1, row, w + 2, 1); px(main!, cx - w / 2, row, w, 1); px(low!, cx + w / 2 - 4, row, 4, 1); if (y > 14 && y < 28) px(hi!, cx - w / 2 + 2, row, w - 8, 1); }
  for (const dx of [-4, 3]) px(edge!, cx + dx, cy - 17, 1, 28);
  px("#4a2f33", cx - 6, cy + 12, 12, 2);
  if (lit) { px("#fff3da", cx - 2, cy + 7 - flicker, 4, 5 + flicker); px("#f0793c", cx - 1, cy + 5 - flicker, 2, 2); }
  else for (let i = 0; i < 7; i++) px("#7d7890", cx - 8 + at(i) * 16, cy - 24 - ((since * 22 + i * 7) % 40), 2, 2);
  if (phase === "taken") for (let i = 0; i < 18; i++) { const a = i * 0.7, d = since * 40 + at(i) * 12; if (since < 1.6) px(i % 2 ? "#ffd98f" : "#f0927c", cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.7 + since * since * 14, 2, 2); }
}
