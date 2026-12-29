/** 도형 하나를 다섯 단계 색으로 칠하는 규칙. 빛은 언제나 왼쪽 위에서 온다. */
export type Point = readonly [x: number, y: number];
export type Rgb = readonly [number, number, number];
/** 하이라이트, 밝은 면, 기본, 그늘, 깊은 그늘 */
export type Ramp = readonly [Rgb, Rgb, Rgb, Rgb, Rgb];

export function parseHex(hex: string): Rgb {
  const n = parseInt(hex.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
}

function toHsl([r, g, b]: Rgb): [number, number, number] {
  const [x, y, z] = [r / 255, g / 255, b / 255], max = Math.max(x, y, z), min = Math.min(x, y, z), l = (max + min) / 2, d = max - min;
  if (!d) return [0, 0, l];
  const h = max === x ? ((y - z) / d + 6) % 6 : max === y ? (z - x) / d + 2 : (x - y) / d + 4;
  return [h * 60, d / (1 - Math.abs(2 * l - 1)), l];
}

function fromHsl(h: number, s: number, l: number): Rgb {
  const a = s * Math.min(l, 1 - l), f = (n: number) => { const k = (n + ((h % 360) + 360) / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); };
  return [f(0), f(8), f(4)];
}

/** 색상환에서 to 쪽으로 가까운 길을 따라 amount도만큼 돌린다. */
const turn = (h: number, to: number, amount: number) => { const d = ((to - h + 540) % 360) - 180; return h + Math.sign(d) * Math.min(Math.abs(d), amount); };

/** 옷과 소품의 색을 차분하게 누른다. */
export function muted(hex: string): string {
  const [h, s, l] = toHsl(parseHex(hex));
  return toHex(fromHsl(h, s * 0.8, l * 0.92));
}
export const toHex = (c: Rgb) => `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}`;

/** 원래 색을 회원이 고른 색으로 바꾸는 함수. 같은 계열의 밝고 어두운 색은 밝기 차이를 지키며 함께 바꾼다. */
export function dyer(own: { main: string; sub: string }, chosen: { main?: string; sub?: string }): (color: string) => string {
  const pairs = (["main", "sub"] as const).map((k) => ({ from: own[k], hsl: toHsl(parseHex(own[k])), to: chosen[k] }));
  /** 0이면 같은 계열, 1 이상이면 다른 색 */
  const distance = ([h, s, l]: readonly number[], [h2, s2, l2]: readonly number[]) => {
    const grey = s! < 0.12, grey2 = s2! < 0.12;
    if (grey !== grey2) return 1;
    return grey ? Math.abs(l! - l2!) / 0.24 : Math.abs(((h! - h2! + 540) % 360) - 180) / 16 + Math.abs(l! - l2!) / 0.8;
  };
  return (color) => {
    const hsl = toHsl(parseHex(color));
    const near = pairs.find((p) => p.from === color) ?? pairs.filter((p) => distance(hsl, p.hsl) < 1).sort((a, b) => distance(hsl, a.hsl) - distance(hsl, b.hsl))[0];
    if (!near?.to || near.to === near.from) return color;
    const [h, s, l] = toHsl(parseHex(near.to));
    return toHex(fromHsl((h + hsl[0] - near.hsl[0] + 360) % 360, near.hsl[1] > 0.05 ? Math.min(s + 0.08, (s * hsl[1]) / near.hsl[1]) : s, Math.min(0.96, Math.max(0.04, l + hsl[2] - near.hsl[2]))));
  };
}

const ramps = new Map<string, Ramp>();
/** 살색의 그늘은 따뜻한 살구빛이다. 광장의 노을빛이 더해지므로 너무 붉거나 짙게 하지 않는다. */
export function skinRamp(hex: string): Ramp {
  const [h, s, l] = toHsl(parseHex(hex));
  return [fromHsl(h + 4, s, l + (1 - l) * 0.45), fromHsl(h + 2, s, l + (1 - l) * 0.18), fromHsl(h, s, l), fromHsl(h - 4, s * 0.76, l * 0.86), fromHsl(h - 8, s * 0.52, l * 0.68)];
}

/** 색 하나로 명암 다섯 단계를 만든다. 그늘은 보라, 밝은 면은 등불색 쪽으로 기울인다. 아주 검거나 흰 색도 형태가 보이게 밝기를 조금 당긴다. */
export function ramp(hex: string): Ramp {
  let made = ramps.get(hex);
  if (!made) {
    const [h, s0, l0] = toHsl(parseHex(hex)), l = Math.min(0.88, Math.max(0.15, l0)), grey = s0 < 0.08, s = Math.min(s0, 0.92), cool = grey ? 250 : turn(h, 260, 16), cooler = grey ? 255 : turn(h, 265, 30), warm = h < 70 || h > 330, dim = grey ? 0.1 : warm ? s * 0.8 : s;
    made = [
      fromHsl(turn(h, 48, 14), s * 0.9, l + (1 - l) * 0.44),
      fromHsl(turn(h, 48, 7), s, l + (1 - l) * 0.2),
      fromHsl(h, s, l),
      fromHsl(cool, dim, l * 0.7),
      fromHsl(cooler, dim * (warm ? 0.75 : 0.95), l * 0.44),
    ];
    ramps.set(hex, made);
  }
  return made;
}

/** silk은 가르마에서 흘러내리는 긴 머릿결이다. */
export type Grain = "smooth" | "cloth" | "hair" | "silk";
export interface Shade {
  grain?: Grain;
  /** 전체를 밝거나 어둡게. -1에서 1 사이 */
  lift?: number;
  /** 머리카락의 윤기 띠가 지나는 높이 */
  ring?: number;
  /** silk의 가르마 자리(점 단위) */
  part?: number;
  /** 이 높이 사이에서 다른 색으로 점점이 번진다. */
  fade?: { to: Ramp; from: number; until: number };
}
export type Pixel = readonly [x: number, y: number, r: number, g: number, b: number];

/** 닫힌 곡선으로 다듬는다. 점을 모두 지난다. */
export function smooth(points: readonly Point[]): Point[] {
  const n = points.length, out: Point[] = [];
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [points[(i + n - 1) % n]!, points[i]!, points[(i + 1) % n]!, points[(i + 2) % n]!];
    for (let t = 0; t < 1; t += 0.2) out.push([0, 1].map((k) => 0.5 * (2 * b[k]! + (c[k]! - a[k]!) * t + (2 * a[k]! - 5 * b[k]! + 4 * c[k]! - d[k]!) * t * t + (3 * b[k]! - a[k]! - 3 * c[k]! + d[k]!) * t * t * t)) as unknown as Point);
  }
  return out;
}

export const mirror = (points: readonly Point[]): Point[] => points.map(([x, y]) => [48 - x, y] as const).reverse();
export const ellipse = (cx: number, cy: number, rx: number, ry: number): Point[] => Array.from({ length: 24 }, (_, i) => [cx + rx * Math.cos((i / 12) * Math.PI), cy + ry * Math.sin((i / 12) * Math.PI)] as const);

function inside(points: readonly Point[], x: number, y: number) {
  let hit = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [ax, ay] = points[i]!, [bx, by] = points[j]!;
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) hit = !hit;
  }
  return hit;
}

/** 같은 자리면 언제나 같은 값을 주는 -1에서 1 사이의 고르지 않은 무늬 */
const speck = (x: number, y: number) => { const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return (n - Math.floor(n)) * 2 - 1; };

/** 두 색을 섞는 체크무늬의 문턱값 */
const DITHER = [0.12, 0.62, 0.87, 0.37];

const DEPTH = 3;
/** 다각형 안쪽을 점으로 바꾸고, 가장자리까지의 거리로 볼록한 정도를 짐작해 칠한다. */
export function fill(points: readonly Point[], colors: Ramp, { grain = "smooth", lift = 0, ring, part = 16, fade }: Shade = {}): Pixel[] {
  const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]);
  const x0 = Math.floor(Math.min(...xs)), x1 = Math.ceil(Math.max(...xs)), y0 = Math.floor(Math.min(...ys)), y1 = Math.ceil(Math.max(...ys)), w = x1 - x0;
  const mask = Array.from({ length: w * (y1 - y0) }, (_, i) => inside(points, x0 + (i % w) + 0.5, y0 + Math.floor(i / w) + 0.5));
  const at = (x: number, y: number) => x >= x0 && x < x1 && y >= y0 && y < y1 && mask[(y - y0) * w + x - x0]!;
  // 가장자리면 1, 안쪽으로 갈수록 0
  const edge = (x: number, y: number, dx: number, dy: number) => { let d = 1; while (d < DEPTH && at(x + dx * d, y + dy * d)) d++; return (DEPTH - d) / (DEPTH - 1); };
  const out: Pixel[] = [];
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    if (!at(x, y)) continue;
    let v = lift + 0.42 * edge(x, y, -1, 0) + 0.62 * edge(x, y, 0, -1) - 0.52 * edge(x, y, 1, 0) - 0.66 * edge(x, y, 0, 1);
    if (grain === "cloth") {
      // 가운데서 바깥으로 퍼지며 내려오는 주름. 밝은 줄 옆에 그늘 줄이 온다.
      const fold = (((Math.round(x - 16 - ((x - 16) * (y - 20)) * 0.018) % 4) + 4) % 4);
      v += fold === 0 ? 0.3 : fold === 2 ? -0.26 : 0;
    }
    if (grain === "hair") {
      // 벽돌처럼 두 줄마다 한 칸 어긋난 짧은 가닥. 굵은 점에서도 머릿결로 읽힌다.
      const strand = (x + (y >> 1)) & 1 ? 1 : -1;
      v += 0.24 * strand + 0.22 * speck(x, y >> 1);
      if (ring !== undefined) { const off = y - ring - Math.abs(x - 15) * 0.3; if (off >= 0 && off < 3) v += strand > 0 ? 0.55 : 0.2; }
    }
    if (grain === "silk") {
      // 정수리에서는 가르마로 모이고, 내려올수록 나란해진다. 가닥마다 밝기가 달라 결이 길게 이어진다.
      const flow = (x + 0.5 - part) * (8 / Math.min(8, Math.max(2.6, y - 2))), lane = Math.floor(flow), tone = speck(lane, 7);
      v += (lane & 1 ? 0.2 : -0.16) + tone * 0.2 + speck(lane, y >> 2) * 0.08;
      if (ring !== undefined) { const off = y - ring - Math.abs(x + 0.5 - part) * 0.22 - (tone > 0.3 ? 1 : 0); if (off >= 0 && off < 2.2) v += 0.62; else if (off >= 2.2 && off < 3.6) v -= 0.18; }
    }
    const mixed = fade && (y - fade.from) / (fade.until - fade.from) > DITHER[(x & 1) + (y & 1) * 2]! ? fade.to : colors;
    const [r, g, b] = mixed[v > 0.66 ? 0 : v > 0.24 ? 1 : v > -0.27 ? 2 : v > -0.64 ? 3 : 4]!;
    out.push([x, y, r, g, b]);
  }
  return out;
}
