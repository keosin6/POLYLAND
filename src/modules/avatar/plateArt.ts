/**
 * 그림판에 쓰는 그림. 그림 파일 없이 붓질을 겹쳐 그리고, 화면에 놓을 때 캐릭터의 점 크기로 찍는다(plateCanvas.ts, plateMesh.ts). 좌표는 가운데가 (0, 0)이고 가로세로 -50부터 50까지, y는 아래쪽이 양수다.
 * 띠로 쓰는 그림은 왼쪽 끝이 길의 시작(머리나 밑동)이고 오른쪽 끝이 길의 끝이다.
 */
type Ctx = CanvasRenderingContext2D;
type P = readonly [x: number, y: number];
type Painter = (c: Ctx, r: () => number) => void;
const { sin, cos, PI, min, max, abs, pow, hypot } = Math, TAU = PI * 2;

/** 같은 그림은 언제나 같게 나오도록 이름으로 씨앗을 정한 난수 */
const seeded = (name: string) => { let s = [...name].reduce((a, ch) => Math.imul(a ^ ch.charCodeAt(0), 16777619), 2166136261) >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const polar = (a: number, d: number, x = 0, y = 0): P => [x + cos(a) * d, y + sin(a) * d];
const trace = (c: Ctx, points: readonly P[], close = true) => { c.beginPath(); points.forEach(([x, y], i) => { if (i) c.lineTo(x, y); else c.moveTo(x, y); }); if (close) c.closePath(); };
/** 점들을 부드럽게 잇는 곡선 */
const curve = (points: readonly P[], n = 40): P[] => Array.from({ length: n + 1 }, (_, i) => {
  const at = (i / n) * (points.length - 1), k = min(points.length - 2, Math.floor(at)), t = at - k, p = (j: number) => points[min(points.length - 1, max(0, j))]!;
  const [a, b, d, e] = [p(k - 1), p(k), p(k + 1), p(k + 2)], mix = (q: 0 | 1) => 0.5 * (2 * b[q] + (d[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * d[q] - e[q]) * t * t + (3 * b[q] - a[q] - 3 * d[q] + e[q]) * t * t * t);
  return [mix(0), mix(1)] as const;
});
const blob = (c: Ctx, points: readonly P[], fill: string | CanvasGradient) => { trace(c, curve([...points, points[0]!], points.length * 10)); c.fillStyle = fill; c.fill(); };
const disc = (c: Ctx, x: number, y: number, d: number, fill: string | CanvasGradient) => { c.beginPath(); c.arc(x, y, d, 0, TAU); c.fillStyle = fill; c.fill(); };
const hoop = (c: Ctx, d: number, width: number, color: string | CanvasGradient, x = 0, y = 0) => { c.beginPath(); c.arc(x, y, d, 0, TAU); c.strokeStyle = color; c.lineWidth = width; c.stroke(); };
const seg = (c: Ctx, [ax, ay]: P, [bx, by]: P, width: number, color: string | CanvasGradient) => { c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.strokeStyle = color; c.lineWidth = width; c.lineCap = "round"; c.stroke(); };
type Stops = readonly (readonly [number, string])[];
const fade = (c: Ctx, x: number, y: number, d: number, stops: Stops) => { const g = c.createRadialGradient(x, y, 0, x, y, d); for (const [at, color] of stops) g.addColorStop(at, color); return g; };
const slope = (c: Ctx, [ax, ay]: P, [bx, by]: P, stops: Stops) => { const g = c.createLinearGradient(ax, ay, bx, by); for (const [at, color] of stops) g.addColorStop(at, color); return g; };
const aura = (c: Ctx, x: number, y: number, d: number, color: string, alpha = 1) => { c.save(); c.globalAlpha *= alpha; disc(c, x, y, d, fade(c, x, y, d, [[0, color], [0.45, `${color}88`], [1, `${color}00`]])); c.restore(); };
const both = (c: Ctx, draw: (side: number) => void) => { for (const side of [-1, 1]) { c.save(); c.scale(side, 1); draw(side); c.restore(); } };
const around = (c: Ctx, n: number, draw: (i: number) => void, from = 0) => { for (let i = 0; i < n; i++) { c.save(); c.rotate(from + (i / n) * TAU); draw(i); c.restore(); } };
const star = (c: Ctx, x: number, y: number, d: number, color: string, tips = 4, waist = 0.22) => { trace(c, Array.from({ length: tips * 2 }, (_, i) => polar((i / (tips * 2)) * TAU - PI / 2, i % 2 ? d * waist : d, x, y))); c.fillStyle = color; c.fill(); };

/** 붓털 하나하나를 그어 만든 획. wide(k)는 그 자리의 너비, dry는 끝으로 갈수록 갈라지는 정도다. */
function brush(c: Ctx, r: () => number, points: readonly P[], wide: (k: number) => number, colors: readonly string[], { hairs = 26, dry = 0.4, alpha = 0.8, fine = 1 } = {}) {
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
const line = (c: Ctx, points: readonly P[], wide: number, color: string, swell = (k: number) => pow(sin(min(1, k * 0.9 + 0.1) * PI), 0.7)) => {
  const path = curve(points, 30), edge = (side: number) => path.map(([x, y], i): P => { const [ax, ay] = path[max(0, i - 1)]!, [bx, by] = path[min(30, i + 1)]!, d = hypot(bx - ax, by - ay) || 1, w = (wide / 2) * swell(i / 30) * side; return [x - ((by - ay) / d) * w, y + ((bx - ax) / d) * w]; });
  trace(c, [...edge(1), ...edge(-1).reverse()]); c.fillStyle = color; c.fill();
};
const taper = (k: number) => pow(1 - k, 0.8), INK = "#17131f";
const shade = (hex: string, k: number) => `#${[1, 3, 5].map((i) => Math.round(min(255, max(0, k < 0 ? parseInt(hex.slice(i, i + 2), 16) * (1 + k) : parseInt(hex.slice(i, i + 2), 16) + (255 - parseInt(hex.slice(i, i + 2), 16)) * k))).toString(16).padStart(2, "0")).join("")}`;

// ---- 여러 그림이 함께 쓰는 틀 ----
/** 나선 팔을 붓털로 감아 그린 소용돌이 */
const swirl = (c: Ctx, r: () => number, arms: readonly (readonly string[])[], { turns = 0.95, reach = 47, wide = 13, hairs = 46 } = {}) => arms.forEach((colors, i) => {
  const at = (k: number): P => polar((i / arms.length) * TAU + k * turns * TAU, 4 + pow(k, 0.85) * (reach - 6));
  brush(c, r, Array.from({ length: 16 }, (_, j) => at(j / 15)), (k) => wide * (0.35 + 1.25 * pow(sin(min(1, k * 0.96 + 0.04) * PI), 0.8)), colors, { hairs, dry: 0.3, alpha: 0.78, fine: 1.25 });
});
const sigil = (main: string, light: string, motif: (c: Ctx, r: () => number) => void): Painter => (c, r) => {
  aura(c, 0, 0, 49, main, 0.42);
  c.save(); c.shadowColor = main; c.shadowBlur = 9;
  for (const [d, w] of [[47, 2.4], [34.4, 1.9]] as const) hoop(c, d, w, light);
  // 두 테 사이에 새긴 글자
  around(c, 20, () => { c.translate(0, -40.6); c.strokeStyle = light; c.lineWidth = 1.4; c.lineCap = "round"; c.beginPath(); for (let i = 0; i < 3; i++) { c.moveTo((r() - 0.5) * 4.6, (r() - 0.5) * 6); c.lineTo((r() - 0.5) * 4.6, (r() - 0.5) * 6); } c.stroke(); });
  motif(c, r); c.restore();
};
const petalAt = (c: Ctx, from: number, long: number, wide: number, fill: string | CanvasGradient, edge?: string) => { c.beginPath(); c.moveTo(0, -from); c.bezierCurveTo(-wide, -from - long * 0.3, -wide * 0.9, -from - long * 0.78, 0, -from - long); c.bezierCurveTo(wide * 0.9, -from - long * 0.78, wide, -from - long * 0.3, 0, -from); c.fillStyle = fill; c.fill(); if (edge) { c.strokeStyle = edge; c.lineWidth = 0.6; c.stroke(); } };
const moon = (c: Ctx, r: () => number, light: string, mid: string, dark: string) => {
  aura(c, 0, 0, 50, mid, 0.5); disc(c, 0, 0, 41, fade(c, -10, -12, 62, [[0, light], [0.55, mid], [1, dark]]));
  c.save(); c.beginPath(); c.arc(0, 0, 41, 0, TAU); c.clip();
  // 물감이 번진 듯한 바다와 분화구
  for (let i = 0; i < 26; i++) { const [x, y] = polar(r() * TAU, pow(r(), 0.6) * 40), d = 3 + r() * 11; c.globalAlpha = 0.1 + r() * 0.12; disc(c, x, y, d, fade(c, x, y, d, [[0, dark], [0.75, dark], [1, `${dark}00`]])); }
  c.globalAlpha = 0.5; for (let i = 0; i < 12; i++) { const [x, y] = polar(r() * TAU, 8 + r() * 30), d = 1 + r() * 2.6; hoop(c, d, 0.6, dark, x, y); hoop(c, d, 0.4, light, x + 0.5, y + 0.6); }
  c.restore();
};
const cloudy = (light: string, mid: string, dark: string): Painter => (c, r) => {
  for (const [colors, dy, a] of [[[dark], 7, 0.75], [[mid], 3, 0.9], [[light, mid], -1, 1]] as const) for (let i = 0; i < 11; i++) { const u = i / 10 - 0.5, x = u * 74, d = (1 - abs(u) * 1.7) * 13 + 4 + r() * 3, y = dy + 5 - d * 0.45; c.globalAlpha = a * 0.8; disc(c, x, y, d, fade(c, x - d * 0.2, y - d * 0.35, d, [[0, colors[i % colors.length]!], [0.72, colors[i % colors.length]!], [1, `${colors[i % colors.length]!}00`]])); }
  // 말린 구름결
  c.globalAlpha = 0.75; for (const [x, y, d] of [[-17, 1, 7], [4, -4, 9], [23, 3, 6]] as const) line(c, Array.from({ length: 12 }, (_, i) => polar(PI + i * 0.5, d * (1 - i / 15), x, y)), 1.1, dark, taper);
};

// ---- 용 ----
interface Scales { deep: string; body: string; light: string; belly: string; mane: string; tip: string }
const AZURE: Scales = { deep: "#0f3a5c", body: "#2389a8", light: "#7fe4e4", belly: "#e2f8e4", mane: "#3fb4e8", tip: "#e8ffff" };
const GOLDEN: Scales = { deep: "#6c2c14", body: "#d8882a", light: "#ffd86c", belly: "#fff4cc", mane: "#f4a02c", tip: "#fffbe0" };
const dragonBody = (p: Scales): Painter => (c, r) => {
  // 등지느러미와 갈기가 양쪽으로 나부낀다.
  for (const side of [-1, 1]) for (let i = 0; i < 46; i++) { const x = -48 + i * 2.1, l = 15 + 9 * abs(sin(i * 0.9)) + r() * 4; line(c, [[x, side * 22], [x + 4, side * (24 + l * 0.6)], [x + 11, side * (26 + l)]], 4.6, i % 3 ? p.mane : p.tip, taper); }
  c.fillStyle = slope(c, [0, -31], [0, 31], [[0, p.deep], [0.22, p.body], [0.5, p.light], [0.78, p.body], [1, p.deep]]); c.fillRect(-50, -29, 100, 58);
  // 겹겹이 포갠 비늘. 띠가 길어 가로로 촘촘하게 그린다.
  for (let row = -4; row <= 4; row++) for (let i = 34; i >= -1; i--) { const x = -50 + i * 3 + (row % 2 ? 1.5 : 0), y = row * 6.4; c.save(); c.translate(x, y); c.scale(0.42, 1); c.beginPath(); c.arc(0, 0, 5.4, -PI / 2, PI / 2); c.closePath(); c.fillStyle = slope(c, [-1, 0], [6, 0], [[0, p.deep], [0.5, abs(row) < 2 ? p.light : p.body], [1, abs(row) < 2 ? p.belly : p.light]]); c.fill(); c.strokeStyle = p.deep; c.lineWidth = 0.9; c.stroke(); c.restore(); }
  for (const y of [-29, 29]) seg(c, [-50, y], [50, y], 2.4, p.deep);
  // 등줄기를 따라 솟은 가시
  for (let i = 0; i < 24; i++) { const x = -47 + i * 4.2; trace(c, [[x, -3], [x + 3.4, 0], [x, 3]]); c.fillStyle = p.tip; c.fill(); }
  // 꼬리 끝은 불꽃처럼 흩어진다.
  c.globalCompositeOperation = "destination-out"; c.fillStyle = "#000"; for (const s of [-1, 1]) { trace(c, [[30, s * 51], [51, s * 51], [51, s * 6]]); c.fill(); }
};
/** 오른쪽을 보는 용의 머리 */
const dragonHead = (p: Scales): Painter => (c, r) => {
  // 뒤로 나부끼는 갈기
  for (let i = 0; i < 34; i++) { const k = i / 33, y = -24 + k * 46; line(c, [[-2 - r() * 6, y * 0.72], [-22 - r() * 8, y + sin(i) * 3 - 2], [-37 - r() * 12, y * 1.12 + (r() - 0.6) * 13]], 5.4, [p.mane, p.body, p.tip, p.mane, p.deep][i % 5]!, taper); }
  // 사슴 같은 뿔
  for (const [dx, dy, tone] of [[4, 3, p.deep], [0, 0, "#f4e0b4"]] as const) { line(c, [[-4 + dx, -17 + dy], [-16 + dx, -31 + dy], [-32 + dx, -42 + dy]], 5.6, tone, taper); line(c, [[-14 + dx, -29 + dy], [-14 + dx, -39 + dy], [-9 + dx, -46 + dy]], 3.6, tone, taper); line(c, [[-22 + dx, -36 + dy], [-32 + dx, -33 + dy], [-38 + dx, -29 + dy]], 3, tone, taper); }
  // 벌린 입 안과 아래턱
  blob(c, [[2, 6], [20, 8], [33, 14], [30, 21], [14, 22], [-2, 17]], "#7c1c30"); line(c, [[6, 14], [18, 15], [27, 18], [35, 15]], 4.6, "#f07084");
  blob(c, [[-6, 12], [6, 19], [22, 22], [33, 20], [36, 24], [28, 30], [10, 29], [-8, 24]], slope(c, [0, 16], [0, 31], [[0, p.light], [1, p.body]]));
  for (const x of [12, 19, 26, 32]) { trace(c, [[x - 1.8, 21.6], [x + 1.8, 21.8], [x + 0.6, 15.4]]); c.fillStyle = "#fffef0"; c.fill(); }
  // 위턱과 이마
  const skull: P[] = [[-14, 14], [-17, -3], [-8, -18], [8, -21], [19, -13], [30, -10], [42, -9], [47, -2], [45, 6], [34, 9], [18, 8], [4, 12]];
  blob(c, skull, slope(c, [0, -22], [6, 14], [[0, p.light], [0.42, p.body], [1, p.deep]]));
  c.save(); trace(c, curve([...skull, skull[0]!], 90)); c.clip(); for (let i = 0; i < 60; i++) { const x = -18 + r() * 40, y = -18 + r() * 32; c.globalAlpha = 0.5; c.beginPath(); c.arc(x, y, 2.6, -0.4, 1.9); c.strokeStyle = i % 2 ? p.light : p.deep; c.lineWidth = 0.8; c.stroke(); } c.restore();
  for (const [x, y] of [[20, 8.6], [27, 9.4], [34, 9], [40, 7.6]] as const) { trace(c, [[x - 2, y - 1], [x + 2, y - 1], [x + 0.4, y + 6.6]]); c.fillStyle = "#fffef0"; c.fill(); }
  // 코, 눈썹, 눈
  blob(c, [[36, -9], [42, -14], [48, -8], [46, -1], [39, -2]], p.light); disc(c, 43.6, -6, 1.7, p.deep);
  aura(c, 13, -6, 11, "#fff0a0", 0.75); blob(c, [[5, -5], [12, -11], [21, -5], [13, -1.4]], "#fff6b4"); disc(c, 13.8, -5.8, 3.1, "#e0502c"); trace(c, [[13.8, -9.4], [15.1, -5.8], [13.8, -2.4], [12.5, -5.8]]); c.fillStyle = INK; c.fill();
  line(c, [[24, -6], [15, -14], [3, -13], [-8, -20]], 5.2, p.tip, taper); line(c, [[23, -4], [14, -11.6], [4, -9]], 1.7, INK, taper);
  // 수염과 턱 갈기
  line(c, [[42, 0], [49, 10], [38, 26], [46, 42]], 2, p.tip, taper); line(c, [[36, 3], [30, 26], [18, 38], [22, 48]], 1.8, p.tip, taper);
  for (let i = 0; i < 9; i++) line(c, [[-8 + i * 3.6, 25], [-12 + i * 3, 34], [-20 + i * 3.6, 40 + r() * 8]], 3.2, i % 2 ? p.mane : p.tip, taper);
};

const koi = (body: string, spot: string, seed: readonly P[]): Painter => (c, r) => {
  const outline: P[] = [[-46, 2], [-38, -9], [-20, -15], [2, -13], [20, -7], [30, -3], [30, 4], [20, 9], [0, 14], [-22, 14], [-38, 10]];
  // 비치는 지느러미
  const fin = (points: readonly P[], from: P) => { c.globalAlpha = 0.72; blob(c, points, slope(c, from, points[Math.floor(points.length / 2)]!, [[0, spot], [0.45, body], [1, `${body}70`]])); c.globalAlpha = 0.5; for (const p of curve(points, 9)) seg(c, from, p, 0.6, spot); c.globalAlpha = 1; };
  fin([[26, -3], [36, -20], [49, -29], [45, -12], [40, 0], [46, 14], [48, 30], [35, 19], [26, 4]], [27, 0]); fin([[-20, -13], [-6, -29], [12, -27], [16, -8]], [-6, -10]); fin([[-24, 11], [-20, 30], [-6, 33], [-8, 12]], [-18, 11]); fin([[6, 11], [12, 25], [22, 24], [17, 9]], [10, 10]);
  blob(c, outline, slope(c, [0, -16], [0, 15], [[0, shade(body, -0.12)], [0.35, body], [0.7, "#fffdf6"], [1, shade(body, -0.22)]]));
  c.save(); trace(c, curve([...outline, outline[0]!], 90)); c.clip();
  for (const [x, y] of seed) blob(c, Array.from({ length: 7 }, (_, i) => { const d = 6 + r() * 5; return [x + cos((i / 7) * TAU) * d * 1.3, y + sin((i / 7) * TAU) * d] as const; }), spot);
  c.globalAlpha = 0.3; for (let row = -3; row <= 3; row++) for (let i = 0; i < 15; i++) { c.beginPath(); c.arc(-26 + i * 4 + (row % 2) * 2, row * 4, 2.6, -1.3, 1.3); c.strokeStyle = shade(spot, -0.5); c.lineWidth = 0.6; c.stroke(); }
  c.restore();
  line(c, [[-28, -12], [-24, 0], [-28, 11]], 1.4, shade(spot, -0.45)); disc(c, -37, -3, 2.7, "#fff4c0"); disc(c, -37.4, -3, 1.7, INK); disc(c, -38, -3.8, 0.6, "#fff");
  line(c, [[-45, 4], [-49, 9], [-46, 14]], 1, shade(spot, -0.3), taper); c.globalAlpha = 0.65; line(c, [[-32, -9], [-12, -11.4], [10, -8]], 2, "#ffffff");
};

const scroll = (paper: string, dark: string, ink: string, seal: string): Painter => (c, r) => {
  // 양 끝이 말린 종이. 붓으로 쓴 주문과 붉은 인장이 있다.
  c.fillStyle = slope(c, [0, -30], [0, 30], [[0, shade(paper, 0.3)], [0.5, paper], [1, dark]]); trace(c, [[-42, -29], ...Array.from({ length: 21 }, (_, i): P => [-42 + i * 4.2, -29 + (r() - 0.5) * 1.6]), [42, 29], ...Array.from({ length: 21 }, (_, i): P => [42 - i * 4.2, 29 + (r() - 0.5) * 1.6])]); c.fill();
  c.globalAlpha = 0.16; for (let i = 0; i < 60; i++) seg(c, [-40 + r() * 80, -27 + r() * 54], [-40 + r() * 80, -27 + r() * 54], 0.3, dark); c.globalAlpha = 1;
  for (const y of [-25.5, 25.5]) { seg(c, [-40, y], [40, y], 2.4, seal); seg(c, [-40, y * 0.9], [40, y * 0.9], 0.6, "#e8b040"); }
  for (let i = 0; i < 7; i++) { const x = 29 - i * 8.6; if (i === 3) { aura(c, x, 0, 14, seal, 0.4); c.beginPath(); c.roundRect(x - 8, -9, 16, 18, 2); c.fillStyle = seal; c.fill(); for (const [a, b] of [[[-5, -5], [5, -5]], [[0, -7], [0, 6]], [[-5, 0], [5, 0]], [[-5, 0], [-5, 6]], [[5, 0], [5, 6]], [[-5, 6], [5, 6]]] as const) seg(c, [x + a[0], a[1]], [x + b[0], b[1]], 1.3, "#fff4dc"); continue; } for (let j = 0; j < 4; j++) { const y = -16.5 + j * 11; for (let k = 0; k < 4; k++) { const a: P = [x + (r() - 0.5) * 6, y + (r() - 0.5) * 7]; line(c, [a, [a[0] + (r() - 0.5) * 5, a[1] + (r() - 0.5) * 2], [a[0] + (r() - 0.5) * 6, a[1] + (r() - 0.3) * 6]], 1.9, ink, taper); } } }
  // 말린 축
  for (const x of [-44, 44]) { c.fillStyle = slope(c, [x - 5, 0], [x + 5, 0], [[0, dark], [0.35, shade(paper, 0.35)], [1, shade(dark, -0.3)]]); c.fillRect(x - 5, -33, 10, 66); c.fillStyle = slope(c, [x - 3, 0], [x + 3, 0], [[0, "#8c5420"], [0.4, "#ffe08c"], [1, "#a86824"]]); for (const y of [-44, 33]) { c.beginPath(); c.roundRect(x - 3.4, y, 6.8, 11, 2.4); c.fill(); } }
};
const blade = (light: string, mid: string, deep: string, grip: string): Painter => (c) => {
  aura(c, 0, -10, 30, mid, 0.4);
  c.save(); c.shadowColor = mid; c.shadowBlur = 10; const edge: P[] = [[0, -49], [4.6, -39], [4, 18], [-4, 18], [-4.6, -39]]; trace(c, edge); c.fillStyle = slope(c, [-5, 0], [5, 0], [[0, "#ffffff"], [0.46, light], [0.5, mid], [1, deep]]); c.fill(); c.restore();
  seg(c, [0, -42], [0, 14], 0.8, "#ffffff"); trace(c, edge); c.strokeStyle = shade(deep, -0.35); c.lineWidth = 0.7; c.stroke();
  blob(c, [[-13, 16], [-6, 20], [0, 18], [6, 20], [13, 16], [10, 24], [0, 25], [-10, 24]], slope(c, [0, 16], [0, 26], [[0, "#fff0b0"], [1, "#a8681c"]])); disc(c, 0, 21, 2.4, grip);
  c.fillStyle = shade(grip, -0.4); c.fillRect(-2.2, 24, 4.4, 17); for (let y = 26; y < 41; y += 3) seg(c, [-2.2, y], [2.2, y + 1.6], 0.8, "#f0d488"); disc(c, 0, 43, 3.2, "#e8b850"); line(c, [[0, 45], [3, 47], [1, 50]], 2, grip, taper);
};
const gold = (c: Ctx, d: number) => fade(c, -d * 0.35, -d * 0.4, d * 1.7, [[0, "#fff8d0"], [0.35, "#f4c45c"], [0.75, "#b8742c"], [1, "#6c3c1c"]]);
const dial = (c: Ctx, d: number, face: Stops) => {
  disc(c, 0, 0, d, gold(c, d)); hoop(c, d - 0.6, 1.1, "#5c3018"); disc(c, 0, 0, d * 0.86, fade(c, 0, 0, d, face)); hoop(c, d * 0.86, 0.9, "#7c4820"); hoop(c, d * 0.66, 0.4, "#a87c40");
  c.fillStyle = "#4c2c1c"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = `700 ${d * 0.17}px Georgia, serif`;
  ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"].forEach((n, i) => { c.save(); c.rotate((i / 12) * TAU); c.fillText(n, 0, -d * 0.76); c.restore(); });
  around(c, 60, (i) => seg(c, [0, -d * 0.63], [0, -d * (i % 5 ? 0.61 : 0.58)], i % 5 ? 0.4 : 1, "#6c4424"));
};

const PAINTERS = {
  // ---- 소용돌이와 별 ----
  milky: (c, r) => {
    aura(c, 0, 0, 50, "#a888f0", 0.5);
    swirl(c, r, [["#a8c8fc", "#7c98ec", "#d4e6ff", "#8cb0f8"], ["#f8b8dc", "#e88cc4", "#ffdcee", "#f4a0d0"], ["#c0a4f8", "#9478e0", "#e4d8ff", "#a88cf0"]]);
    for (let i = 0; i < 150; i++) { const k = r(), [x, y] = polar(r() * TAU, 6 + k * 41); c.globalAlpha = 0.4 + r() * 0.6; disc(c, x, y, 0.25 + r() * 0.65, "#ffffff"); } c.globalAlpha = 1;
    for (let i = 0; i < 9; i++) { const [x, y] = polar(i * 2.4, 16 + i * 3.3); aura(c, x, y, 5, "#ffe8a0", 0.7); star(c, x, y, 2.4 + r() * 2.2, "#fff6cc", 4, 0.25); }
  },
  "milky-core": (c, r) => { aura(c, 0, 0, 48, "#ffffff"); swirl(c, r, [["#ffffff", "#ffe8f8"], ["#fff0c8", "#ffffff"]], { turns: 0.8, wide: 11, hairs: 20, reach: 40 }); },
  galaxy: (c, r) => {
    aura(c, 0, 0, 50, "#5a3cc0", 0.75);
    swirl(c, r, [["#6c5ce0", "#9c7cf8", "#4858c8", "#c8b0ff"], ["#d068b8", "#8c58d8", "#f4a4d4", "#6048c0"]], { turns: 1.15, wide: 15, hairs: 54 });
    for (let i = 0; i < 620; i++) { const k = pow(r(), 0.8), a = (i % 2) * PI + k * 1.15 * TAU + (r() - 0.5) * (1.1 - k * 0.5), [x, y] = polar(a, 4 + pow(k, 0.85) * 42); c.globalAlpha = 0.35 + r() * 0.65; disc(c, x, y, 0.2 + pow(r(), 3) * 1, ["#ffffff", "#d0e0ff", "#ffd8f0", "#fff0c0"][i % 4]!); }
    c.globalAlpha = 1; aura(c, 0, 0, 20, "#fff0d0"); aura(c, 0, 0, 9, "#ffffff");
  },
  "galaxy-stars": (c, r) => { for (let i = 0; i < 34; i++) { const [x, y] = polar(r() * TAU, 14 + r() * 32), d = 1.2 + pow(r(), 2) * 3.4; aura(c, x, y, d * 1.8, "#a8b8ff", 0.6); star(c, x, y, d, "#ffffff", 4, 0.16); } },
  accretion: (c, r) => {
    // 안쪽은 희게 달아오르고 바깥으로 갈수록 붉고 보랏빛으로 식는다.
    for (let i = 0; i < 560; i++) { const k = pow(r(), 0.8), d = 21 + k * 27, a = r() * TAU, long = 0.25 + r() * 0.9; c.beginPath(); c.arc(0, 0, d, a, a + long); c.strokeStyle = k < 0.12 ? "#fffbe8" : k < 0.3 ? "#ffd890" : k < 0.52 ? "#ff9a54" : k < 0.75 ? "#e0588c" : "#7c44c8"; c.globalAlpha = (1 - k * 0.65) * (0.3 + r() * 0.6); c.lineWidth = 0.4 + r() * 1.3; c.lineCap = "round"; c.stroke(); }
    c.globalAlpha = 1; hoop(c, 20.6, 1.6, "#fffdf0");
  },
  "black-disc": (c) => { aura(c, 0, 0, 50, "#f09050", 0.8); disc(c, 0, 0, 37, fade(c, 0, 0, 37, [[0, "#000004"], [0.86, "#07040f"], [1, "#2c1440"]])); hoop(c, 37.6, 1.8, "#ffe8c0"); hoop(c, 40, 0.7, "#ffb070"); },
  // ---- 마법진 ----
  "sigil-rose": sigil("#e8487c", "#ffd8e6", (c) => { around(c, 5, () => { petalAt(c, 9, 24, 13, "#f0588c38", "#ffd8e6"); petalAt(c, 12, 16, 7, "#ff9cc030", "#ffb4d0"); }); around(c, 5, () => petalAt(c, 4, 15, 8, "#ff80a840", "#ffeef4"), PI / 5); for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(0, 0, 2 + i * 2.2, i * 2, i * 2 + 4.6); c.strokeStyle = "#ffeef4"; c.lineWidth = 1.7; c.stroke(); } }),
  "sigil-moon": sigil("#4878f0", "#dcecff", (c) => { for (const q of [0, PI / 3]) { trace(c, Array.from({ length: 3 }, (_, i) => polar(q + (i / 3) * TAU - PI / 2, 32))); c.strokeStyle = "#bcd8ff"; c.lineWidth = 1.7; c.stroke(); } around(c, 6, () => { c.translate(0, -23); c.beginPath(); c.arc(0, 0, 4.4, 0.5, TAU - 0.5); c.arc(2.2, 0, 3.6, TAU - 0.9, 0.9, true); c.fillStyle = "#e8f4ff"; c.fill(); }, PI / 6); c.beginPath(); c.arc(0, 0, 11, 0.7, TAU - 0.7); c.arc(5.4, 0, 9, TAU - 1.1, 1.1, true); c.fillStyle = "#f4faff"; c.fill(); star(c, 8, 0, 4.4, "#ffffff", 4, 0.25); }),
  "sigil-sun": sigil("#f08c28", "#fff0b8", (c) => { trace(c, Array.from({ length: 7 }, (_, i) => polar((i * 3 * TAU) / 7 - PI / 2, 32))); c.strokeStyle = "#ffd878"; c.lineWidth = 1.7; c.stroke(); around(c, 14, (i) => { trace(c, [[-2.2, -13], [0, i % 2 ? -20 : -26], [2.2, -13]]); c.fillStyle = i % 2 ? "#ffc85c" : "#fff0b8"; c.fill(); }); hoop(c, 11, 1.9, "#fff4c8"); disc(c, 0, 0, 8, "#ffd87880"); around(c, 8, () => seg(c, [0, -3], [0, -6.6], 1.4, "#fffbe4")); }),
  "sigil-inner": (c, r) => { hoop(c, 46, 2.4, "#ffffffa0"); around(c, 12, (i) => { seg(c, [0, -40], [0, -46], 1, "#ffffff"); if (i % 3 === 0) star(c, 0, -43, 4, "#ffffff", 4, 0.3); }); for (let i = 0; i < 24; i++) { const [x, y] = polar(r() * TAU, r() * 38); disc(c, x, y, 0.8, "#ffffffb0"); } },
  // ---- 팔괘 ----
  trigrams: (c, r) => {
    aura(c, 0, 0, 50, "#3cc4a0", 0.42); disc(c, 0, 0, 45, fade(c, 0, 0, 45, [[0, "#0c2c3400"], [0.46, "#0f3438c0"], [1, "#174c4cd8"]]));
    // 붓으로 한 번에 두른 두 획
    for (const [d, w] of [[44, 4.4], [24, 2.4]] as const) brush(c, r, Array.from({ length: 22 }, (_, i) => polar(-1.2 + (i / 21) * (TAU + 0.12), d)), (k) => w * (1.15 - 0.6 * k), ["#e8fff4", "#a4f0d0", "#ffffff"], { hairs: 14, dry: 0.12, alpha: 0.95, fine: 1.3 });
    [0b111, 0b110, 0b101, 0b100, 0b000, 0b001, 0b010, 0b011].forEach((bits, i) => { c.save(); c.rotate((i / 8) * TAU); for (let k = 0; k < 3; k++) { const y = -29.5 - k * 4.2, whole = (bits >> k) & 1; c.save(); c.shadowColor = "#5cf0c0"; c.shadowBlur = 6; if (whole) line(c, [[-7, y], [0, y - 0.3], [7, y]], 2.9, "#f4fff8", () => 1); else for (const s of [-1, 1]) line(c, [[s * 1.5, y], [s * 4.4, y - 0.2], [s * 7, y]], 2.9, "#f4fff8", () => 1); c.restore(); } c.restore(); });
  },
  taiji: (c) => {
    aura(c, 0, 0, 50, "#8cf4d0", 0.7); disc(c, 0, 0, 40, "#f8fff8");
    c.beginPath(); c.arc(0, 0, 40, PI / 2, -PI / 2); c.arc(0, -20, 20, -PI / 2, PI / 2); c.arc(0, 20, 20, -PI / 2, PI / 2, true); c.closePath(); c.fillStyle = fade(c, -10, 0, 60, [[0, "#1c3438"], [1, "#081418"]]); c.fill();
    disc(c, 0, -20, 6, "#f8fff8"); disc(c, 0, 20, 6, "#0c1c20"); hoop(c, 40, 2.4, "#a8f4d4");
  },
  // ---- 태양 ----
  "sun-rays": (c) => { aura(c, 0, 0, 50, "#ffb040", 0.5); around(c, 24, (i) => { const l = i % 2 ? 40 : 49; c.beginPath(); c.moveTo(-3.4, -24); if (i % 2) c.quadraticCurveTo(-1, -l * 0.8, 0, -l); else { c.bezierCurveTo(-7, -32, 3, -38, 0, -l); } c.quadraticCurveTo(i % 2 ? 1 : 6, -34, 3.4, -24); c.fillStyle = slope(c, [0, -24], [0, -l], [[0, "#fff0a0"], [0.5, "#f8a838"], [1, "#e0582850"]]); c.fill(); }); },
  "sun-wheel": (c) => {
    c.beginPath(); c.arc(0, 0, 47, 0, TAU); c.arc(0, 0, 33, 0, TAU, true); c.fillStyle = gold(c, 47); c.fill(); for (const [d, w] of [[47, 1.2], [44, 0.6], [36, 0.6], [33, 1.2]] as const) hoop(c, d, w, "#7c4018");
    around(c, 16, (i) => { petalAt(c, 36.4, 7.4, 3.4, i % 2 ? "#c83c50" : "#2f88b8", "#fff0b0"); c.rotate(PI / 16); disc(c, 0, -40, 1.5, "#fff8d8"); });
    around(c, 8, () => { line(c, [[0, -33], [-7, -24], [0, -13]], 2.4, "#e8a83c"); line(c, [[0, -33], [7, -24], [0, -13]], 2.4, "#c8802c"); disc(c, 0, -23, 2.6, "#fff0b0"); disc(c, 0, -23, 1.6, "#e05840"); }); hoop(c, 13, 3, "#e8a83c"); disc(c, 0, 0, 10, gold(c, 10)); around(c, 8, () => petalAt(c, 1, 7, 2.6, "#fff4c4", "#a85c20"));
  },
  corona: (c, r) => { c.save(); aura(c, 0, 0, 50, "#ff9030", 0.7); for (let i = 0; i < 150; i++) { const a = r() * TAU, l = 32 + pow(r(), 1.6) * 17, bend = (r() - 0.5) * 0.35; c.globalAlpha = 0.35 + r() * 0.5; line(c, [polar(a, 25), polar(a + bend * 0.4, (25 + l) / 2), polar(a + bend, l)], 2.8 + r() * 3, ["#fff4c8", "#ffd070", "#ff9c40", "#f0602c"][i % 4]!, taper); } c.restore(); },
  eclipse: (c, r) => { aura(c, 0, 0, 50, "#ffe0a0"); disc(c, 0, 0, 40, fade(c, 6, 6, 44, [[0, "#1c1430"], [0.8, "#0c0818"], [1, "#04020a"]])); c.save(); c.beginPath(); c.arc(0, 0, 40, 0, TAU); c.clip(); c.globalAlpha = 0.3; for (let i = 0; i < 14; i++) { const [x, y] = polar(r() * TAU, r() * 34), d = 2 + r() * 6; disc(c, x, y, d, "#2c2044"); } c.restore(); hoop(c, 40.4, 1.5, "#fff8e0"); aura(c, 27, -29, 17, "#ffffff"); star(c, 27, -29, 12, "#ffffff", 4, 0.12); },
  // ---- 쇠와 얼음 ----
  shuriken: (c) => {
    around(c, 4, () => { trace(c, curve([[-4, -4], [-15, -13], [-10, -28], [2, -49]], 24).concat(curve([[2, -49], [4, -30], [9, -16], [4, -4]], 24))); c.fillStyle = slope(c, [-12, -20], [8, -20], [[0, "#f8fcff"], [0.42, "#a8b8d4"], [0.46, "#5c6c90"], [1, "#2c3450"]]); c.fill(); c.strokeStyle = "#141828"; c.lineWidth = 0.9; c.stroke(); line(c, [[-13, -14], [-9, -28], [1.6, -47]], 1.4, "#ffffff"); line(c, [[0, -9], [-1.4, -26], [1.6, -44]], 0.9, "#1c2038"); });
    disc(c, 0, 0, 12, fade(c, -4, -4, 17, [[0, "#c8d4e8"], [0.6, "#5c6888"], [1, "#20263c"]])); hoop(c, 12, 1, "#141828"); hoop(c, 8.4, 1.4, "#c83c4c"); c.globalCompositeOperation = "destination-out"; disc(c, 0, 0, 5, "#000"); c.globalCompositeOperation = "source-over"; hoop(c, 5, 0.9, "#e8f0ff");
  },
  snowflake: (c) => {
    aura(c, 0, 0, 50, "#70c0ff", 0.42); c.save(); c.shadowColor = "#58b0ff"; c.shadowBlur = 8;
    around(c, 6, () => { trace(c, [[-1.9, 0], [-1.3, -41], [0, -49], [1.3, -41], [1.9, 0]]); c.fillStyle = slope(c, [-2, 0], [2, 0], [[0, "#ffffff"], [0.5, "#d4f0ff"], [1, "#7cc0f0"]]); c.fill(); for (const [y, l] of [[-14, 9], [-24, 14], [-34, 9]] as const) for (const s of [-1, 1]) { trace(c, [[0, y], [s * l * 0.86, y - l * 0.62], [s * l, y - l * 0.94], [s * l * 0.7, y - l * 0.74], [0, y - 3.4]]); c.fillStyle = s < 0 ? "#ffffff" : "#a8dcff"; c.fill(); } trace(c, [[0, -45], [-3.4, -41], [0, -36], [3.4, -41]]); c.fillStyle = "#ffffff"; c.fill(); });
    trace(c, Array.from({ length: 6 }, (_, i) => polar((i / 6) * TAU, 11))); c.strokeStyle = "#ffffff"; c.lineWidth = 1.8; c.stroke(); around(c, 6, () => petalAt(c, 0, 9, 3.4, "#e8f8ff", "#78c0f0"), PI / 6); c.restore();
  },
  // ---- 천구의와 시계 ----
  "astro-frame": (c) => { hoop(c, 46, 5, gold(c, 48)); hoop(c, 48.4, 0.8, "#5c3018"); hoop(c, 43.6, 0.8, "#5c3018"); around(c, 72, (i) => seg(c, [0, -44.4], [0, i % 6 ? -45.6 : -47.6], i % 6 ? 0.4 : 0.9, "#4c2410")); around(c, 12, (i) => { star(c, 0, -46, 2.6, i % 3 ? "#fff8dc" : "#7ce0f8", 4, 0.35); }); },
  "astro-ring": (c) => { hoop(c, 45, 4.6, slope(c, [-45, -45], [45, 45], [[0, "#fff4c0"], [0.35, "#e0a040"], [0.6, "#8c5424"], [1, "#f8d070"]])); hoop(c, 47.4, 0.7, "#5c3018"); hoop(c, 42.6, 0.7, "#5c3018"); around(c, 24, (i) => (i % 4 ? disc(c, 0, -45, 0.7, "#5c3018") : disc(c, 0, -45, 2.7, ["#ff7c74", "#70dcf4", "#ffec90"][(i / 4) % 3]!))); },
  "astro-globe": (c, r) => { aura(c, 0, 0, 50, "#5c80f0", 0.7); disc(c, 0, 0, 36, fade(c, -12, -14, 56, [[0, "#a8d0ff"], [0.4, "#3c58c0"], [1, "#101438"]])); const p = Array.from({ length: 11 }, () => polar(r() * TAU, pow(r(), 0.6) * 31)); c.globalAlpha = 0.6; for (let i = 1; i < 11; i++) seg(c, p[i - 1]!, p[i]!, 0.7, "#c8dcff"); c.globalAlpha = 1; for (const [x, y] of p) star(c, x, y, 4.6, "#fff8d8", 4, 0.28); hoop(c, 36, 2, "#e8b050"); },
  clock: (c) => { aura(c, 0, 0, 50, "#f0b850", 0.5); dial(c, 47, [[0, "#fff8e4f0"], [0.7, "#f0d8a4e8"], [1, "#b88448e8"]]); around(c, 12, () => { disc(c, 0, -46, 1.3, "#fff8dc"); }); },
  gear: (c) => { c.globalAlpha = 0.95; trace(c, Array.from({ length: 48 }, (_, i) => polar((i / 48) * TAU, i % 4 < 2 ? 46 : 37))); c.fillStyle = gold(c, 46); c.fill(); c.strokeStyle = "#5c3018"; c.lineWidth = 1.4; c.stroke(); c.globalCompositeOperation = "destination-out"; around(c, 5, () => blob(c, [[-7, -14], [0, -12], [7, -14], [9, -27], [0, -30], [-9, -27]], "#000")); c.globalCompositeOperation = "source-over"; disc(c, 0, 0, 8, "#c83c4c"); hoop(c, 8, 1.6, "#5c3018"); },
  /** 가운데에서 위로 뻗은 바늘 */
  "clock-hand": (c) => { c.save(); c.shadowColor = "#00000080"; c.shadowBlur = 4; blob(c, [[-1.4, 7], [-1.6, -14], [-4.4, -21], [0, -41], [4.4, -21], [1.6, -14], [1.4, 7]], "#2c2038"); blob(c, [[0, -22], [-1.8, -24], [0, -33], [1.8, -24]], "#f0b850"); disc(c, 0, 0, 4.4, "#2c2038"); disc(c, 0, 0, 2.2, "#f0b850"); c.restore(); },
  "pocket-watch": (c) => { hoop(c, 5.6, 2.4, "#d89c40", 0, -43); c.fillStyle = "#c08030"; c.fillRect(-3.6, -40, 7.2, 7); c.save(); c.translate(0, 4); dial(c, 40, [[0, "#fffdf4"], [0.8, "#f4e4c4"], [1, "#c8a068"]]); c.globalAlpha = 0.4; blob(c, [[-26, -18], [-6, -31], [10, -30], [-14, -10], [-28, 4]], "#ffffff"); c.restore(); },
  // ---- 행성과 연꽃 ----
  planet: (c, r) => { aura(c, 0, 0, 50, "#ffb068", 0.5); c.save(); c.beginPath(); c.arc(0, 0, 40, 0, TAU); c.clip(); c.fillStyle = "#e8a068"; c.fillRect(-50, -50, 100, 100); for (let i = 0; i < 22; i++) { const y = -42 + i * 4; brush(c, r, [[-46, y], [-15, y + sin(i) * 3.4], [18, y - cos(i * 1.7) * 3], [46, y + 1]], () => 5.4, [["#ffd8a0", "#f8c088"], ["#d87c50", "#e89868"], ["#fff0d0", "#ffd8a8"], ["#b85c48", "#d87c50"]][i % 4]!, { hairs: 12, dry: 0, alpha: 0.8 }); } blob(c, [[6, 10], [16, 6], [26, 11], [17, 17]], "#c84c3c"); hoop(c, 5, 1, "#ffd0a0", 16, 11.6); disc(c, 0, 0, 40, fade(c, -14, -16, 62, [[0, "#ffffff50"], [0.35, "#ffffff00"], [0.7, "#5c1c4c60"], [1, "#1c0838f0"]])); c.restore(); },
  "planet-ring": (c, r) => ringOf(c, r, false),
  "planet-ring-front": (c, r) => ringOf(c, r, true),
  lotus: (c) => { aura(c, 0, 0, 50, "#f080b0", 0.4); for (const [n, from, long, wide, a, b, turn] of [[12, 12, 36, 12, "#c83c78", "#ffc0d8", 0], [12, 10, 28, 10, "#e86ca0", "#ffe4ee", PI / 12]] as const) around(c, n, () => { petalAt(c, from, long, wide, slope(c, [0, -from], [0, -from - long], [[0, a], [0.55, b], [0.86, "#fff4f4"], [1, "#f48cb0"]]), "#a82c60"); c.globalAlpha = 0.35; for (const x of [-2, 0, 2]) line(c, [[x * 0.4, -from - 4], [x, -from - long * 0.5], [x * 0.3, -from - long * 0.9]], 0.6, a); c.globalAlpha = 1; }, turn); },
  "lotus-core": (c) => { aura(c, 0, 0, 50, "#ffe070"); around(c, 30, (i) => { seg(c, [0, -10], [0, -30 - (i % 3) * 5], 0.9, "#fff0a0"); disc(c, 0, -31 - (i % 3) * 5, 2, "#fffbe0"); }); },
  // ---- 달 ----
  "rabbit-moon": (c, r) => {
    moon(c, r, "#fffdf0", "#ffe89c", "#e0a040"); c.save(); c.beginPath(); c.arc(0, 0, 41, 0, TAU); c.clip(); c.globalAlpha = 0.78; const ink = "#a8682c";
    // 계수나무 아래에서 방아를 찧는 토끼
    line(c, [[25, 42], [20, 18], [25, 2], [14, -14]], 6, ink, (k) => 1 - k * 0.6); line(c, [[23, 6], [31, -6], [34, -16]], 3, ink, taper); for (let i = 0; i < 46; i++) { const [x, y] = polar(r() * TAU, pow(r(), 0.6) * 17, 20, -17); disc(c, x, y * 0.92, 2 + r() * 2.4, ink); }
    blob(c, [[-20, 30], [-24, 16], [-16, 7], [-7, 12], [-6, 30]], ink); disc(c, -12, 3, 6.4, ink); for (const [x, y] of [[-20, -15], [-13, -18]] as const) line(c, [[-13, 0], [(x - 13) / 2 - 1, -8], [x, y]], 4.4, ink, (k) => sin(min(1, k + 0.15) * PI * 0.95)); line(c, [[-9, 14], [0, 11], [4, 8]], 3.4, ink); line(c, [[3, -6], [4, 8], [5, 20]], 3.2, ink, () => 1); blob(c, [[-3, 21], [13, 21], [9, 27], [11, 34], [-1, 34], [1, 27]], ink); disc(c, -21, 27, 3, ink); c.restore();
  },
  "haunted-moon": (c, r) => {
    moon(c, r, "#ffe8a0", "#f4a438", "#a83c1c"); c.save(); c.beginPath(); c.arc(0, 0, 41, 0, TAU); c.clip(); const ink = "#1c1028";
    // 뒤틀린 나무와 묘비, 박쥐
    line(c, [[-34, 44], [-25, 20], [-30, 2], [-17, -16]], 8, ink, (k) => 1 - k * 0.75); for (const p of [[[-28, 8], [-15, 3], [-7, -7]], [[-29, 2], [-38, -9], [-37, -20]], [[-23, -9], [-13, -14], [-10, -25]], [[-15, 3], [-9, 6], [-3, 3]], [[-21, -12], [-23, -22], [-18, -30]]] as readonly P[][]) line(c, p, 3.2, ink, taper); blob(c, [[-46, 34], [-20, 29], [6, 33], [24, 29], [46, 35], [46, 50], [-46, 50]], ink); blob(c, [[9, 34], [9, 21], [14, 17], [19, 21], [19, 34]], ink); c.fillRect(27, 18, 2.6, 15); c.fillRect(23.6, 22, 9.4, 2.6);
    for (const [x, y, q] of [[17, -17, 1], [31, -4, 0.62], [4, -28, 0.55]] as const) { c.save(); c.translate(x, y); c.scale(q, q); both(c, () => blob(c, [[0, -1], [5, -5], [14, -6], [11, 0], [8, 0], [5, 3], [2, 2]], ink)); trace(c, [[-2, -2], [-1.6, -6], [0, -3], [1.6, -6], [2, -2]]); c.fill(); c.restore(); } c.restore();
  },
  crescent: (c, r) => { c.save(); aura(c, -7, 0, 48, "#ffd870", 0.45); c.beginPath(); c.arc(0, 0, 45, -1.05, 1.05, true); c.arc(15, 0, 39.5, 1.42, -1.42); c.closePath(); c.fillStyle = slope(c, [-45, -20], [10, 30], [[0, "#fffbe0"], [0.4, "#ffdc84"], [1, "#c87c38"]]); c.fill(); c.clip(); for (let i = 0; i < 20; i++) { const x = -44 + r() * 26, y = -34 + r() * 68, d = 1 + r() * 4.4; c.globalAlpha = 0.3; disc(c, x, y, d, "#c08038"); hoop(c, d, 0.6, "#fff4c8", x + 0.5, y + 0.5); } c.restore(); for (const [x, y, d] of [[8, -16, 6], [20, 4, 4.4], [3, 13, 3.4], [22, -26, 3]] as const) { aura(c, x, y, d * 2, "#ffe89c", 0.6); star(c, x, y, d, "#fffbe4", 5, 0.45); } },
  cloud: cloudy("#fff8e8", "#e8d4d8", "#b89cb8"),
  "dark-cloud": cloudy("#8c6c9c", "#5c4474", "#2c1c40"),
  // ---- 먹그림 ----
  "ink-smoke": (c, r) => { for (let i = 0; i < 7; i++) { const q = i / 7; brush(c, r, Array.from({ length: 12 }, (_, k) => polar(q * TAU + k * 0.3, 15 + k * 2.6 + sin(k + i) * 2)), (k) => 9 * sin(min(1, k + 0.1) * PI), i % 2 ? ["#f0a04c", "#ffd890", "#d86c2c"] : ["#2c2034", "#17131f", "#4c3444"], { hairs: 24, dry: 0.8, alpha: i % 2 ? 0.4 : 0.62 }); } },
  tiger,
  "tiger-eyes": (c) => { c.translate(0, -2); both(c, () => { aura(c, 17, -7, 13, "#ffc030", 0.9); aura(c, 17, -7, 5, "#fffbd0"); }); },
  "ink-stroke": (c, r) => {
    // 어두운 곳에서도 보이게 마른 종이 빛을 먼저 깔고 먹을 얹는다.
    const p: P[] = [[-46, 2], [-20, -5], [12, 4], [48, -2]], w = (k: number) => 62 * pow(1 - k, 0.45) * min(1, 0.55 + k * 5);
    brush(c, r, p, (k) => w(k) + 12, ["#f4e8d0", "#e0d0b4"], { hairs: 44, dry: 0.7, alpha: 0.75 }); brush(c, r, p, w, [INK, "#241c30", "#0c0a14", "#3c3048"], { hairs: 90, dry: 0.75, alpha: 0.95, fine: 1.2 });
    for (let i = 0; i < 44; i++) { const x = -44 + r() * 90; disc(c, x, (r() - 0.5) * 84, 0.5 + pow(r(), 3) * 3, r() > 0.25 ? INK : "#c83438"); }
  },
  "azure-body": dragonBody(AZURE), "azure-head": dragonHead(AZURE),
  "golden-body": dragonBody(GOLDEN), "golden-head": dragonHead(GOLDEN),
  // ---- 여우 ----
  "fox-tail": (c, r) => {
    const w = (k: number) => 14 + 74 * pow(sin(pow(k, 1.25) * PI * 0.86 + 0.16), 1.15) * (k > 0.93 ? pow((1 - k) / 0.07, 0.6) : 1);
    // 어두운 털 위로 핏빛과 자줏빛, 끝은 창백하게 빛난다.
    brush(c, r, [[-49, 0], [-10, 0], [20, 0], [44, 0]], (k) => w(k) * 0.92, ["#2c0c24", "#1c0818", "#4c1030"], { hairs: 90, dry: 0.02, alpha: 1, fine: 1.6 });
    for (let i = 0; i < 620; i++) {
      const k = i / 620, x = -49 + k * 92, side = (r() * 2 - 1), y = side * (w(k) / 2) * 0.86, l = 9 + r() * 9, tip = k + (r() - 0.5) * 0.12;
      const color = tip > 0.78 ? ["#ffffff", "#fbe8ff", "#e8c4f4", "#d49ce4"][i % 4]! : tip > 0.66 ? ["#f0a4c8", "#c85c9c", "#e8c4f4"][i % 3]! : abs(side) > 0.72 ? ["#e0486c", "#ff8c94"][i % 2]! : ["#8c1c44", "#b82c50", "#5c1238", "#7c1840", "#d04460"][i % 5]!;
      c.globalAlpha = 0.86; line(c, [[x, y], [x + l * 0.55, y + side * 3.4], [min(49.6, x + l), y + side * (k > 0.8 ? -5 : 5.4) * r()]], 2.1, color, taper);
    }
    c.globalAlpha = 0.55; for (let i = 0; i < 26; i++) { const y = (r() - 0.5) * 34; line(c, [[-34 + r() * 24, y * 0.5], [4 + r() * 10, y], [30 + r() * 12, y * 0.6]], 0.9, i % 3 ? "#ff9ca8" : "#fff0ff"); }
  },
  "fox-eyes": (c) => both(c, () => { c.save(); c.translate(24, 0); c.rotate(-0.32); aura(c, 0, 0, 24, "#e03060", 0.85); blob(c, [[-17, 6], [-6, -5], [8, -7], [21, -6], [8, 4], [-6, 8]], "#ffd8e8"); disc(c, 2, -0.6, 6, "#ff3c68"); trace(c, [[2, -7], [4, -0.6], [2, 6], [0, -0.6]]); c.fillStyle = "#1c0414"; c.fill(); line(c, [[-18, 7], [-7, -6], [8, -9], [25, -12]], 2.8, "#5c0c30", taper); c.restore(); }),
  // ---- 물고기와 고래 ----
  "koi-red": koi("#fff8ee", "#e8502c", [[-36, -7], [-10, -7], [14, 0]]), "koi-gold": koi("#ffeebc", "#e09420", [[-28, -4], [0, -8], [20, 2], [-10, 9]]), "koi-ink": koi("#f4f4fc", "#2c3460", [[-38, -3], [-16, -8], [8, -4], [22, 3]]),
  whale: (c, r) => {
    const back: P[] = [[-49, 1], [-46, -14], [-30, -23], [-8, -22], [14, -12], [32, -4], [33, 3], [16, 9], [-6, 19], [-28, 21], [-44, 14]];
    for (const side of [-1, 1]) blob(c, [[29, 0], [36, side * 9 - 3], [49, side * 25 - 4], [45, side * 6 - 2], [36, 0]], slope(c, [30, 0], [48, side * 20], [[0, "#4470c8"], [1, "#a8d0ff"]]));
    aura(c, -14, 0, 44, "#6c98f0", 0.4); blob(c, back, slope(c, [0, -24], [0, 20], [[0, "#2c3c90"], [0.4, "#4c78d4"], [0.7, "#8cb8f4"], [1, "#e8f6ff"]]));
    c.save(); trace(c, curve([...back, back[0]!], 100)); c.clip();
    blob(c, [[-52, 5], [-30, 8], [-6, 11], [10, 10], [-2, 26], [-50, 26]], "#f0f8ff"); for (let i = 0; i < 8; i++) line(c, [[-50, 8 + i * 2], [-30, 11 + i * 1.8], [0 - i * 2, 12 + i * 1.4]], 0.8, "#7c9cd8");
    // 등에 은하수가 흐른다.
    for (let i = 0; i < 90; i++) { const x = -44 + r() * 76, y = -20 + r() * 20 + x * 0.1; c.globalAlpha = 0.4 + r() * 0.6; disc(c, x, y, 0.3 + pow(r(), 3) * 1.2, i % 3 ? "#ffffff" : "#fff0b0"); } c.globalAlpha = 1; for (const [x, y] of [[-32, -14], [-18, -9], [-4, -15], [8, -6], [-24, -18]] as const) star(c, x, y, 2.8, "#fffbe0", 4, 0.25); c.restore();
    blob(c, [[-24, 11], [-14, 14], [-2, 34], [-10, 33], [-22, 22]], slope(c, [-20, 12], [-4, 34], [[0, "#3c5cb8"], [1, "#8cb8f0"]])); disc(c, -37, 0, 2.6, "#101838"); disc(c, -37.8, -0.9, 0.9, "#ffffff"); line(c, [[-49, 4], [-41, 5.4], [-34, 4]], 1, "#1c2c68");
  },
  // ---- 불새와 빛 ----
  "phoenix-tail": (c, r) => { for (let i = 0; i < 90; i++) { const side = r() * 2 - 1, x = -48 + r() * 66; c.globalAlpha = 0.85; line(c, [[x, side * 8], [x + 14, side * (16 + r() * 13)], [x + 28, side * (13 + r() * 17)]], 5, ["#c8341c", "#f0642c", "#ffa03c", "#ffd060"][i % 4]!, taper); } c.globalAlpha = 1; line(c, [[-50, 0], [0, 0], [34, 0]], 7, "#fff0a8", () => 0.8); aura(c, 32, 0, 19, "#ffc040"); c.save(); c.translate(32, 0); for (const [w, h, f] of [[16, 33, "#f0642c"], [12, 25, "#ffd060"], [8, 17, "#2c7cb8"], [4, 9, "#101c40"]] as const) { c.beginPath(); c.ellipse(0, 0, w, h, 0, 0, TAU); c.fillStyle = f; c.fill(); } disc(c, -2, -5, 2, "#ffffff"); c.restore(); },
  /** 왼쪽 아래가 어깨인 오른쪽 날개 */
  "phoenix-wing": (c, r) => feathered(c, r, [["#a82418", "#e0482c", "#ff8c38"], ["#e05028", "#ff9838", "#ffd468"], ["#ff9c3c", "#ffd86c", "#fff8d0"]]),
  "phoenix-body": (c, r) => {
    aura(c, 0, -5, 40, "#ffa038", 0.5); for (let i = 0; i < 5; i++) line(c, [[-2, -31], [-7 - i * 3, -41 + i * 2], [-17 - i * 3, -46 + i * 5]], 3.4, ["#ffe070", "#ff9c3c", "#f0582c"][i % 3]!, taper);
    blob(c, [[-6, -32], [6, -34], [9, -25], [6, -14], [14, 4], [10, 24], [0, 36], [-11, 23], [-14, 4], [-5, -14]], slope(c, [0, -34], [0, 36], [[0, "#ffd860"], [0.4, "#ff8c30"], [1, "#b82c1c"]]));
    for (let i = 0; i < 60; i++) { const k = r(), y = -12 + k * 42, x = (r() - 0.5) * 21 * sin(min(1, k + 0.3) * PI * 0.8); c.beginPath(); c.arc(x, y, 3, 0.2, PI - 0.2); c.strokeStyle = i % 3 ? "#ffe08c" : "#c83c1c"; c.globalAlpha = 0.65; c.lineWidth = 1; c.stroke(); } c.globalAlpha = 1;
    trace(c, curve([[7, -31], [15, -29], [19, -22], [12, -25], [6, -25]], 20)); c.fillStyle = "#fff0a8"; c.fill(); disc(c, 3.4, -28.6, 2.5, "#fffbe0"); disc(c, 4, -28.6, 1.5, "#401020"); line(c, [[-3, -31], [2, -33], [8, -31]], 1.6, "#a82418");
  },
  "light-wing": (c, r) => { aura(c, -4, 4, 46, "#ffd878", 0.34); feathered(c, r, [["#d8843c", "#f8c468", "#fff0b8"], ["#e8a04c", "#ffdc8c", "#fff8dc"], ["#f8c870", "#fff4cc", "#ffffff"]]); },
  "light-halo": (c, r) => { hoop(c, 41, 7, "#ffd87048"); brush(c, r, Array.from({ length: 24 }, (_, i) => polar((i / 23) * TAU, 41)), () => 5, ["#fff8d8", "#ffe490", "#ffffff"], { hairs: 14, dry: 0, alpha: 0.95 }); around(c, 12, (i) => star(c, 0, -41, i % 3 ? 3 : 7, "#ffffff", 4, 0.24)); },
  // ---- 몸 둘레 ----
  scroll: scroll("#f8e8c4", "#b88c54", "#2c1c28", "#c8343c"),
  "scroll-red": scroll("#f0d8b0", "#a4703c", "#8c1c2c", "#6c3c9c"),
  water: (c, r) => { brush(c, r, [[-50, 0], [-16, -3], [16, 3], [50, 0]], () => 62, ["#1c6cc0", "#2f8cdc", "#58b8f0"], { hairs: 50, dry: 0, alpha: 0.55, fine: 1.3 }); brush(c, r, [[-50, -16], [-10, -24], [20, -14], [50, -16]], () => 34, ["#a8ecff", "#ffffff", "#78d0f8"], { hairs: 34, dry: 0, alpha: 0.75 }); for (let i = 0; i < 9; i++) { const x = -46 + i * 11.4; line(c, Array.from({ length: 9 }, (_, k) => polar(PI + k * 0.55, 8 - k * 0.7, x + 4, -22)), 2.6, "#ffffff", taper); } for (let i = 0; i < 40; i++) disc(c, -49 + r() * 98, -30 - r() * 16, 0.4 + r() * 1.1, "#e8fcff"); },
  wind: (c, r) => { brush(c, r, [[-50, 0], [-14, -7], [20, 6], [48, 0]], (k) => 76 * pow(1 - k, 0.7) + 5, ["#ffffff", "#b8f8dc", "#78dcb8"], { hairs: 34, dry: 0.75, alpha: 0.62, fine: 0.7 }); line(c, [[-49, 0], [-10, -9], [20, 5], [48, 0]], 7, "#f4fffa", taper); },
  "spirit-sword": blade("#dcf0ff", "#78b0ff", "#3c60d0", "#4c70e0"), "sword-silver": blade("#e8f0f8", "#a8b8d0", "#58688c", "#b83448"), "sword-jade": blade("#d8fff0", "#68d8b0", "#1c7c68", "#2c8c70"),
  silk: (c, r) => { c.fillStyle = slope(c, [0, -44], [0, 44], [[0, "#d0fff000"], [0.12, "#c4fff0"], [0.36, "#6cecd0"], [0.6, "#50a8f0"], [0.82, "#9c78f0"], [1, "#e078d800"]]); c.fillRect(-50, -46, 100, 92); for (let i = 0; i < 34; i++) { const y = -40 + r() * 80; c.globalAlpha = 0.2 + r() * 0.4; line(c, [[-50, y], [-18, y + (r() - 0.5) * 12], [16, y + (r() - 0.5) * 12], [50, y]], 1.4, i % 3 ? "#ffffff" : "#3c50b8", () => 1); } },
  aurora: (c, r) => { for (let i = 0; i < 110; i++) { const x = -49 + r() * 98, top = -48 + r() * 24, edge = min(1, (50 - abs(x)) / 14); c.globalAlpha = (0.12 + r() * 0.3) * edge; c.fillStyle = slope(c, [0, top], [0, 48], [[0, "#9c60f000"], [0.35, "#7c78f8"], [0.62, "#40d8d8"], [0.88, "#7cffc0"], [1, "#d0ffe000"]]); c.fillRect(x, top, 1 + r() * 5, 48 - top); } },
  beam: (c, r) => { for (let i = 0; i < 26; i++) { const x = (r() - 0.5) * 30, w = 6 + r() * 14; c.globalAlpha = 0.17; trace(c, [[x * 0.4 - w * 0.2, -50], [x * 0.4 + w * 0.2, -50], [x + w / 2 + 6, 50], [x - w / 2 - 6, 50]]); c.fillStyle = slope(c, [0, -50], [0, 50], [[0, "#fff8dc00"], [0.16, "#fff8dc"], [0.6, "#ffe098"], [1, "#ffd07000"]]); c.fill(); } },
  wave: (c, r) => {
    // 왼쪽에서 솟아 오른쪽 위로 말려 덮치는 물결
    const body: P[] = [[-50, 46], [-48, 10], [-38, -18], [-18, -40], [8, -47], [31, -38], [41, -21], [34, -25], [22, -30], [6, -28], [-4, -14], [-2, 6], [12, 24], [32, 34], [50, 38], [50, 46]];
    blob(c, body, slope(c, [-30, -40], [10, 46], [[0, "#2c88c8"], [0.4, "#1c5ca4"], [1, "#0c2c64"]]));
    c.save(); trace(c, curve([...body, body[0]!], 140)); c.clip(); for (let i = 0; i < 15; i++) { const o = i * 4.2; brush(c, r, [[-48 + o, 50], [-46 + o * 0.96, 10 + o * 0.2], [-34 + o * 0.84, -20 + o * 0.4], [-12 + o * 0.5, -40 + o * 0.42], [12 + o * 0.2, -44 + o * 0.45]], (k) => 3.4 - k * 1.6, i % 3 ? ["#7cc8f0", "#a8e4fc"] : ["#f0fcff", "#c8f0ff"], { hairs: 6, dry: 0.1, alpha: 0.75 }); } c.restore();
    // 발톱처럼 갈라지는 물거품
    for (let i = 0; i < 40; i++) { const [x, y] = curve([[-38, -20], [-18, -41], [8, -48], [31, -39], [41, -21]], 40)[i]!; disc(c, x + (r() - 0.5) * 3, y + (r() - 0.5) * 3, 2 + r() * 2.6, r() > 0.3 ? "#ffffff" : "#d0f0fc"); } for (let i = 0; i < 13; i++) { const [x, y] = curve([[8, -45], [28, -38], [41, -22], [36, -17]], 12)[i]!, a = 0.5 + i * 0.12; line(c, [[x, y], polar(a, 7, x, y), polar(a + 0.9, 13 + r() * 4, x, y)], 4.4, i % 3 ? "#ffffff" : "#b8e8fc", taper); disc(c, ...polar(a + 0.9, 17 + r() * 5, x, y), 0.9 + r(), "#ffffff"); }
    for (let i = 0; i < 24; i++) disc(c, -48 + i * 4.2, 42 + sin(i) * 2 - (i > 12 ? 4 : 0), 3 + r() * 2.4, i % 2 ? "#ffffffe0" : "#c8ecfce0");
  },
  "wave-back": (c, r) => { const body: P[] = [[-50, 48], [-46, 14], [-30, -8], [-8, -22], [16, -18], [26, -6], [14, -8], [4, 2], [12, 18], [30, 14], [44, 4], [50, 22], [50, 48]]; blob(c, body, slope(c, [0, -22], [0, 48], [[0, "#3c70b0"], [1, "#0c2450"]])); c.save(); trace(c, curve([...body, body[0]!], 120)); c.clip(); for (let i = 0; i < 9; i++) line(c, [[-46 + i * 8, 48], [-36 + i * 7, 12], [-10 + i * 4, -14 + i * 2]], 1.8, "#78a8dc80"); c.restore(); for (let i = 0; i < 26; i++) { const [x, y] = curve([[-34, -4], [-8, -22], [16, -18], [26, -6]], 25)[i]!; disc(c, x, y, 1.4 + r() * 2, "#d8ecfc"); } },
} satisfies Record<string, Painter>;

function ringOf(c: Ctx, r: () => number, front: boolean) {
  if (front) { c.beginPath(); c.rect(-50, 0, 100, 50); c.clip(); }
  for (let i = 0; i < 300; i++) { const d = 31 + r() * 17, a = r() * TAU; if (d > 40 && d < 41.6) continue; c.beginPath(); c.arc(0, 0, d, a, a + 0.6 + r() * 1.6); c.strokeStyle = ["#ffe8b8", "#e8b078", "#c8a4e8", "#fff8e4", "#a87cc0"][Math.floor((d - 31) / 3.5) % 5]!; c.globalAlpha = 0.45 + r() * 0.4; c.lineWidth = 0.5 + r() * 0.8; c.stroke(); }
}
/** 어깨(-44, 34)에서 부챗살로 펼친 깃 세 겹 */
function feathered(c: Ctx, r: () => number, layers: readonly (readonly [string, string, string])[]) {
  layers.forEach(([root, mid, tip], layer) => {
    const n = 13 - layer * 2, reach = 94 - layer * 25;
    for (let i = n; i >= 0; i--) {
      const k = i / n, a = -1.42 + k * 1.62, long = reach * (0.62 + 0.38 * sin((1 - k) * PI * 0.55 + 0.35)), x = -44 + k * 5, y = 34 - (1 - k) * 8;
      c.save(); c.translate(x, y); c.rotate(a); const w = 5.6 - layer * 0.5;
      c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(long * 0.3, -w * 1.1, long * 0.75, -w * 1.5, long, w * 0.9); c.bezierCurveTo(long * 0.8, w * 1.5, long * 0.35, w * 1.2, 0, 0); c.fillStyle = slope(c, [0, 0], [long, 0], [[0, root], [0.55, mid], [1, tip]]); c.fill(); c.strokeStyle = `${root}b0`; c.lineWidth = 0.6; c.stroke();
      line(c, [[2, 0], [long * 0.5, -0.8], [long * 0.95, 0.6]], 0.9, tip, taper); c.globalAlpha = 0.4; for (let q = 0.3; q < 0.95; q += 0.07) seg(c, [long * q, 0], [long * (q + 0.05), (r() > 0.5 ? -1 : 1) * w], 0.5, root); c.restore();
    }
  });
  c.globalAlpha = 1; for (let i = 0; i < 40; i++) { const k = r(); disc(c, -44 + k * 26 + r() * 5, 32 - k * 32 + r() * 7, 1.4 + r() * 2.4, layers[2]![1 + (i % 2)]!); }
}
/** 갈기를 세우고 으르렁거리는 먹그림 호랑이 */
function tiger(c: Ctx, r: () => number) {
  c.translate(0, -2);
  // 번진 물감과 거친 털 테두리
  for (let i = 0; i < 22; i++) { const [x, y] = polar(r() * TAU, 12 + r() * 20), d = 14 + r() * 9; c.globalAlpha = 0.34; disc(c, x, y, d, fade(c, x, y, d, [[0, i % 3 ? "#e8c898" : "#d88c48"], [0.6, i % 3 ? "#dcb884a0" : "#c87c3ca0"], [1, "#b8703800"]])); }
  c.globalAlpha = 1; const fur = (a: number, d: number, l: number, w: number, color: string) => line(c, [polar(a, d), polar(a + 0.06, d + l * 0.6), polar(a + (cos(a) > 0 ? 0.16 : -0.16), d + l)], w, color, taper);
  for (let i = 0; i < 150; i++) { const a = r() * TAU, low = max(0, sin(a)); fur(a, 25 + r() * 7, 9 + low * 9 + r() * 7, 3.8, ["#fff6e4", INK, "#e8d4b4", "#3c3040", "#d89858", INK, "#f8e8cc"][i % 7]!); }
  both(c, () => { blob(c, [[17, -26], [22, -43], [32, -44], [37, -32], [32, -20]], "#e8d0a8"); blob(c, [[23, -27], [26, -37], [31, -37], [32, -28]], "#4c2430"); line(c, [[16, -27], [23, -45], [35, -44], [38, -29]], 3.2, INK); for (let i = 0; i < 6; i++) line(c, [[23 + i * 1.4, -25], [25 + i * 1.6, -31], [26 + i * 2, -36]], 1.3, "#fff0d0", taper); });
  blob(c, [[0, -33], [20, -30], [32, -14], [34, 4], [27, 21], [14, 33], [0, 36], [-14, 33], [-27, 21], [-34, 4], [-32, -14], [-20, -30]], slope(c, [0, -34], [0, 36], [[0, "#dc9c58"], [0.3, "#efc890"], [0.62, "#fbeed4"], [1, "#fffaf0"]]));
  // 털결
  for (let i = 0; i < 260; i++) { const a = r() * TAU, d = pow(r(), 0.6) * 31; c.globalAlpha = 0.6; const p = polar(a, d); line(c, [p, polar(a, d + 3.4), polar(a + 0.05, d + 6.6)], 1.1, ["#5c4a50", "#fff8e8", "#d8a468", "#8c7468", "#fffdf4"][i % 5]!, taper); } c.globalAlpha = 1;
  both(c, () => { blob(c, [[6, -16], [16, -21], [28, -14], [27, -3], [14, -1], [6, -5]], "#fffdf6"); blob(c, [[0, 8], [10, 5], [22, 10], [25, 20], [14, 27], [0, 25]], "#fffaf0"); });
  // 벌린 입과 송곳니
  blob(c, [[0, 16], [13, 17], [17, 24], [12, 35], [0, 38], [-12, 35], [-17, 24], [-13, 17]], "#4c0c1c"); blob(c, [[0, 27], [8, 27], [9, 33], [0, 36], [-9, 33], [-8, 27]], "#e0586c"); line(c, [[0, 28], [0, 32], [0, 35]], 1, "#a02c44");
  both(c, () => { trace(c, curve([[6, 17], [12.6, 17.6], [9.4, 29]], 12)); c.fillStyle = "#fffef4"; c.fill(); trace(c, curve([[6, 36.4], [11, 35], [9, 27.6]], 12)); c.fill(); for (const x of [1.6, 4.4]) { trace(c, [[x - 1.3, 17], [x + 1.3, 17], [x, 20.6]]); c.fill(); } line(c, [[0, 13], [4, 17], [13, 17], [19, 23], [17, 31]], 2.6, INK); line(c, [[17, 29], [10, 38], [0, 40]], 2.2, INK, taper); });
  blob(c, [[0, 14], [-7, 7], [-5, 3.6], [5, 3.6], [7, 7]], "#d85868"); line(c, [[-7.6, 6], [-3, 11], [0, 14.4]], 1.7, INK); line(c, [[7.6, 6], [3, 11], [0, 14.4]], 1.7, INK); both(c, () => { disc(c, 3, 9, 1.2, INK); line(c, [[5, 4], [7, -5], [5, -15]], 2, INK, taper); });
  // 노려보는 눈
  both(c, () => { blob(c, [[8, -4.4], [14, -12], [22, -13], [27, -10], [22, -4], [14, -2]], INK); blob(c, [[10, -5], [15, -10.4], [22, -11], [24, -9], [20, -4.6], [14, -3.6]], fade(c, 17, -7, 9, [[0, "#fffbb0"], [0.55, "#ffc828"], [1, "#e07010"]])); disc(c, 17, -7.4, 2.4, INK); disc(c, 16, -8.6, 0.9, "#ffffff"); line(c, [[5, -7], [12, -15], [23, -18], [34, -23]], 5.4, INK, taper); });
  // 한 획씩 그은 줄무늬
  const stripe = (p: readonly P[], w: number) => { brush(c, r, p, (k) => w * pow(1 - k, 0.6), [INK, "#241824", "#0c0810"], { hairs: 13, dry: 0.45, alpha: 0.96, fine: 1.5 }); };
  stripe([[0, -36], [0, -28], [0, -19]], 5); both(c, () => { stripe([[-0.6, -26], [6, -28], [11, -34]], 3.6); stripe([[0, -20], [6, -21], [11, -25]], 3); stripe([[38, -12], [30, -10], [25, -14]], 5); stripe([[40, 0], [31, 0], [25, -1]], 5.4); stripe([[39, 12], [30, 10], [24, 5]], 5.4); stripe([[34, 24], [27, 19], [23, 13]], 4.8); stripe([[27, 35], [22, 30], [20, 26]], 4); stripe([[17, -33], [18, -26], [15, -20]], 4); for (const [y, q] of [[11, 4], [14, 8], [17, 13]] as const) { line(c, [[12, y], [28, y - 5 + q * 0.3], [48, y - 9 + q]], 1.2, "#fffaf0", taper); disc(c, 11 + (q % 3), y, 0.8, INK); } });
  // 튄 먹
  for (let i = 0; i < 34; i++) { const [x, y] = polar(r() * TAU, 36 + r() * 12); disc(c, x, y, 0.4 + pow(r(), 3) * 2, INK); }
}

export type ArtName = keyof typeof PAINTERS;
export const ART_NAMES = Object.keys(PAINTERS) as ArtName[];

/** 외곽선의 굵기(그림 좌표). 캐릭터의 점 하나쯤이 되게, 길게 늘여 쓰는 띠는 짧은 쪽을 굵게 한다. 빛으로 쓰는 그림에는 없다. */
const OUTLINE: Partial<Record<ArtName, readonly [x: number, y: number]>> = {
  "azure-body": [1, 7], "golden-body": [1, 7], "fox-tail": [2.6, 5.6], "phoenix-tail": [2.6, 9], scroll: [2.4, 5.6], "scroll-red": [2.4, 5.6], whale: [2, 3.8], "koi-red": [3.2, 5], "koi-gold": [3.2, 5], "koi-ink": [3.2, 5],
  "azure-head": [3.6, 3.6], "golden-head": [3.6, 3.6], "spirit-sword": [3, 3], "sword-silver": [3, 3], "sword-jade": [3, 3], "clock-hand": [0.2, 0.2], gear: [3, 3], planet: [2.4, 2.4], "phoenix-body": [2.6, 2.6], "phoenix-wing": [2.4, 2.4], "astro-globe": [4, 4], cloud: [3, 3], "dark-cloud": [3, 3], "lotus-core": [0, 0],
};
const BARE = new Set<ArtName>(["milky", "milky-core", "galaxy", "galaxy-stars", "accretion", "black-disc", "sigil-rose", "sigil-moon", "sigil-sun", "sigil-inner", "corona", "ink-smoke", "tiger-eyes", "ink-stroke", "fox-eyes", "light-halo", "water", "wind", "silk", "aurora", "beam", "lotus-core"]);
const EDGE = "#1d1430";

/** 그림 하나를 size 크기로 그린다. 도트 캐릭터처럼 어두운 외곽선을 두른다. */
/** 점으로 줄여 찍으면 눈금과 결이 뭉개진다. 흐린 그림과의 차이를 더해 속 무늬를 미리 또렷하게 한다. */
function sharpen(canvas: HTMLCanvasElement): HTMLCanvasElement {
  const size = canvas.width, small = document.createElement("canvas"), soft = document.createElement("canvas");
  small.width = small.height = Math.round(size / 5); soft.width = soft.height = size;
  const a = small.getContext("2d")!, b = soft.getContext("2d")!, c = canvas.getContext("2d")!;
  a.imageSmoothingQuality = b.imageSmoothingQuality = "high";
  a.drawImage(canvas, 0, 0, small.width, small.height);
  b.drawImage(small, 0, 0, size, size);
  const image = c.getImageData(0, 0, size, size), d = image.data, blur = b.getImageData(0, 0, size, size).data;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3]! > 120) for (let k = 0; k < 3; k++) d[i + k] = d[i + k]! + (d[i + k]! - blur[i + k]!) * 0.6;
  c.putImageData(image, 0, 0);
  return canvas;
}

export function paintArt(name: ArtName, size: number): HTMLCanvasElement {
  const sheet = () => { const canvas = document.createElement("canvas"); canvas.width = canvas.height = size; return [canvas, canvas.getContext("2d", { willReadFrequently: true })!] as const; };
  const [art, c] = sheet();
  c.translate(size / 2, size / 2); c.scale(size / 100, size / 100);
  (PAINTERS[name] as Painter)(c, seeded(name));
  if (BARE.has(name)) return sharpen(art);
  const [shape, sc] = sheet(), data = c.getImageData(0, 0, size, size), rgb = [1, 3, 5].map((i) => parseInt(EDGE.slice(i, i + 2), 16));
  // 은은한 빛무리는 빼고 또렷한 곳만 두른다.
  for (let i = 0; i < data.data.length; i += 4) { const solid = data.data[i + 3]! > 150; rgb.forEach((v, k) => { data.data[i + k] = v; }); data.data[i + 3] = solid ? 255 : 0; }
  sc.putImageData(data, 0, 0);
  const [out, oc] = sheet(), [dx, dy] = OUTLINE[name] ?? [1.8, 1.8];
  for (let i = 0; i < 12; i++) oc.drawImage(shape, (cos((i / 12) * TAU) * dx * size) / 100, (sin((i / 12) * TAU) * dy * size) / 100);
  oc.drawImage(sharpen(art), 0, 0);
  return out;
}
