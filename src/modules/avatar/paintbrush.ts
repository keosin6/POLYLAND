/** 그림판의 그림(plateArt.ts, mythicArt.ts)이 함께 쓰는 붓과 도형. 좌표는 가운데가 (0, 0)이고 -50부터 50까지다. */
export type Ctx = CanvasRenderingContext2D;
export type P = readonly [x: number, y: number];
export type Painter = (c: Ctx, r: () => number) => void;
const { sin, cos, PI, min, max, abs, pow, hypot } = Math;
export const TAU = PI * 2;

/** 같은 그림은 언제나 같게 나오도록 이름으로 씨앗을 정한 난수 */
export const seeded = (name: string) => { let s = [...name].reduce((a, ch) => Math.imul(a ^ ch.charCodeAt(0), 16777619), 2166136261) >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const polar = (a: number, d: number, x = 0, y = 0): P => [x + cos(a) * d, y + sin(a) * d];
export const trace = (c: Ctx, points: readonly P[], close = true) => { c.beginPath(); points.forEach(([x, y], i) => { if (i) c.lineTo(x, y); else c.moveTo(x, y); }); if (close) c.closePath(); };
/** 점들을 부드럽게 잇는 곡선 */
export const curve = (points: readonly P[], n = 40): P[] => Array.from({ length: n + 1 }, (_, i) => {
  const at = (i / n) * (points.length - 1), k = min(points.length - 2, Math.floor(at)), t = at - k, p = (j: number) => points[min(points.length - 1, max(0, j))]!;
  const [a, b, d, e] = [p(k - 1), p(k), p(k + 1), p(k + 2)], mix = (q: 0 | 1) => 0.5 * (2 * b[q] + (d[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * d[q] - e[q]) * t * t + (3 * b[q] - a[q] - 3 * d[q] + e[q]) * t * t * t);
  return [mix(0), mix(1)] as const;
});
export const blob = (c: Ctx, points: readonly P[], fill: string | CanvasGradient) => { trace(c, curve([...points, points[0]!], points.length * 10)); c.fillStyle = fill; c.fill(); };
export const disc = (c: Ctx, x: number, y: number, d: number, fill: string | CanvasGradient) => { c.beginPath(); c.arc(x, y, d, 0, TAU); c.fillStyle = fill; c.fill(); };
export const hoop = (c: Ctx, d: number, width: number, color: string | CanvasGradient, x = 0, y = 0) => { c.beginPath(); c.arc(x, y, d, 0, TAU); c.strokeStyle = color; c.lineWidth = width; c.stroke(); };
export const seg = (c: Ctx, [ax, ay]: P, [bx, by]: P, width: number, color: string | CanvasGradient) => { c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.strokeStyle = color; c.lineWidth = width; c.lineCap = "round"; c.stroke(); };
export type Stops = readonly (readonly [number, string])[];
export const fade = (c: Ctx, x: number, y: number, d: number, stops: Stops) => { const g = c.createRadialGradient(x, y, 0, x, y, d); for (const [at, color] of stops) g.addColorStop(at, color); return g; };
export const slope = (c: Ctx, [ax, ay]: P, [bx, by]: P, stops: Stops) => { const g = c.createLinearGradient(ax, ay, bx, by); for (const [at, color] of stops) g.addColorStop(at, color); return g; };
export const aura = (c: Ctx, x: number, y: number, d: number, color: string, alpha = 1) => { c.save(); c.globalAlpha *= alpha; disc(c, x, y, d, fade(c, x, y, d, [[0, color], [0.45, `${color}88`], [1, `${color}00`]])); c.restore(); };
export const both = (c: Ctx, draw: (side: number) => void) => { for (const side of [-1, 1]) { c.save(); c.scale(side, 1); draw(side); c.restore(); } };
export const around = (c: Ctx, n: number, draw: (i: number) => void, from = 0) => { for (let i = 0; i < n; i++) { c.save(); c.rotate(from + (i / n) * TAU); draw(i); c.restore(); } };
export const star = (c: Ctx, x: number, y: number, d: number, color: string, tips = 4, waist = 0.22) => { trace(c, Array.from({ length: tips * 2 }, (_, i) => polar((i / (tips * 2)) * TAU - PI / 2, i % 2 ? d * waist : d, x, y))); c.fillStyle = color; c.fill(); };

/** 붓털 하나하나를 그어 만든 획. wide(k)는 그 자리의 너비, dry는 끝으로 갈수록 갈라지는 정도다. */
export function brush(c: Ctx, r: () => number, points: readonly P[], wide: (k: number) => number, colors: readonly string[], { hairs = 26, dry = 0.4, alpha = 0.8, fine = 1 } = {}) {
  const path = curve(points, 44);
  c.save(); c.lineCap = "round"; c.lineJoin = "round";
  for (let h = 0; h < hairs; h++) {
    const off = (h + r() * 0.8) / hairs * 2 - 1, color = colors[Math.floor(r() * colors.length)]!, gap = r(), start = r() * 0.05, end = 1 - r() * dry * (0.3 + abs(off) * 0.7), phase = r() * 9;
    c.strokeStyle = color; c.globalAlpha = alpha * (0.6 + r() * 0.4);
    let drawing = false; c.beginPath();
    path.forEach(([x, y], i) => {
      const k = i / 44, skip = k < start || k > end || (k > 0.5 && gap < dry * 0.6 && sin(k * 40 + phase) > 0.35);
      if (skip) { drawing = false; return; }
      const [ax, ay] = path[max(0, i - 1)]!, [bx, by] = path[min(44, i + 1)]!, d = hypot(bx - ax, by - ay) || 1, w = (wide(k) / 2) * off, X = x - ((by - ay) / d) * w, Y = y + ((bx - ax) / d) * w;
      if (drawing) c.lineTo(X, Y); else c.moveTo(X, Y);
      drawing = true;
    });
    c.lineWidth = max(0.35, (wide(0.4) / hairs) * 2.1 * fine); c.stroke();
  }
  c.restore();
}
/** 굵었다 가늘어지는 먹선 하나 */
export const line = (c: Ctx, points: readonly P[], wide: number, color: string, swell = (k: number) => pow(sin(min(1, k * 0.9 + 0.1) * PI), 0.7)) => {
  const path = curve(points, 30), edge = (side: number) => path.map(([x, y], i): P => { const [ax, ay] = path[max(0, i - 1)]!, [bx, by] = path[min(30, i + 1)]!, d = hypot(bx - ax, by - ay) || 1, w = (wide / 2) * swell(i / 30) * side; return [x - ((by - ay) / d) * w, y + ((bx - ax) / d) * w]; });
  trace(c, [...edge(1), ...edge(-1).reverse()]); c.fillStyle = color; c.fill();
};
export const taper = (k: number) => pow(1 - k, 0.8);
export const INK = "#17131f";
export const shade = (hex: string, k: number) => `#${[1, 3, 5].map((i) => Math.round(min(255, max(0, k < 0 ? parseInt(hex.slice(i, i + 2), 16) * (1 + k) : parseInt(hex.slice(i, i + 2), 16) + (255 - parseInt(hex.slice(i, i + 2), 16)) * k))).toString(16).padStart(2, "0")).join("")}`;

export const petalAt = (c: Ctx, from: number, long: number, wide: number, fill: string | CanvasGradient, edge?: string) => { c.beginPath(); c.moveTo(0, -from); c.bezierCurveTo(-wide, -from - long * 0.3, -wide * 0.9, -from - long * 0.78, 0, -from - long); c.bezierCurveTo(wide * 0.9, -from - long * 0.78, wide, -from - long * 0.3, 0, -from); c.fillStyle = fill; c.fill(); if (edge) { c.strokeStyle = edge; c.lineWidth = 0.6; c.stroke(); } };
