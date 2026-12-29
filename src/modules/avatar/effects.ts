import { isPlated } from "./plates";
import type { Facing } from "./sprite";
import type { Glyph } from "./glyphs";
import { handPoint } from "./hold";

/** dot은 한 점, glow는 둘레가 번지는 빛이다. */
export type Shape = Glyph | "dot" | "glow";
/**
 * 움직이는 효과. 그림 파일이나 저장된 상태 없이 시각만으로 모든 입자의 자리를 계산한다.
 * 그래서 의상실의 2D 화면과 광장의 3D 화면이 같은 식을 쓰고, 언제 시작해도 끊기지 않는다.
 * 좌표는 캐릭터의 점 단위다. x는 오른쪽, y는 발바닥에서 위, z는 보는 사람 쪽이다.
 */
export interface Stage {
  /** 초 */
  t: number;
  facing: Facing;
  /** age는 태어난 뒤 지난 초. 걸으면 오래된 입자일수록 뒤에 남는다. */
  emit(shape: Shape, color: string, x: number, y: number, z: number, alpha?: number, size?: number, age?: number): void;
}
export type Effect = (s: Stage) => void;

const TAU = Math.PI * 2, { sin, cos, floor, abs, min, max, hypot } = Math;
/** 같은 번호면 언제나 같은 0에서 1 사이의 값 */
const chance = (a: number, b: number, c = 0) => { const n = sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return n - floor(n); };
/** 나타났다 사라지는 밝기 */
const swell = (p: number) => min(1, p * 5, (1 - p) * 2.4);
const pickAt = <T,>(list: readonly T[], p: number) => list[min(list.length - 1, max(0, floor(p * list.length)))]!;

type Spawn = (p: number, age: number, r: (k: number) => number, i: number) => void;
/** 입자 n개를 고르게 어긋나게 되풀이한다. p는 0에서 1까지의 일생이다. */
const stream = (s: Stage, n: number, life: number, spawn: Spawn) => {
  for (let i = 0; i < n; i++) { const k = s.t / life + i / n + chance(i, 1) * 0.6, turn = floor(k), p = k - turn; spawn(p, p * life, (key) => chance(i, turn, key), i); }
};

type Fire = readonly [core: string, bright: string, body: string, edge: string];
const EMBER: Fire = ["#fff0b0", "#ffc04e", "#f0722c", "#a8323a"], AZURE: Fire = ["#eefcff", "#8fe0f6", "#3f94e0", "#3a4ab0"], VIOLET: Fire = ["#fbe6ff", "#cf8cf0", "#8a4ac8", "#432c80"], JADE: Fire = ["#f2ffd8", "#a4f0b0", "#3fb890", "#23707c"];
/** 밑에서 위로 타오르는 불꽃 하나 */
const flame = (s: Stage, n: number, c: Fire, at: (r: (k: number) => number) => readonly [x: number, y: number, z: number], tall: number, life = 0.8, sway = 1.6, fat = 4) => stream(s, n, life, (p, age, r) => {
  const [x, y, z] = at(r), size = max(1, (p < 0.3 ? 4 : p < 0.6 ? 3 : p < 0.85 ? 2 : 1) - 4 + fat);
  s.emit("dot", pickAt(c, p * 1.05), x * (1 - p * 0.3) + sin(p * 7 + r(9) * 6) * sway * p, y + p * tall * (0.55 + r(8) * 0.7), z, 0.9 * (1 - p * 0.45), size, age);
});
const around = (r: (k: number) => number, rx: number, rz: number): readonly [number, number, number] => { const a = r(1) * TAU, d = 0.72 + r(2) * 0.28; return [cos(a) * rx * d, 0, sin(a) * rz * d]; };
const motes = (s: Stage, n: number, colors: readonly string[], w: number, tall: number, life: number, shape: Shape = "dot") => stream(s, n, life, (p, age, r, i) => s.emit(shape, colors[i % colors.length]!, (r(1) - 0.5) * w + sin(age * 2 + i) * 1.5, 1 + r(2) * tall * 0.5 + p * tall * 0.6, (r(3) - 0.5) * w * 0.6, swell(p), shape === "dot" ? 1 + (i % 3 === 0 ? 1 : 0) : 1, age));
const line = (s: Stage, color: string, a: readonly number[], b: readonly number[], alpha: number, step = 1, size = 1) => { const n = max(1, Math.round(hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!) / step)); for (let i = 0; i < n; i++) { const k = i / n; s.emit("dot", color, a[0]! + (b[0]! - a[0]!) * k, a[1]! + (b[1]! - a[1]!) * k, a[2]! + (b[2]! - a[2]!) * k, alpha, size); } };
const ring = (s: Stage, color: string, r: number, y: number, alpha: number, { dash = 0, spin = 0, n = Math.round(r * 5), size = 1 } = {}) => { for (let i = 0; i < n; i++) { if (dash && i % dash === 0) continue; const a = (i / n) * TAU + spin; s.emit("dot", color, cos(a) * r, y, sin(a) * r, alpha, size); } };
/** 몸을 감아 오르는 회오리 */
const whirl = (s: Stage, n: number, shapes: readonly Shape[], colors: readonly string[], life = 3.4, turns = 2.2) => stream(s, n, life, (p, age, r, i) => {
  const a = p * turns * TAU + r(1) * TAU, d = 13 + 11 * p + sin(age * 3 + i) * 2;
  s.emit(shapes[floor(age * 6 + i) % shapes.length]!, colors[i % colors.length]!, cos(a) * d, 1 + p * 44 + r(2) * 6, sin(a) * d, swell(p), 1, age * 0.6);
});
const bolt = (s: Stage, seed: number, from: readonly number[], to: readonly number[], color: string, core: string, bend = 5) => {
  const joints = 6; let prev = from;
  for (let i = 1; i <= joints; i++) { const k = i / joints, off = i === joints ? 0 : bend, next = [0, 1, 2].map((d) => from[d]! + (to[d]! - from[d]!) * k + (chance(seed, i, d) - 0.5) * 2 * (d === 2 ? off * 0.5 : off)); line(s, color, prev, next, 0.8, 1, 2); line(s, core, prev, next, 1, 1, 1); prev = next; }
};
const inferno = (c: Fire): Effect => (s) => {
  const breath = 0.8 + 0.2 * sin(s.t * 9) * sin(s.t * 5.3);
  s.emit("glow", c[2], 0, 14, -8, 0.5 * breath, 58); s.emit("glow", c[1], 0, 3, 0, 0.4 * breath, 38);
  flame(s, 86, c, (r) => around(r, 17, 10), 30, 0.95, 2.6);
  flame(s, 30, c, (r) => [(r(1) - 0.5) * 24, 6 + r(2) * 8, -9], 36, 1.1, 3);
  stream(s, 20, 1.6, (p, age, r) => s.emit("dot", p < 0.6 ? c[1] : c[2], (r(1) - 0.5) * 34 + sin(age * 5 + r(2) * 6) * 3, 8 + p * 48, (r(3) - 0.5) * 16, 1 - p, 1, age));
};

/** 마법진에서 솟는 빛과 부스러기. 마법진은 그림판(plates.ts)이 그린다. */
const rising = (s: Stage, color: string, light: string) => { s.emit("glow", color, 0, 8, 0, 0.35 + 0.08 * sin(s.t * 2.4), 50); stream(s, 40, 1.5, (p, age, r) => { const a = r(1) * TAU, d = 14 + r(2) * 16; s.emit("dot", r(3) > 0.5 ? light : color, cos(a) * d, p * 34, sin(a) * d, swell(p), r(3) > 0.75 ? 2 : 1, age * 0.3); }); };
/** 용이 지나간 자리에 남는 빛가루 */
const coils = (s: Stage, color: string, light: string) => { s.emit("glow", color, 0, 26, -8, 0.24, 60); stream(s, 40, 1.4, (p, age, r) => { const a = (s.t - age) * 1.15 - r(1) * 6; s.emit(r(3) > 0.8 ? "twinkle" : "dot", r(2) > 0.5 ? light : color, cos(a) * 26, 27 + 15 * sin(a * 0.5 + s.t * 0.25) - p * 8 + r(2) * 5, sin(a) * 17, 1 - p, 1, age); }); };
/** 머리카락 사이에서 반짝이는 빛 */
const locks = (s: Stage, colors: readonly string[], shape: Shape = "twinkle") => stream(s, 9, 1.8, (p, age, r, i) => s.emit(shape, colors[i % colors.length]!, (s.facing === "side" ? -4 : 0) + (i % 2 ? 1 : -1) * (6 + r(2) * 8), 34 - r(3) * 24 - p * 4, s.facing === "back" ? 4 : 3, sin(p * Math.PI), 1, age));
/** 효과 칸에 끼는 효과 */
export const EFFECTS: Readonly<Record<string, Effect>> = {
  // ---- 신화 등급 ----
  "effect.moon-court": (s) => { rising(s, "#8c9cf4", "#ffffff"); motes(s, 14, ["#fff4c0", "#ffffff"], 54, 48, 2.6, "twinkle"); },
  "effect.firebirds": (s) => { s.emit("glow", "#48b8f0", 0, 20, -9, 0.34, 60); for (const i of [0, 1]) stream(s, 24, 0.9, (p, age, r) => { const a = (s.t - age) * 1.4 + i * Math.PI - 0.2; s.emit("dot", pickAt(AZURE, p), cos(a) * 27 + (r(1) - 0.5) * 5, 27 - sin(a) * 19 - p * 7 + (r(2) - 0.5) * 6, sin(a) * 16, 1 - p, r(3) > 0.5 ? 2 : 1, age); }); flame(s, 22, AZURE, (r) => around(r, 24, 15), 10, 0.8, 1.4, 2); },
  "effect.deep-shoal": (s) => { s.emit("glow", "#3898d8", 0, 22, -9, 0.4, 70); stream(s, 20, 2.4, (p, age, r) => { const a = r(1) * TAU; s.emit("bubble", "#d0f8ff", cos(a) * 26 + sin(age * 3) * 2, 2 + p * 48, sin(a) * 15, swell(p) * 0.9, 0.4 + r(3) * 0.6, age); }); for (const y of [0, 0.5]) { const p = (s.t * 0.5 + y) % 1; ring(s, "#a8f0ff", 8 + p * 22, 0.5, (1 - p) * 0.8); } },
  "effect.thousand-spring": (s) => { rising(s, "#ff8cb4", "#ffffff"); whirl(s, 34, ["petal", "petal2"], ["#ffd4e0", "#ffffff", "#f898b4"], 3.8, 1.6); },
  "effect.raven-court": (s) => { s.emit("glow", "#c01c48", 0, 16, -9, 0.42 + 0.08 * sin(s.t * 1.7), 68); stream(s, 26, 2, (p, age, r, i) => { const a = r(1) * TAU; s.emit(i % 3 ? "dot" : "petal", i % 3 ? (r(2) > 0.5 ? "#5c3c78" : "#d02850") : "#e02c50", cos(a) * (22 + r(3) * 8), 2 + p * 42, sin(a) * 15, swell(p), i % 3 ? 2 : 1, age); }); ring(s, "#e02c50", 26, 0.5, 0.8, { dash: 5, spin: s.t * 0.4 }); },
  "effect.star-system": (s) => { rising(s, "#6c74f0", "#c8f0ff"); motes(s, 22, ["#ffffff", "#ffe8a0", "#a8f0ff"], 58, 52, 2.4, "twinkle"); },
  "effect.inferno": inferno(EMBER),
  "effect.azure-fire": inferno(AZURE),
  "effect.violet-fire": inferno(VIOLET),
  "effect.jade-fire": inferno(JADE),
  "effect.confetti": (s) => {
    const colors = ["#f08098", "#f4cc60", "#7cc8a0", "#7cacec", "#c49cf0", "#fff4e0"];
    // 양옆에서 터져 올라 하늘거리며 떨어진다.
    stream(s, 90, 2.8, (p, age, r, i) => { const k = i % 2 ? 1 : -1, up = 1 - (1 - min(1, p * 3.2)) ** 2, x = k * (24 - up * (6 + r(1) * 30)) + sin(age * 4 + i) * 2, y = 4 + up * (26 + r(2) * 26) - max(0, p - 0.28) * 56; if (y > -1) s.emit("dot", colors[i % 6]!, x, y, (r(3) - 0.5) * 24, min(1, (1 - p) * 4), sin(age * 9 + i) > 0 ? 2 : 1, age * 0.4); });
    stream(s, 8, 1.4, (p, age, r) => s.emit("twinkle", "#fff4c0", (r(1) - 0.5) * 42, 10 + r(2) * 34, 4, sin(p * Math.PI), 1, age));
  },
  "effect.paw-prints": (s) => {
    // 발치를 한 바퀴 돌며 찍히는 고양이 발자국
    for (let i = 0; i < 12; i++) { const k = s.t * 3.2 - i, step = floor(k) , age = (i + k - floor(k)) / 12, a = step * 0.42, side = step % 2 ? 2.4 : -2.4, x = cos(a) * (19 + side), z = sin(a) * (15 + side), glow = 1 - age; for (const [dx, dz, size] of [[0, 0, 3], [-3, -2.4, 1], [-1, -3.8, 1], [1, -3.8, 1], [3, -2.4, 1]] as const) s.emit("dot", i < 2 ? "#fff0d0" : "#f4a4bc", x + dx, 0.8 - dz * 0.5, z + dz * 0.4, glow, size); if (i < 3) s.emit("glow", "#f4a4bc", x, 2, z, 0.3 * glow, 11); }
    motes(s, 8, ["#f8c4d4", "#fff0d0"], 34, 22, 2.2); stream(s, 4, 2.4, (p, age, r) => s.emit("heart", "#f490ac", (r(1) - 0.5) * 34, 8 + p * 26, 5, swell(p), 0.7, age));
  },
  "effect.sky-lanterns": (s) => {
    stream(s, 11, 6.5, (p, age, r, i) => {
      const x = (r(1) - 0.5) * 48 + sin(age * 0.9 + i) * 3, y = -2 + p * 62, z = (i % 2 ? 1 : -1) * (5 + r(2) * 9), a = swell(p), c = i % 3 ? "#f09048" : "#e86c58";
      s.emit("glow", "#ffb458", x, y, z, 0.42 * a, 17); for (const [dy, w] of [[4, 3], [3, 5], [2, 5], [1, 5], [0, 5], [-1, 3]] as const) for (let k = 0; k < w; k++) s.emit("dot", abs(k - (w - 1) / 2) < 1.1 && dy < 3 ? "#ffe89c" : c, x + k - (w - 1) / 2, y + dy, z, a, 1);
      s.emit("dot", "#8c4438", x, y - 2, z, a, 1);
    }); motes(s, 12, ["#ffd890"], 46, 44, 2.6);
  },
  "effect.aurora": (s) => { motes(s, 26, ["#ffffff", "#b8ffe0", "#d0c0ff"], 60, 48, 2.6, "twinkle"); },
  "effect.koi": (s) => { s.emit("glow", "#58b8d8", 0, 14, -9, 0.24, 52); stream(s, 14, 2.2, (p, age, r) => { const a = r(1) * TAU; s.emit("bubble", "#c8f4ff", cos(a) * 24, 4 + r(2) * 14 + p * 28, sin(a) * 14, swell(p) * 0.8, 0.5 + r(3) * 0.4, age); }); for (const [k, y] of [0.2, 0.7].entries()) { const p = (s.t * 0.6 + y) % 1; ring(s, "#a8e8ff", 8 + p * 20, 0.5, (1 - p) * 0.7, { dash: 0, spin: k }); } },
  "effect.ink-brush": (s) => { stream(s, 26, 1.6, (p, age, r, i) => { const a = r(1) * TAU; s.emit("dot", i % 6 ? "#221a2c" : "#c83438", cos(a) * (22 + p * 6), 10 + r(2) * 34 - p * 12, sin(a) * 15, 1 - p, r(3) > 0.5 ? 2 : 1, age); }); },
  "effect.sky-whale": (s) => { s.emit("glow", "#6090f0", 0, 46, -8, 0.26, 56); motes(s, 22, ["#ffffff", "#a8ccff", "#fff0b0"], 62, 52, 2.4, "twinkle"); },
  "effect.light-wings": (s) => { stream(s, 26, 1.8, (p, age, r) => s.emit(r(3) > 0.6 ? "twinkle" : "dot", "#fff6d0", (r(1) - 0.5) * 62, 48 - r(2) * 24 - p * 18, s.facing === "back" ? 9 : -7, swell(p), 1, age)); },
  "effect.clock-of-ages": (s) => { s.emit("glow", "#e8b050", 0, 29, -11, 0.3, 70); stream(s, 22, 2.2, (p, age, r) => { const a = r(1) * TAU + p; s.emit(r(2) > 0.7 ? "twinkle" : "dot", "#ffe8b0", cos(a) * (30 - p * 14), 29 + sin(a) * (30 - p * 14), -8, swell(p), 1, age); }); },
  "effect.blossom-tree": (s) => {
    // 가지가 자라고 꽃이 피었다가 흩날려 지는 일이 되풀이된다.
    const k = (s.t / 9) % 1, grow = min(1, k * 5), bloom = min(1, max(0, (k - 0.14) * 4.5)), fall = max(0, (k - 0.72) / 0.28), z = -8, keep = 1 - fall * fall;
    s.emit("glow", "#f4a0bc", 0, 40, z - 1, 0.36 * bloom * keep, 62);
    const limb = (x: number, y: number, u: number, v: number, from: number, to: number, w: number) => { const g = min(1, max(0, (grow - from) / (to - from))); if (g > 0) line(s, "#7c4c44", [x, y, z], [x + (u - x) * g, y + (v - y) * g, z], keep, 1, w); };
    limb(12, 0, 9, 22, 0, 0.35, 4); limb(9, 22, 1, 40, 0.35, 0.7, 3); limb(10, 18, 22, 36, 0.35, 0.8, 3); limb(4, 34, -16, 43, 0.6, 1, 2); limb(1, 40, 4, 52, 0.6, 1, 2); limb(17, 28, 27, 29, 0.7, 1, 2);
    for (let i = 0; i < 120; i++) { const [cx, cy, r] = ([[-15, 44, 9], [-4, 48, 10], [6, 50, 10], [18, 42, 10], [24, 33, 7], [8, 41, 9]] as const)[i % 6]!, a = chance(i, 2) * TAU, d = Math.sqrt(chance(i, 3)) * r, open = min(1, max(0, bloom * 1.6 - chance(i, 4) * 0.6)), drop = max(0, fall * 1.7 - chance(i, 5) * 0.7), y = cy + sin(a) * d * 0.8 - drop * drop * 52; if (open <= 0 || y < 0) continue; s.emit("dot", ["#fff0f4", "#fbc4d4", "#f498b4", "#e87c9c"][i % 4]!, cx + cos(a) * d + sin(s.t * 1.4 + i) * (0.6 + drop * 5), y, z + (i % 3) - 1, open * (1 - drop * 0.4), max(1, Math.round(open * (i % 3 ? 4 : 3) * (1 - drop * 0.5)))); }
    stream(s, 18, 3, (p, age, r, i) => s.emit(i % 2 ? "petal" : "petal2", i % 3 ? "#f8b8cc" : "#fff0f4", (r(1) - 0.5) * 48 + sin(age * 2 + i) * 4, 46 * (1 - p), (r(3) - 0.5) * 24, swell(p) * bloom, 1, age));
  },
  "effect.golden-aura": (s) => {
    s.emit("glow", "#f0b040", 0, 20, -9, 0.5 + 0.12 * sin(s.t * 3), 66);
    stream(s, 34, 1.1, (p, age, r) => { const [x, , z] = around(r, 18, 11), tall = 4 + r(4) * 9; for (let k = 0; k < tall; k += 2) s.emit("dot", k < 3 ? "#fffbe0" : "#ffcf62", x, p * 40 + k, z, swell(p) * (1 - k / tall) * 0.9, 1, age); });
    stream(s, 9, 1.3, (p, age, r) => s.emit("star", "#fff0a8", (r(1) - 0.5) * 38, 4 + r(2) * 36, (r(3) - 0.5) * 18, sin(p * Math.PI), 0.6 + 0.7 * sin(p * Math.PI), age));
    ring(s, "#ffe08a", 12 + ((s.t * 14) % 14), 0.5, 1 - ((s.t * 14) % 14) / 14);
  },
  "effect.thunder": (s) => {
    const tick = floor(s.t * 9);
    s.emit("glow", "#5a8cf0", 0, 20, -8, 0.4 + 0.08 * sin(s.t * 3), 58);
    for (let i = 0; i < 4; i++) { const seed = tick + i * 71; if (chance(seed, 3) < 0.4) continue; const a = chance(seed, 1) * TAU, b = a + 0.8 + chance(seed, 2) * 1.6; bolt(s, seed, [cos(a) * 19, chance(seed, 4) * 42, sin(a) * 12], [cos(b) * 19, chance(seed, 6) * 42, sin(b) * 12], "#5f9cf8", "#f4fbff"); }
    const strike = s.t % 2.6; if (strike < 0.24) { const seed = floor(s.t / 2.6), x = (chance(seed, 1) - 0.5) * 30; bolt(s, seed + floor(strike * 20), [x + 6, 60, -5], [x, 0, 4], "#8ab8ff", "#ffffff", 7); s.emit("glow", "#c8e0ff", x, 2, 4, 0.9, 34); }
    stream(s, 26, 0.6, (p, age, r) => { const a = r(1) * TAU; s.emit(r(2) > 0.75 ? "spark" : "dot", r(3) > 0.5 ? "#ffffff" : "#8fc4ff", cos(a) * (10 + p * 14), 2 + r(4) * 32 - p * 5, sin(a) * 11, 1 - p, 1, age); });
  },
  "effect.sun-sigil": (s) => { rising(s, "#f59a3c", "#ffe9a0"); flame(s, 20, EMBER, (r) => { const a = r(1) * TAU; return [cos(a) * 28, 2, sin(a) * 28]; }, 9, 0.7, 1.1, 1); },
  "effect.moon-sigil": (s) => { rising(s, "#5f8cf0", "#d4ecff"); motes(s, 10, ["#e4f0ff"], 50, 40, 2.2, "twinkle"); },
  "effect.rose-sigil": (s) => { rising(s, "#e8608c", "#ffd8e4"); whirl(s, 12, ["petal", "petal2"], ["#d8486c", "#f08aa4"], 4, 1); },
  "effect.cherry-storm": (s) => { s.emit("glow", "#f090b0", 0, 18, -9, 0.32, 56); whirl(s, 46, ["petal", "petal2"], ["#f7b4c8", "#fbd8e0", "#ee8cab"]); motes(s, 14, ["#ffe0ea"], 40, 34, 2); },
  "effect.maple-storm": (s) => { s.emit("glow", "#e8843c", 0, 16, -9, 0.3, 54); whirl(s, 34, ["leaf", "leaf2"], ["#d9562f", "#ee9a38", "#b83a34", "#f0c050"]); },
  "effect.blizzard": (s) => {
    s.emit("glow", "#8fc8f0", 0, 18, -9, 0.34, 58);
    stream(s, 70, 1.5, (p, age, r, i) => s.emit(i % 6 === 0 ? "flake" : "dot", i % 3 ? "#ffffff" : "#b4e0fa", 32 - p * 64 + sin(age * 4 + i) * 3, 46 - p * 40 + (r(2) - 0.5) * 24, (r(3) - 0.5) * 30, swell(p), i % 6 === 0 ? 1 : 1 + (i % 2), age * 0.4));
    ring(s, "#bfe8ff", 17 + sin(s.t * 2) * 1.5, 0.5, 0.7, { dash: 4, spin: s.t });
  },
  "effect.ice-crystals": (s) => {
    s.emit("glow", "#6fc0f0", 0, 20, -9, 0.4, 54);
    for (let i = 0; i < 6; i++) { const a = s.t * 0.9 + (i / 6) * TAU, x = cos(a) * 22, z = sin(a) * 15, y = 22 + sin(s.t * 2 + i * 1.7) * 4; s.emit("glow", "#58b0f0", x, y, z, 0.5, 15); s.emit("crystal", "#6cc4f4", x, y, z + 0.4, 1, 1.15); }
    stream(s, 26, 1.4, (p, age, r) => { const a = s.t * 0.9 + r(1) * TAU; s.emit(r(2) > 0.8 ? "twinkle" : "dot", "#e4f8ff", cos(a) * 22, 22 - p * 20, sin(a) * 15, 1 - p, 1, age); });
  },
  "effect.galaxy": (s) => { s.emit("glow", "#7a5ad8", 0, 20, -8, 0.35, 60); motes(s, 24, ["#ffffff", "#c8b4ff", "#ffe9b0"], 60, 44, 2.4, "twinkle"); },
  "effect.meteors": (s) => {
    s.emit("glow", "#4a5ac0", 0, 24, -10, 0.36, 60);
    stream(s, 7, 1.5, (p, age, r) => { const x = 34 - p * 46 + r(1) * 18 - 9, y = 58 - p * 58, z = (r(2) - 0.5) * 26; if (p < 0.9) { for (let k = 0; k < 13; k++) s.emit("dot", k < 3 ? "#ffffff" : k < 7 ? "#ffe08a" : "#f0884a", x + k * 1.3, y + k * 1.65, z, (1 - k / 13) * min(1, p * 8), k < 4 ? 2 : 1, age * 0.2); s.emit("star", "#fff4c0", x, y, z, 1); s.emit("glow", "#ffc862", x, y, z, 0.6, 16); } else { const q = (p - 0.9) * 10; for (let k = 0; k < 7; k++) s.emit("dot", "#ffe08a", x + cos(k * 0.9) * q * 9, 1 + abs(sin(k * 0.9)) * q * 8, z, 1 - q, 2); } });
    motes(s, 14, ["#fff4d0", "#a8b8ff"], 46, 44, 2.2, "twinkle");
  },
  "effect.fireworks": (s) => {
    const palettes = [["#ffd870", "#ff8a4a"], ["#8fe0ff", "#5a8cf0"], ["#ffb0d0", "#e85a8c"], ["#c0f0a0", "#4ab88a"]] as const;
    for (let i = 0; i < 4; i++) { const k = s.t / 1.9 + i / 4, turn = floor(k), p = k - turn, x = (chance(i, turn) - 0.5) * 50, y = 38 + chance(i, turn, 2) * 14, [a, b] = palettes[(turn + i) % 4]!; if (p < 0.28) { const q = p / 0.28; for (let n = 0; n < 6; n++) s.emit("dot", "#ffe9b0", x * q, y * q - n * 1.6, -8, 1 - n / 6, 1); } else { const q = (p - 0.28) / 0.72, d = 17 * (1 - (1 - q) ** 3); s.emit("glow", b, x, y, -9, 0.7 * (1 - q), 40); for (let n = 0; n < 30; n++) { const t = (n / 30) * TAU, m = n % 2 ? 1 : 0.62; for (let tail = 0; tail < 4; tail++) { const e = d * m * (1 - tail * 0.13 * (0.4 + q)); s.emit("dot", !tail && q < 0.3 ? "#fffbe8" : tail < 2 ? a : b, x + cos(t) * e, y + sin(t) * e - q * q * 9, -8, (1 - q * q) * (1 - tail * 0.24), tail || q > 0.6 ? 1 : 2); } } } }
  },
  "effect.hearts": (s) => { s.emit("glow", "#f07898", 0, 16, -9, 0.32 + 0.12 * abs(sin(s.t * 3.2)), 52); stream(s, 16, 2.4, (p, age, r, i) => { const a = r(1) * TAU; s.emit("heart", ["#f0587c", "#ff9ab4", "#e03c64"][i % 3]!, cos(a) * 20 + sin(age * 3 + i) * 2.4, 3 + p * 42, sin(a) * 13, swell(p), 0.6 + r(2) * 0.7, age); }); motes(s, 16, ["#ffd4de"], 40, 34, 1.8, "twinkle"); },
  "effect.melody": (s) => {
    s.emit("glow", "#6fa8e8", 0, 18, -9, 0.26, 52);
    for (let k = 0; k < 5; k++) for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU; s.emit("dot", "#cfe0ff", cos(a) * 23, 17 + k * 2.4 + sin(a * 2 + s.t * 2) * 3, sin(a) * 15, 0.34); }
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU - s.t * 0.9; s.emit(i % 2 ? "note" : "note2", ["#ffd870", "#ff9ab8", "#8fe0f0", "#c0a8ff"][i % 4]!, cos(a) * 23, 22 + sin(a * 2 + s.t * 2) * 3 + abs(sin(s.t * 4 + i)) * 3, sin(a) * 15, 1, 1.1); }
  },
  "effect.bubbles": (s) => { s.emit("glow", "#68c8d8", 0, 14, -9, 0.24, 48); stream(s, 20, 3, (p, age, r, i) => { const x = (r(1) - 0.5) * 46 + sin(age * 2 + i) * 3, y = 1 + p * 48, z = (r(2) - 0.5) * 26; if (p < 0.93) s.emit("bubble", ["#a8ecff", "#ffc8ec", "#d0ffd8"][i % 3]!, x, y, z, 0.9, 0.5 + r(3) * 0.9, age); else for (let k = 0; k < 6; k++) s.emit("dot", "#ffffff", x + cos(k) * (p - 0.9) * 60, y + sin(k) * (p - 0.9) * 60, z, 0.8, 1, age); }); },
  "effect.fireflies": (s) => { for (let i = 0; i < 26; i++) { const x = sin(s.t * (0.5 + chance(i, 1) * 0.6) + i * 2.1) * 26, y = 20 + sin(s.t * (0.4 + chance(i, 2) * 0.6) + i) * 18, z = cos(s.t * 0.7 + i * 1.3) * 15, on = max(0.08, sin(s.t * 2.4 + i * 1.9)); s.emit("glow", "#b8e05a", x, y, z, on * 0.55, 11); s.emit("dot", "#f8ffc0", x, y, z, on, 2); } },
  "effect.heaven": (s) => {
    stream(s, 34, 2, (p, age, r) => s.emit("dot", "#fff6d8", (r(1) - 0.5) * 34, p * 58, (r(2) - 0.5) * 20 - 2, swell(p) * 0.9, r(3) > 0.7 ? 2 : 1, age));
    stream(s, 9, 4, (p, age, r, i) => s.emit(floor(age * 2.4 + i) % 2 ? "feather" : "feather2", "#e0d4c0", (r(1) - 0.5) * 46 + sin(age * 2 + i) * 6, 56 - p * 55, (r(2) - 0.5) * 26, swell(p), 1, age * 0.5));
  },
  "effect.azure-dragon": (s) => coils(s, "#62dcf0", "#e4ffff"),
  "effect.golden-dragon": (s) => coils(s, "#ffc850", "#fff8d8"),
  "effect.spirit-swords": (s) => { s.emit("glow", "#6aa0f0", 0, 24, -10, 0.36, 60); stream(s, 26, 1, (p, age, r) => { const a = r(1) * TAU; s.emit("dot", "#d4ecff", cos(a) * 28, 14 + r(2) * 28 - p * 10, sin(a) * 17, 1 - p, 1, age); }); },
  "effect.siren": (s) => {
    // 1초에 한 번만 번갈아 켜 눈이 부시지 않게 한다.
    const red = 0.5 + 0.5 * sin(s.t * Math.PI), blue = 1 - red;
    s.emit("glow", "#f04a3c", -19, 22, -4, 0.75 * red, 48); s.emit("glow", "#3c78f8", 19, 22, -4, 0.75 * blue, 48);
    for (const [c, light, phase] of [["#f0503c", "#ffc0a8", 0], ["#3f7cf8", "#b8d4ff", Math.PI]] as const) for (let k = -5; k <= 5; k++) for (let d = 7; d < 28; d += 2) { const a = s.t * 2.4 + phase + k * 0.05; s.emit("dot", abs(k) < 2 ? light : c, cos(a) * d, 0.5, sin(a) * d, (1 - d / 29) * (1 - abs(k) / 7) * 0.75, 2); }
    ring(s, "#f8e8c0", 28, 0.5, 0.5, { dash: 3, spin: s.t * 0.4 });
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + s.t * 0.8; s.emit("star", i % 2 ? "#7ab0ff" : "#ff9a80", cos(a) * 24, 25 + sin(s.t * 2 + i) * 3, sin(a) * 15, 0.95, 1.2); }
  },
  "effect.gold-rain": (s) => { s.emit("glow", "#f0b040", 0, 12, -9, 0.36, 54); stream(s, 26, 1.5, (p, age, r, i) => { const x = (r(1) - 0.5) * 50, z = (r(2) - 0.5) * 26, y = p < 0.8 ? 56 * (1 - (p / 0.8) ** 2) : 6 * sin(((p - 0.8) / 0.2) * Math.PI); s.emit(floor(age * 9 + i) % 2 ? "coin" : "coin2", "#f0b83c", x, y + 2, z, min(1, p * 8, (1 - p) * 8), 1, age * 0.3); }); motes(s, 12, ["#fff0a8"], 44, 40, 1, "twinkle"); },
  "effect.butterflies": (s) => { s.emit("glow", "#a08af0", 0, 20, -9, 0.3, 54); for (let i = 0; i < 12; i++) { const a = s.t * (0.7 + (i % 3) * 0.16) + (i / 12) * TAU, d = 17 + (i % 4) * 3; const x = cos(a) * d, y = 9 + ((i * 11) % 34) + sin(s.t * 3 + i) * 3, z = sin(a) * d * 0.7; s.emit("glow", ["#5a94f0", "#c070e0", "#f08ab0"][i % 3]!, x, y, z, 0.42, 11); s.emit(floor(s.t * 8 + i) % 2 ? "butterfly" : "butterfly2", ["#5f9cf0", "#b478e0", "#f090b4"][i % 3]!, x, y, z + 0.4, 1); } stream(s, 28, 1.6, (p, age, r) => s.emit("dot", "#e8dcff", (r(1) - 0.5) * 44, 8 + r(2) * 34 - p * 9, (r(3) - 0.5) * 24, 1 - p, 1, age)); },
  "effect.water-ring": (s) => { s.emit("glow", "#3f98d8", 0, 16, -8, 0.3, 54); stream(s, 34, 0.9, (p, age, r) => { const a = r(1) * TAU, d = 21 + p * 7; s.emit("dot", "#dcf8ff", cos(a) * d, 18 + r(2) * 14 + p * 11 - p * p * 24, sin(a) * d * 0.7, 1 - p, r(3) > 0.7 ? 2 : 1, age); }); },
  "effect.constellation": (s) => {
    s.emit("glow", "#3f58b0", 0, 30, -11, 0.5, 70);
    const p = [[-25, 26], [-18, 41], [-7, 50], [5, 47], [15, 53], [24, 40], [27, 25], [18, 14], [-19, 12]] as const;
    const at = (i: number) => [p[i]![0], p[i]![1] + sin(s.t + i) * 1.2, -8] as const;
    for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 4], [3, 5], [5, 6], [6, 7], [0, 8]] as const) { line(s, "#8fa8f0", at(a), at(b), 0.55, 1.6); const k = (s.t * 0.5 + a * 0.2) % 1, [x, y] = at(a), [u, v] = at(b); s.emit("dot", "#ffffff", x + (u - x) * k, y + (v - y) * k, -7.8, 1, 2); }
    p.forEach((_, i) => { const [x, y, z] = at(i), on = 0.7 + 0.3 * sin(s.t * 3 + i * 2); s.emit("glow", "#8fb0ff", x, y, z, 0.6 * on, 15); s.emit("star", "#fff0c0", x, y, z + 0.4, on, i % 3 ? 1 : 1.5); });
    motes(s, 20, ["#ffffff", "#a8b8ff"], 54, 50, 2.6);
  },
  "effect.gale": (s) => { s.emit("glow", "#8fd8c0", 0, 16, -9, 0.22, 52); whirl(s, 12, ["leaf2"], ["#8fc070", "#5f9c60"], 2.4, 2.6); },
  "effect.phoenix": (s) => { s.emit("glow", "#f07a2c", 0, 28, -10, 0.4, 70); stream(s, 46, 1.3, (p, age, r) => s.emit("dot", pickAt(EMBER, p), (r(1) - 0.5) * 64, 44 - r(2) * 40 + p * 8, -7, 1 - p, r(3) > 0.6 ? 2 : 1, age)); },
  "effect.black-hole": (s) => { s.emit("glow", "#5a2ca0", 0, 34, -10, 0.6, 72); stream(s, 40, 1.8, (p, age, r) => { const a = r(1) * TAU + p * 5, d = 36 * (1 - p) + 10; s.emit("dot", pickAt(["#8c5ce0", "#f08ab0", "#ffd090", "#ffffff"], p), cos(a) * d, 34 + sin(a) * d * 0.72, -8, swell(p), r(2) > 0.7 ? 2 : 1, age); }); },
};

// ---- 아이템에 붙은 효과 ----
type Held = { tilt: number; left?: boolean };
const hand = (s: Stage, { tilt, left = false }: Held, x: number, y: number) => handPoint(s.facing, left, tilt, x, y);
/** 칼날을 따라 도는 빛과 흩어지는 점 */
const edge = (s: Stage, h: Held, from: number, to: number, light: string, body: string) => {
  const [gx, gy] = hand(s, h, 0, (from + to) / 2); s.emit("glow", body, gx, gy, 2, 0.34 + 0.08 * sin(s.t * 3), 26);
  const run = (s.t * 0.75) % 1.6; if (run < 1) { const [x, y] = hand(s, h, 0, from + (to - from) * run); s.emit("star", light, x, y, 4, sin(run * Math.PI), 1.1); s.emit("glow", light, x, y, 4, 0.7 * sin(run * Math.PI), 10); }
  stream(s, 12, 1.1, (p, age, r) => { const [x, y] = hand(s, h, (r(1) - 0.5) * 7, from + (to - from) * r(2)); s.emit("dot", p < 0.4 ? light : body, x + (r(3) - 0.5) * 8 * p, y + p * 5, 3, 1 - p, 1, age); });
};
const blaze = (s: Stage, h: Held, from: number, to: number, c: Fire, n = 40) => { const [gx, gy] = hand(s, h, 0, (from + to) / 2); s.emit("glow", c[2], gx, gy, 2, 0.5 + 0.1 * sin(s.t * 11), 34); flame(s, n, c, (r) => { const [x, y] = hand(s, h, (r(1) - 0.5) * 5, from + (to - from) * r(2)); return [x, y, 3 - r(3) * 3]; }, 11, 0.6, 1.6, 3); };
const orb = (s: Stage, h: Held, y: number, light: string, body: string) => { const [x, v] = hand(s, h, 0, y), beat = 0.75 + 0.25 * sin(s.t * 3); s.emit("glow", body, x, v, 3, 0.7 * beat, 26); s.emit("glow", light, x, v, 3.4, 0.6 * beat, 9); for (let i = 0; i < 6; i++) { const a = s.t * 2.2 + (i / 6) * TAU; s.emit(i % 3 ? "dot" : "twinkle", light, x + cos(a) * 8, v + sin(a) * 3.4, 3 + sin(a) * 3, 0.95, 1); } stream(s, 9, 1.4, (p, age, r) => s.emit("dot", light, x + (r(1) - 0.5) * 12, v - p * 14, 3, 1 - p, 1, age)); };
/** 날개 둘레에서 떨어지는 것. 옆모습의 날개는 등 뒤에 있다. */
const shed = (s: Stage, n: number, shapes: readonly Shape[], colors: readonly string[], life = 2.4, light?: string) => {
  const side = s.facing === "side", z = s.facing === "back" ? 3 : -3;
  if (light) for (const k of side ? [-12] : [-17, 17]) s.emit("glow", light, k, 24, z - 2, 0.36 + 0.08 * sin(s.t * 2.2), 36);
  stream(s, n, life, (p, age, r, i) => { const x = side ? -6 - r(1) * 20 : (i % 2 ? 1 : -1) * (9 + r(1) * 19); s.emit(shapes[floor(age * 3 + i) % shapes.length]!, colors[i % colors.length]!, x + sin(age * 2.4 + i) * 2.4, 36 - r(2) * 20 - p * 18, z, swell(p), 1, age); });
};
const petAt = (s: Stage, x: number) => (s.facing === "back" ? -x : x);
const petGlow = (s: Stage, y: number, body: string, light: string, n = 7) => { const x = petAt(s, -23); s.emit("glow", body, x, y, 1, 0.5 + 0.1 * sin(s.t * 3), 22); stream(s, n, 1.3, (p, age, r) => s.emit("dot", light, x + (r(1) - 0.5) * 13, y - 4 + p * 13, 2, 1 - p, 1, age)); };
const crownGlow = (s: Stage, y: number, color: string, light: string) => { s.emit("glow", color, 0, y, 1, 0.42 + 0.1 * sin(s.t * 2.6), 24); stream(s, 4, 1.2, (p, age, r) => s.emit("star", light, (r(1) - 0.5) * 20, y + (r(2) - 0.4) * 9, 3, sin(p * Math.PI), 0.8, age)); };
/** 옷자락에서 피어오르는 빛 */
const drift = (s: Stage, colors: readonly string[], n = 12, shape: Shape = "dot") => stream(s, n, 1.9, (p, age, r, i) => s.emit(shape, colors[i % colors.length]!, (i % 2 ? 1 : -1) * (7 + r(1) * 7), 2 + r(2) * 16 + p * 9, r(3) > 0.4 ? 3 : -3, swell(p), 1, age));

export const ITEM_EFFECTS: Readonly<Record<string, Effect>> = {
  // ---- 신화 등급 ----
  "outfit.lunar-empress": (s) => drift(s, ["#ffffff", "#c8d0ff", "#ffe8a0"], 7, "twinkle"),
  "hat.lunar-crown": (s) => crownGlow(s, 45, "#a8b8ff", "#fff4c0"),
  "hair.lunar-empress": (s) => locks(s, ["#ffffff", "#c8d0ff"]),
  "back.lunar-throne": (s) => { const b = s.facing === "side" ? -9 : 0; s.emit("glow", "#b0bcff", b, 34, -11, 0.33 + 0.05 * sin(s.t * 1.4), 78); motes(s, 18, ["#ffffff", "#ffe8a0", "#c8d0ff"], 58, 48, 2.8, "twinkle"); },
  "hand.lunar-scepter": (s) => orb(s, { tilt: 10 }, 30, "#fff4c0", "#8ca0ff"),
  "outfit.solar-phoenix": (s) => flame(s, 22, EMBER, (r) => [(r(1) - 0.5) * 30, 2 + r(2) * 6, r(3) > 0.5 ? 4 : -4], 14, 0.9, 1.6, 2),
  "hat.solar-crown": (s) => { crownGlow(s, 46, "#ff9838", "#fff0a8"); flame(s, 14, EMBER, (r) => [(r(1) - 0.5) * 20, 44 + r(2) * 6, -2], 9, 0.7, 1.2, 2); },
  "hair.solar-phoenix": (s) => locks(s, ["#ffe890", "#ff9c48"], "dot"),
  "back.solar-wings": (s) => { const b = s.facing === "side" ? -9 : 0; s.emit("glow", "#ff8c30", b, 40, -11, 0.36 + 0.06 * sin(s.t * 2.4), 80); stream(s, 44, 1.7, (p, age, r) => s.emit("dot", pickAt(EMBER, p), b + (r(1) - 0.5) * 62, 44 - r(2) * 30 + p * 14, s.facing === "back" ? 9 : -8, swell(p), r(3) > 0.6 ? 2 : 1, age)); },
  "hand.solar-blade": (s) => blaze(s, { tilt: 17 }, 8, 42, EMBER, 46),
  "outfit.abyss-sovereign": (s) => drift(s, ["#c8fcff", "#f8b8e8", "#ffffff"], 6, "bubble"),
  "hat.abyss-crown": (s) => crownGlow(s, 45, "#58d0e8", "#ffd0f0"),
  "hair.abyss-sovereign": (s) => locks(s, ["#c8fcff", "#f0b0f0"]),
  "back.abyss-jelly": (s) => { const b = s.facing === "side" ? -9 : 0; s.emit("glow", "#48c8e8", b, 48, -11, 0.36 + 0.07 * sin(s.t * 1.9), 72); s.emit("glow", "#d878e0", b, 20, -11, 0.20, 56); motes(s, 22, ["#d8ffff", "#ffc8f0", "#a8d8ff"], 56, 50, 2.8); },
  "hand.abyss-trident": (s) => { edge(s, { tilt: 11 }, 26, 45, "#e8ffff", "#48b8e8"); orb(s, { tilt: 11 }, 25.6, "#ffe0f4", "#e878c8"); },
  "outfit.thousand-spring": (s) => drift(s, ["#ffffff", "#ffc0d4"], 7, "petal"),
  "hat.blossom-crown": (s) => crownGlow(s, 45, "#f898b8", "#ffffff"),
  "hair.thousand-spring": (s) => locks(s, ["#ffffff", "#ffc8dc"], "petal"),
  "back.blossom-wings": (s) => { const b = s.facing === "side" ? -9 : 0; s.emit("glow", "#ff90b4", b, 30, -11, 0.27, 76); stream(s, 26, 3, (p, age, r, i) => s.emit(floor(age * 4 + i) % 2 ? "petal" : "petal2", i % 3 ? "#ffd0de" : "#ffffff", b + (r(1) - 0.5) * 60 + sin(age * 2 + i) * 4, 48 - r(2) * 14 - p * 38, s.facing === "back" ? 9 : r(3) > 0.7 ? 6 : -7, swell(p), 1, age)); },
  "hand.blossom-parasol": (s) => stream(s, 16, 2.6, (p, age, r, i) => { const [x, y] = hand(s, { tilt: 12 }, (r(1) - 0.5) * 34, 25); s.emit(i % 2 ? "petal" : "petal2", i % 3 ? "#ffd0de" : "#ffffff", x + sin(age * 2.4 + i) * 3, y - p * 34, 4, swell(p), 1, age); }),
  "outfit.rose-monarch": (s) => drift(s, ["#e02c50", "#8c1838"], 6, "petal"),
  "hat.thorn-crown": (s) => crownGlow(s, 45, "#e02850", "#ffb0c0"),
  "hair.rose-monarch": (s) => locks(s, ["#ff90a8", "#e02c50"]),
  "back.rose-wings": (s) => { const b = s.facing === "side" ? -9 : 0; s.emit("glow", "#d81c48", b, 38, -11, 0.33 + 0.06 * sin(s.t * 2), 78); stream(s, 24, 2.8, (p, age, r, i) => s.emit(floor(age * 4 + i) % 2 ? "petal" : "petal2", i % 3 ? "#d02448" : "#6c1030", b + (r(1) - 0.5) * 60 + sin(age * 2 + i) * 3, 46 - r(2) * 16 - p * 34, s.facing === "back" ? 9 : r(3) > 0.7 ? 6 : -7, swell(p), 1, age)); },
  "hand.rose-scythe": (s) => { edge(s, { tilt: 9 }, 8, 38, "#ffd0d8", "#d02850"); stream(s, 9, 2.2, (p, age, r, i) => { const [x, y] = hand(s, { tilt: 9 }, -4 - r(1) * 20, 40); s.emit(i % 2 ? "petal" : "petal2", "#e02c50", x + sin(age * 3 + i) * 2, y - p * 30, 4, swell(p), 1, age); }); },
  "outfit.astral-guide": (s) => drift(s, ["#ffffff", "#a8f0ff", "#ffb0ec"], 8, "twinkle"),
  "hat.astral-crown": (s) => crownGlow(s, 48, "#8c90ff", "#fff4c0"),
  "hair.astral-guide": (s) => locks(s, ["#ffffff", "#a8f0ff", "#ffb8ec"]),
  "back.astral-wings": (s) => { const b = s.facing === "side" ? -9 : 0; s.emit("glow", "#7c78ff", b, 38, -11, 0.33 + 0.06 * sin(s.t * 1.6), 80); s.emit("glow", "#e078d8", b, 16, -11, 0.17, 50); motes(s, 26, ["#ffffff", "#a8f0ff", "#ffe8a0", "#ffb0ec"], 62, 50, 2.4, "twinkle"); },
  "hand.astral-staff": (s) => orb(s, { tilt: 10 }, 32, "#ffffff", "#8c78ff"),
  "glasses.reindeer-head": (s) => { if (s.facing === "back") return; const x = s.facing === "side" ? 8 : 0, beat = 0.6 + 0.4 * sin(s.t * 3.4); s.emit("glow", "#ff5050", x, 25, 9, 0.6 * beat, 17); s.emit("twinkle", "#ffd8d0", x + 1, 26, 10, max(0, sin(s.t * 1.7)), 1); },
  "accessory.jingle-harness": (s) => stream(s, 5, 1.8, (p, age, r) => s.emit("twinkle", "#ffe08a", (r(1) - 0.5) * 18, 13 + (r(2) - 0.5) * 6, s.facing === "back" ? -8 : 8, sin(p * Math.PI), 1, age)),
  "glasses.pink-magical-head": (s) => stream(s, 7, 2, (p, age, r) => s.emit(r(3) > 0.5 ? "star" : "twinkle", ["#ffd0e8", "#d8a0f8", "#fff4b8"][floor(r(4) * 3)]!, (r(1) - 0.5) * 38, 22 + r(2) * 20, 6, sin(p * Math.PI), 0.9, age)),
  "outfit.pink-magical": (s) => stream(s, 14, 1.9, (p, age, r, i) => { const [x, , z] = around(r, 17, 12); s.emit(i % 3 ? "dot" : "star", i % 2 ? "#ffa8d0" : "#e8b8ff", x, 2 + p * 24, z, swell(p), i % 3 ? 2 : 0.8, age); }),
  "hand.heart-wand": (s) => { orb(s, { tilt: 14 }, 22, "#ffd0e8", "#f0508c"); const [x, y] = hand(s, { tilt: 14 }, 0, 22); stream(s, 9, 1.5, (p, age, r) => s.emit("star", ["#ffb0d4", "#fff0b0", "#e0b0ff"][floor(r(4) * 3)]!, x + (r(1) - 0.5) * 24, y - p * 24, 3, swell(p), 0.9, age)); },
  "back.opening-rosette": (s) => stream(s, 22, 2.6, (p, age, r) => s.emit("dot", ["#e8584c", "#ffd860", "#5cae78", "#4c8cc8", "#fff6e4"][floor(r(4) * 5)]!, (r(1) - 0.5) * 50 + sin(age * 3 + r(2) * 6) * 3, 52 - p * 48, (r(3) - 0.5) * 16, swell(p), r(5) > 0.5 ? 2 : 1, age)),
  "hat.first-sunrise": (s) => { const beat = 0.75 + 0.25 * sin(s.t * 2); s.emit("glow", "#ff8c3c", 0, 44, -4, 0.55 * beat, 46); stream(s, 6, 2, (p, age, r) => s.emit("twinkle", "#ffe8a8", (r(1) - 0.5) * 34, 40 + r(2) * 14, 6, sin(p * Math.PI), 1, age)); },
  "hat.fifty-cake": (s) => { for (const k of s.facing === "side" ? [0] : [-3, 3]) s.emit("glow", "#ffb040", k, 53, 4, 0.45 + 0.15 * sin(s.t * 9 + k), 14); stream(s, 5, 1.8, (p, age, r) => s.emit("twinkle", "#ffd8e8", (r(1) - 0.5) * 24, 36 + r(2) * 14, 7, sin(p * Math.PI), 1, age)); },
  "hat.tiny-tree": (s) => { s.emit("glow", "#ffd860", 0, 53, 4, 0.5 + 0.2 * sin(s.t * 3), 20); stream(s, 9, 1.4, (p, age, r) => s.emit("twinkle", ["#ffe8a0", "#ff9c8c", "#a8dcff"][floor(r(4) * 3)]!, (r(1) - 0.5) * 20, 36 + r(2) * 14, 7, sin(p * Math.PI), 1, age)); stream(s, 10, 3, (p, age, r) => s.emit("dot", "#f8fbff", (r(1) - 0.5) * 40 + sin(age * 2 + r(2) * 6) * 2, 54 - p * 50, (r(3) - 0.5) * 16, swell(p), 1, age)); },
  "hand.pumpkin-pail": (s) => { const [x, y] = hand(s, { tilt: 0 }, 3, -5); s.emit("glow", "#ff9c40", x, y, 6, 0.5 + 0.15 * sin(s.t * 7) + 0.08 * sin(s.t * 17), 24); },
  "hand.cherry-lantern": (s) => stream(s, 8, 2.6, (p, age, r) => s.emit("dot", ["#ffd8e4", "#f8a0c0"][floor(r(4) * 2)]!, 6 + r(1) * 24 + sin(age * 2 + r(2) * 6) * 3, 44 - p * 42, 6, swell(p), r(3) > 0.6 ? 2 : 1, age)),
  "back.heart-wings": (s) => motes(s, 12, ["#ffd4e8", "#fff4fa", "#f08cb8"], 52, 34, 2.4),
  "glasses.moon-magical-head": (s) => stream(s, 8, 2.2, (p, age, r) => s.emit("twinkle", r(3) > 0.5 ? "#fff0b0" : "#b8d0ff", (r(1) - 0.5) * 42, 12 + r(2) * 28, 6, sin(p * Math.PI), 1, age)),
  "outfit.moon-magical": (s) => { ring(s, "#8ca8f8", 16, 1, 0.6, { dash: 4, spin: s.t * 0.7 }); stream(s, 12, 2, (p, age, r, i) => { const [x, , z] = around(r, 16, 12); s.emit(i % 3 ? "dot" : "star", i % 2 ? "#c0ccf8" : "#ffe08c", x, 2 + p * 24, z, swell(p), i % 3 ? 2 : 0.8, age); }); },
  "hand.crescent-wand": (s) => { orb(s, { tilt: 20 }, 26, "#fff4c0", "#6c8cf0"); },
  "back.moon-ribbons": (s) => motes(s, 12, ["#c0ccf8", "#ffe08c", "#8ce0f8"], 50, 36, 2.6),
  "glasses.sun-magical-head": (s) => { s.emit("glow", "#ffb84c", 0, 32, -4, 0.35 + 0.08 * sin(s.t * 2.4), 40); stream(s, 7, 1.8, (p, age, r) => s.emit("star", r(3) > 0.5 ? "#ffe08c" : "#ff9cac", (r(1) - 0.5) * 38, 24 + r(2) * 18, 6, sin(p * Math.PI), 0.9, age)); },
  "glasses.lion-head": (s) => stream(s, 8, 1.8, (p, age, r) => s.emit("dot", p < 0.5 ? "#ffd88c" : "#e88c40", (r(1) - 0.5) * 34, 20 + p * 22, -4, swell(p), 1, age)),
  "glasses.snowman-head": (s) => stream(s, 10, 2.6, (p, age, r) => s.emit("dot", "#f4faff", (r(1) - 0.5) * 34 + sin(age * 2 + r(2) * 6) * 2, 46 - p * 42, (r(3) - 0.5) * 16, swell(p), r(4) > 0.6 ? 2 : 1, age)),
  "hand.boombox": (s) => { const [x, y] = hand(s, { tilt: 0 }, 3, -2); for (let i = 0; i < 3; i++) { const p = (s.t * 0.9 + i / 3) % 1; for (let k = 0; k < 14; k++) { const a = (k / 14) * TAU; s.emit("dot", "#f4a0d0", x + cos(a) * p * 13, y + sin(a) * p * 10, 4, (1 - p) * 0.6, 1); } } stream(s, 6, 1.8, (p, age, r, i) => s.emit("dot", ["#7cd0f0", "#f4a0d0", "#ffe08c"][i % 3]!, x + (r(1) - 0.5) * 20 + sin(age * 4) * 3, y + 4 + p * 26, 4, swell(p), 2, age)); },
  "outfit.tie-dye": (s) => stream(s, 8, 1.7, (p, age, r) => { const [x, , z] = around(r, 13, 10); s.emit("dot", ["#f8a0c8", "#80d4ec", "#c490e8", "#fff0b0"][floor(r(4) * 4)]!, x, 10 + p * 16 - p * p * 12, z, swell(p), 2, age); }),
  "hand.giant-brush": (s) => { const [x, y] = hand(s, { tilt: 24 }, 0, 24); stream(s, 9, 1.2, (p, age, r) => s.emit("dot", ["#f8a0c8", "#80d4ec", "#c490e8"][floor(r(4) * 3)]!, x + (r(1) - 0.5) * 10, y - p * p * 28, 3, swell(p), 2, age)); },
  "back.snowy-palm": (s) => stream(s, 18, 2.8, (p, age, r) => s.emit("dot", "#f8fbff", 8 + (r(1) - 0.5) * 34 + sin(age * 1.8 + r(2) * 6) * 3, 48 - p * 46, (r(3) - 0.6) * 16, swell(p), r(4) > 0.6 ? 2 : 1, age)),
  "outfit.snowflake-coat": (s) => stream(s, 10, 2.2, (p, age, r) => { const [x, , z] = around(r, 17, 13); s.emit(r(3) > 0.6 ? "twinkle" : "dot", "#ffffff", x + sin(age * 3) * 2, 26 - p * 24, z, swell(p), 1, age); }),
  "back.solar-eclipse": (s) => { const side = s.facing === "side", k = side ? 0.42 : 1, cx = side ? -7 : 0, z = -8; stream(s, 24, 1.5, (p, age, r) => { const a = r(1) * TAU, d = 24 + p * 11; s.emit("dot", pickAt(["#fff0b0", "#ffc04e", "#f0722c", "#a8323a"], p), cx + cos(a + p * 0.4) * d * k, 30 + sin(a + p * 0.4) * d, z, 1 - p, p < 0.5 ? 2 : 1, age); }); },
  "accessory.coin-chain": (s) => { if (s.facing === "back") return; stream(s, 4, 1.6, (p, age, r) => s.emit("twinkle", "#fff8d0", (s.facing === "side" ? 4 : 0) + (r(1) - 0.5) * 14, 10 + r(2) * 9, 9, sin(p * Math.PI), 1, age)); },
  "hand.holy-sword": (s) => edge(s, { tilt: 16 }, 6, 34, "#ffffff", "#6fb4f4"),
  "hand.ember-sword": (s) => blaze(s, { tilt: 16 }, 5, 32, EMBER),
  "hand.moon-scythe": (s) => { const [x, y] = hand(s, { tilt: 8 }, -10, 29); s.emit("glow", "#8a94f0", x, y, 2, 0.45, 32); stream(s, 14, 1.4, (p, age, r) => s.emit("dot", p < 0.5 ? "#e4ecff" : "#8a94f0", x + (r(1) - 0.5) * 22, y + 3 - p * 13, 3, 1 - p, 1, age)); },
  "hand.moon-staff": (s) => orb(s, { tilt: 8 }, 28, "#e4f6ff", "#5a9cf0"),
  "hand.star-wand": (s) => { orb(s, { tilt: 14 }, 16, "#fff4c0", "#f8b850"); const [x, y] = hand(s, { tilt: 14 }, 0, 16); stream(s, 6, 1.6, (p, age, r) => s.emit("star", ["#ffe08a", "#ffb0cc", "#a8d8ff"][floor(r(4) * 3)]!, x + (r(1) - 0.5) * 20, y - p * 18, 3, swell(p), 0.9, age)); },
  "hand.crystal-bow": (s) => edge(s, { tilt: 0 }, -10, 18, "#ffffff", "#5fd0c8"),
  "hand.grimoire": (s) => { const [x, y] = hand(s, { tilt: 0 }, 0, 6); s.emit("glow", "#a070f0", x, y + 2, 2, 0.55, 28); stream(s, 7, 1.9, (p, age, r, i) => s.emit((["rune1", "rune2", "rune3", "rune4"] as const)[i % 4]!, i % 2 ? "#f0d0ff" : "#ffe9a0", x + sin(age * 3 + i) * 6, y + 3 + p * 20, 3, swell(p), 1, age)); },
  "hand.silk-lantern": (s) => { const [x, y] = hand(s, { tilt: 0 }, 5, -1); s.emit("glow", "#ffb450", x, y, 3, 0.75 + 0.08 * sin(s.t * 7), 32); },
  "hand.rose-bouquet": (s) => { const [x, y] = hand(s, { tilt: 0 }, 0, 6); stream(s, 5, 2.2, (p, age, r, i) => s.emit(floor(age * 4) % 2 ? "petal" : "petal2", i % 2 ? "#d8486c" : "#f3a6b8", x + (r(1) - 0.5) * 12 + sin(age * 3) * 2, y - p * 14, 3, swell(p), 1, age)); },
  "hand.frost-spear": (s) => { edge(s, { tilt: 12 }, 16, 38, "#ffffff", "#68c4f4"); const [x, y] = hand(s, { tilt: 12 }, 0, 30); stream(s, 7, 1.7, (p, age, r) => s.emit("flake", "#d8f4ff", x + (r(1) - 0.5) * 16, y - p * 20, 3, swell(p), 1, age)); },
  "hand.thunder-hammer": (s) => { const h = { tilt: 12 }, [x, y] = hand(s, h, 0, 22), tick = floor(s.t * 10); s.emit("glow", "#5a90f8", x, y, 2, 0.6, 32); for (let i = 0; i < 2; i++) if (chance(tick, i) > 0.3) { const a = chance(tick, i, 2) * TAU; bolt(s, tick + i * 9, [x, y, 3], [x + cos(a) * 14, y + sin(a) * 14, 3], "#6fa8ff", "#f4fbff", 3); } },
  "hand.dark-greatsword": (s) => blaze(s, { tilt: 18 }, 6, 38, VIOLET, 34),
  "hand.royal-lance": (s) => edge(s, { tilt: 12 }, 14, 40, "#fffbe0", "#f8c050"),
  "hand.phoenix-fan": (s) => blaze(s, { tilt: 70 }, 9, 18, EMBER, 22),
  "hand.police-baton": (s) => { const red = sin(s.t * Math.PI) > 0, [x, y] = hand(s, { tilt: 16 }, 0, 15); s.emit("glow", red ? "#f0503c" : "#ff8a5a", x, y, 3, red ? 0.75 : 0.4, 28); },
  "hand.spirit-orb": (s) => { const [x, y] = hand(s, { tilt: 0 }, 0, 8); s.emit("glow", "#58c8f0", x, y, 2, 0.7, 30); flame(s, 18, AZURE, (r) => [x + (r(1) - 0.5) * 7, y - 2, 3], 11, 0.7); },
  "back.angel-wings": (s) => shed(s, 9, ["feather", "feather2"], ["#e8dcc8"], 3.4, "#ffe4a8"),
  "back.seraph-wings": (s) => { shed(s, 12, ["feather", "feather2"], ["#f0dca8", "#fff4e0"], 3.2, "#ffd070"); shed(s, 14, ["dot", "twinkle"], ["#fff4c0"], 1.6); },
  "back.raven-wings": (s) => shed(s, 8, ["feather", "feather2"], ["#4a4268", "#6a4a8c"], 3, "#7a4ac0"),
  "back.phoenix-wings": (s) => { const side = s.facing === "side", z = s.facing === "back" ? 3 : -3; for (const k of side ? [-14] : [-18, 18]) s.emit("glow", "#f0762c", k, 26, z, 0.5, 42); flame(s, 52, EMBER, (r) => [side ? -5 - r(1) * 23 : (r(4) > 0.5 ? 1 : -1) * (8 + r(1) * 22), 12 + r(2) * 24, z], 12, 0.8, 2, 2); },
  "back.dragon-wings": (s) => shed(s, 18, ["dot"], ["#ffb050", "#f0683a", "#ffe08a"], 1.5, "#d8443a"),
  "back.fairy-wings": (s) => shed(s, 22, ["dot", "twinkle"], ["#d8fff0", "#fff6c0", "#9af0d8"], 1.8, "#6fe0c0"),
  "back.butterfly-wings": (s) => shed(s, 18, ["dot", "twinkle"], ["#b8e4ff", "#ffc8e4", "#fff0c0"], 1.9, "#5a90e8"),
  "back.fox-tails": (s) => {
    // 푸른 여우불이 꼬리 사이를 떠다니며 꺼졌다 켜진다.
    for (let i = 0; i < 5; i++) { const a = s.t * 0.55 + i * 1.257, x = cos(a) * 27, y = 30 + sin(a * 2 + i) * 9, z = sin(a) * 13, on = 0.6 + 0.4 * sin(s.t * 2.2 + i * 1.8); s.emit("glow", "#4c98ff", x, y, z, 0.75 * on, 17); for (let k = 0; k < 6; k++) s.emit("dot", k < 2 ? "#f0fcff" : k < 4 ? "#8fd0ff" : "#5c70f0", x + sin(s.t * 7 + k + i) * k * 0.3, y + k * 1.1, z, on * (1 - k / 7), k < 3 ? 3 - (k >> 1) : 1); }
    stream(s, 14, 2.4, (p, age, r) => s.emit("dot", r(3) > 0.5 ? "#e87ca8" : "#c0a0ff", (r(1) - 0.5) * 60, 14 + r(2) * 20 + p * 20, -4, swell(p) * 0.8, 1, age));
  },
  "back.crescent-moon": (s) => { motes(s, 12, ["#fff6d0"], 50, 46, 2, "twinkle"); },
  "back.crystal-wings": (s) => shed(s, 18, ["twinkle", "dot"], ["#ffffff", "#a8e4ff", "#d8c0ff"], 1.7, "#68b0f8"),
  "back.demon-wings": (s) => shed(s, 22, ["dot"], ["#b040d8", "#e04a78", "#5a2ca0"], 1.6, "#8a2cb8"),
  "back.clockwork-wings": (s) => shed(s, 12, ["spark", "dot"], ["#ffd060", "#fff0b0"], 1.1, "#e0983c"),
  "back.sun-wheel": (s) => { motes(s, 16, ["#fff4c0", "#ffc050"], 58, 50, 1.8, "twinkle"); },
  "back.lotus-throne": (s) => { motes(s, 14, ["#ffe0ec", "#fff4c8"], 50, 42, 2.2); whirl(s, 6, ["petal", "petal2"], ["#f8a8c4", "#ffd8e4"], 4, 0.8); },
  "back.aurora-ribbon": (s) => { motes(s, 16, ["#e8fff8", "#d8c8ff"], 62, 40, 2.2, "twinkle"); },
  "back.cursed-chains": (s) => shed(s, 16, ["dot"], ["#8af0b0", "#3fa890"], 1.7, "#3fa880"),
  "pet.wisp": (s) => { petGlow(s, 23, "#4a94f0", "#c0f0ff"); const x = petAt(s, -25); flame(s, 16, AZURE, (r) => [x + (r(1) - 0.5) * 6, 30, 1], 9, 0.7); },
  "pet.fire-chick": (s) => { petGlow(s, 23, "#f0762c", "#ffe08a"); flame(s, 14, EMBER, (r) => [petAt(s, -25) + (r(1) - 0.5) * 8, 28, 1], 9, 0.7); },
  "pet.ghost": (s) => petGlow(s, 21, "#8a80d8", "#e0dcff", 5),
  "pet.baby-dragon": (s) => { const x = petAt(s, -27), p = (s.t % 2.6) / 0.8; if (p < 1) flame({ ...s, t: s.t * 1.4 }, 14, EMBER, (r) => [x - petAt(s, 6) - petAt(s, 1) * p * 9 + (r(1) - 0.5) * 4, 24, 2], 4, 0.4); },
  "pet.star-ring": (s) => { for (let i = 0; i < 30; i++) { const a = s.t * 1.6 + (i / 30) * TAU * 0.55; s.emit(i % 9 ? "dot" : "star", i % 2 ? "#ffe9a0" : "#a8c0ff", cos(a) * 19, 15 + sin(a) * 1.5, sin(a) * 12, i / 30, 1); } },
  "pet.butterflies": (s) => stream(s, 9, 1.6, (p, age, r) => s.emit("dot", "#fff0c8", (r(1) - 0.5) * 34, 10 + r(2) * 26 - p * 8, 3, 1 - p, 1, age)),
  "pet.frost-wolf": (s) => petGlow(s, 11, "#68b8f0", "#e0f8ff", 9),
  "pet.moon-jelly": (s) => petGlow(s, 24, "#b070f0", "#ffd0f4", 9),
  "pet.crystal-fox": (s) => petGlow(s, 11, "#e08af0", "#ffe0ff", 8),
  "pet.police-drone": (s) => { const x = petAt(s, -13), red = sin(s.t * Math.PI) > 0; s.emit("glow", red ? "#f0503c" : "#3f7cf8", x, 32, 2, 0.75, 20); for (let k = 0; k < 14; k++) for (const w of [-1, 0, 1]) s.emit("dot", "#ffe9b0", x + w * k * 0.32 + sin(s.t) * k * 0.4, 24 - k * 1.6, 2, 0.34 * (1 - k / 15), 2); },
  "pet.golden-carp": (s) => { petGlow(s, 26, "#f0a040", "#ffe9a0", 6); const x = petAt(s, -13); stream(s, 5, 1.6, (p, age, r) => s.emit("bubble", "#a8e4ff", x + (r(1) - 0.5) * 12, 26 + p * 14, 2, swell(p), 0.5, age)); },
  "hat.halo": (s) => crownGlow(s, 41, "#ffd060", "#fff8d8"),
  "hat.royal-crown": (s) => crownGlow(s, 38, "#f0b040", "#fff4c0"),
  "hat.crystal-tiara": (s) => crownGlow(s, 36, "#68b8f0", "#ffffff"),
  "hat.demon-horns": (s) => { for (const k of s.facing === "side" ? [0] : [-8, 8]) { s.emit("glow", "#e03c4a", k, 38, 1, 0.4, 14); } },
  "hat.flame-crown": (s) => { s.emit("glow", "#f0762c", 0, 38, 1, 0.55, 30); flame(s, 34, EMBER, (r) => { const a = r(1) * TAU; return [cos(a) * 9, 34, sin(a) * 6]; }, 12, 0.7); },
  "hat.frost-crown": (s) => { crownGlow(s, 38, "#58b0f0", "#f0fcff"); stream(s, 6, 1.8, (p, age, r) => s.emit("flake", "#d8f4ff", (r(1) - 0.5) * 24, 38 - p * 22, 4, swell(p), 0.8, age)); },
  "hat.star-crown": (s) => { for (let i = 0; i < 6; i++) { const a = s.t * 1.4 + (i / 6) * TAU, x = cos(a) * 13, z = sin(a) * 9; s.emit("glow", "#f8c858", x, 38, z, 0.45, 11); s.emit("star", i % 2 ? "#fff4c0" : "#ffd870", x, 38 + sin(s.t * 3 + i), z, 1, 1.2); } },
  "outfit.star-gown": (s) => drift(s, ["#e4dcff", "#fff4c0"], 12, "twinkle"),
  "outfit.celestial": (s) => drift(s, ["#ffe0f0", "#c0f4ff"], 14),
  "outfit.archmage": (s) => { ring(s, "#a080f0", 14, 0.5, 0.7, { dash: 3, spin: s.t }); drift(s, ["#d0b0ff", "#a0e0ff"], 10); },
  "outfit.dragon-armor": (s) => drift(s, ["#ffb050", "#f0683a"], 14),
  "outfit.shadow": (s) => stream(s, 18, 1.5, (p, age, r) => s.emit("dot", p < 0.4 ? "#a070e0" : "#5a3ca0", (r(1) - 0.5) * 28, p * 13, (r(2) - 0.5) * 12, (1 - p) * 0.9, p < 0.5 ? 3 : 2, age)),
  "outfit.frost-queen": (s) => drift(s, ["#ffffff", "#a8e0ff"], 14, "twinkle"),
  "outfit.sun-emperor": (s) => drift(s, ["#ffe08a", "#fff8d8"], 14),
  "outfit.void-knight": (s) => drift(s, ["#d060f0", "#8040d0"], 16),
  "outfit.phoenix-robe": (s) => { drift(s, ["#ffd060", "#f0683a"], 10); flame(s, 16, EMBER, (r) => around(r, 11, 6), 9, 0.7); },
  "outfit.swat": (s) => s.emit("glow", "#58c8d8", 0, 15, 2, 0.26 + 0.06 * sin(s.t * 3), 28),
  // 세트 상자의 아이템
  "back.cherry-bough": (s) => shed(s, 16, ["petal", "petal2"], ["#ffc4d6", "#ffe4ec", "#f49ab4"], 3.2),
  "hand.sleigh-bell-staff": (s) => orb(s, { tilt: 12 }, 27, "#fff4c0", "#f0b848"),
  "outfit.snowy-christmas": (s) => stream(s, 16, 2.6, (p, age, r) => s.emit(r(3) > 0.5 ? "flake" : "dot", "#f4fbff", (r(1) - 0.5) * 46 + sin(age * 2 + r(2) * 6) * 3, 44 - p * 44, (r(4) - 0.5) * 24, swell(p), r(3) > 0.5 ? 0.8 : 2, age)),
  "back.gift-sack": (s) => motes(s, 10, ["#fff4c0", "#ffd870"], 34, 40, 2.2, "twinkle"),
  "outfit.new-year-morning": (s) => drift(s, ["#ffe08a", "#ffb0b8"], 12, "twinkle"),
  "hand.fortune-pouch": (s) => stream(s, 8, 1.8, (p, age, r) => { const x = petAt(s, 18); s.emit(floor(age * 6 + r(1) * 2) % 2 ? "coin" : "coin2", "#ffd050", x + (r(1) - 0.5) * 22 * p, 10 + sin(p * Math.PI) * 16 - p * 6, 3, swell(p), 0.8, age); }),
  "hand.cotton-candy": (s) => stream(s, 7, 1.8, (p, age, r, i) => s.emit("star", ["#ffd0e8", "#c8e4ff", "#fff0a8"][i % 3]!, petAt(s, 18) + (r(1) - 0.5) * 18, 12 + r(2) * 12 + p * 8, 4, sin(p * Math.PI), 0.8, age)),
  "hat.unicorn-hood": (s) => crownGlow(s, 42, "#f0a8f0", "#fff4c0"),
  "back.rainbow-tail": (s) => stream(s, 14, 1.5, (p, age, r, i) => { const x = s.facing === "side" ? -6 - r(1) * 16 : (s.facing === "back" ? 1 : -1) * (6 + r(1) * 14); s.emit("dot", ["#ff9cc8", "#ffe070", "#8ce8c8", "#8cb8ff"][i % 4]!, x, 12 - r(1) * 9 + p * 5, 3, swell(p), 1, age); }),
  "back.thunder-drums": (s) => { s.emit("glow", "#5890f0", 0, 28, -6, 0.4, 60); const beat = floor(s.t * 1.6), p = s.t * 1.6 - beat; if (p < 0.35) { const i = floor(chance(beat, 3) * 6), at = (k: number) => { const a = ((-14 + k * 34.7) * Math.PI) / 180, side = s.facing === "side" ? 0.5 : 1; return [cos(a) * 22 * side - (side < 1 ? 8 : 0), 26 + sin(a) * 22, -3] as const; }; bolt(s, beat * 7 + floor(p * 20), at(i), at(i + 1), "#6fc4ff", "#ffffff", 3); } },
  "hand.lightning-bolt": (s) => { const h = { tilt: 14 }, seed = floor(s.t * 9); s.emit("glow", "#ffd040", ...hand(s, h, 0, 18), 2, 0.6 + 0.15 * sin(s.t * 13), 40); const a = hand(s, h, -3, 36), b = hand(s, h, 5, 2); if (seed % 3) bolt(s, seed, [a[0], a[1], 4], [b[0], b[1], 4], "#ffe070", "#ffffff", 5); },
  "outfit.thunder-god": (s) => { const seed = floor(s.t * 7); if (seed % 4 < 2) bolt(s, seed, [-11, 4, 5], [10, 20, 5], "#58c0ff", "#f0fcff", 4); drift(s, ["#8ce0ff", "#ffffff"], 10, "spark"); },
  "pet.storm-cloud": (s) => { const x = petAt(s, -14), seed = floor(s.t * 5); s.emit("glow", "#90a8f0", x, 22, 1, 0.4, 20); if (seed % 4 === 0) bolt(s, seed, [x, 17, 2], [x + (chance(seed, 2) - 0.5) * 8, 1, 2], "#ffd848", "#ffffff", 3); stream(s, 7, 0.7, (p, age, r) => s.emit("dot", "#a8d4ff", x + (r(1) - 0.5) * 11, 17 - p * 17, 2, 0.8, 1, age)); },
  "back.great-wave": (s) => { const k = s.facing === "side" ? 0.45 : 1; s.emit("glow", "#4cb8e0", 0, 24, -6, 0.35, 60); stream(s, 26, 1.7, (p, age, r) => s.emit("dot", r(3) > 0.5 ? "#ffffff" : "#a8f0f4", (-16 + r(1) * 38 + p * 8) * k - (k < 1 ? 8 : 0), 50 - r(1) * 14 - p * p * 34, 2, swell(p), r(4) > 0.7 ? 2 : 1, age)); stream(s, 7, 2.6, (p, age, r) => s.emit("bubble", "#c8f8ff", (-26 + r(1) * 34) * k, 6 + p * 34, 2, swell(p), 0.6, age)); },
  "outfit.ocean-king": (s) => { ring(s, "#58d8e0", 16 + sin(s.t * 2) * 2, 0.5, 0.7); drift(s, ["#c8fcff", "#58c8d8"], 12); },
  "pet.baby-whale": (s) => { const x = petAt(s, -16); stream(s, 14, 1, (p, age, r) => s.emit("dot", "#b8ecff", x + (r(1) - 0.5) * 14 * p, 28 + sin(p * Math.PI) * 9, 2, swell(p), 1, age)); },
  "hand.trident": (s) => orb(s, { tilt: 10 }, 36, "#e0fcff", "#3cb0c8"),
  "back.world-tree": (s) => { s.emit("glow", "#90e070", 0, 34, -6, 0.4, 64); shed(s, 10, ["leaf", "leaf2"], ["#8cc860", "#c8e080"], 3.2); motes(s, 16, ["#fff4a8", "#c8ff98"], 54, 48, 2.8); },
  "outfit.forest-guardian": (s) => drift(s, ["#c8ff98", "#fff4b0"], 12),
  "hand.living-bow": (s) => { const [x, y] = hand(s, { tilt: 0 }, 12, 8); s.emit("glow", "#70e8a0", x, y, 3, 0.6, 18); stream(s, 12, 1.2, (p, age, r) => s.emit("dot", "#c0ffd0", x + (r(1) - 0.5) * 12 * (1 - p), y + (r(2) - 0.5) * 12 * (1 - p), 4, swell(p), 1, age)); },
  "pet.fawn-spirit": (s) => petGlow(s, 11, "#8cd870", "#f0ffc0", 9),
  "back.twin-fate-wings": (s) => { const side = s.facing === "side"; for (const k of [-1, 1]) { s.emit("glow", k < 0 ? "#ffe8b0" : "#a050e0", side ? -12 : k * 18, 28, -5, 0.4, 38); stream(s, 9, 2.8, (p, age, r, i) => s.emit(i % 3 ? "feather" : "feather2", k < 0 ? "#fff8ec" : "#7c50b0", side ? -5 - r(1) * 20 : k * (8 + r(1) * 20) + sin(age * 2.4 + i) * 2, 38 - r(2) * 18 - p * 20, s.facing === "back" ? 3 : -3, swell(p), 1, age)); } },
  "hand.star-breaker": (s) => { edge(s, { tilt: 16 }, 6, 40, "#ffe0ff", "#b050e8"); flame(s, 22, VIOLET, (r) => { const [x, y] = hand(s, { tilt: 16 }, (r(1) - 0.5) * 5, 8 + r(2) * 30); return [x, y, 3]; }, 7, 0.7); },
  "hat.broken-halo": (s) => crownGlow(s, 43, "#f8c860", "#fff4d0"),
  "outfit.fallen-star": (s) => drift(s, ["#c890ff", "#fff0c8"], 14, "twinkle"),
  "pet.star-kitten": (s) => petGlow(s, 11, "#8c60e0", "#ffe08a", 9),
  "back.pipe-organ": (s) => { s.emit("glow", "#f0c060", 0, 28, -6, 0.4, 60); stream(s, 9, 2.4, (p, age, r, i) => s.emit(i % 2 ? "note" : "note2", ["#ffe8a0", "#c8d8ff", "#ffc8dc"][i % 3]!, (r(1) - 0.5) * (s.facing === "side" ? 22 : 46) + sin(age * 3) * 2, 34 + p * 24, 2, swell(p), 0.9, age)); },
  "hand.golden-harp": (s) => stream(s, 6, 1.8, (p, age, r, i) => s.emit(i % 2 ? "note" : "note2", i % 2 ? "#ffe08a" : "#c8dcff", petAt(s, 18) + (r(1) - 0.5) * 10 + sin(age * 3) * 2, 14 + p * 22, 4, swell(p), 0.8, age)),
  "outfit.melody-goddess": (s) => drift(s, ["#fff0c0", "#c8d8ff"], 10, "twinkle"),
  "back.spirit-lanterns": (s) => { const k = s.facing === "side" ? 0.5 : 1; for (let i = 0; i < 5; i++) { const a = (i / 4) * Math.PI; s.emit("glow", "#68b0ff", cos(a) * 23 * k - (k < 1 ? 7 : 0), 32 + sin(a) * 18, 2, 0.5 + 0.12 * sin(s.t * 5 + i * 2), 18); } stream(s, 10, 2.2, (p, age, r) => s.emit("dot", "#c8e8ff", (r(1) - 0.5) * 50 * k, 24 + r(2) * 18 + p * 12, 2, swell(p), 1, age)); },
  "outfit.underworld-envoy": (s) => stream(s, 16, 1.7, (p, age, r) => s.emit("dot", p < 0.4 ? "#88c4ff" : "#3c4c90", (r(1) - 0.5) * 30, p * 12, (r(2) - 0.5) * 14, (1 - p) * 0.8, 3, age)),
  "pet.goblin-fire": (s) => { petGlow(s, 20, "#4a94f0", "#c0f0ff"); flame(s, 16, AZURE, (r) => [petAt(s, -13) + (r(1) - 0.5) * 8, 22, 1], 10, 0.7); },
  "hand.goblin-club": (s) => stream(s, 9, 1.4, (p, age, r) => { const [x, y] = hand(s, { tilt: 14 }, (r(1) - 0.5) * 14, 14 + r(2) * 20); s.emit("star", "#ffe070", x, y + p * 5, 4, sin(p * Math.PI), 1, age); }),
  "hand.petal-blade": (s) => { edge(s, { tilt: 20 }, 6, 36, "#ffffff", "#f498b8"); stream(s, 10, 1.9, (p, age, r, i) => { const [x, y] = hand(s, { tilt: 20 }, 0, 8 + r(1) * 28); s.emit(i % 2 ? "petal" : "petal2", "#ffb8cc", x - p * 14 + sin(age * 3) * 2, y - p * 12, 4, swell(p), 1, age); }); },
  "back.osmanthus-moon": (s) => { motes(s, 14, ["#fff4c0", "#ffd870"], 52, 46, 2.6, "twinkle"); },
  "back.blood-bat": (s) => shed(s, 16, ["dot"], ["#f04858", "#8c2040"], 1.8, "#c02040"),
  "hand.blood-chalice": (s) => stream(s, 7, 1.3, (p, age, r) => s.emit("dot", "#f05868", petAt(s, 18) + (r(1) - 0.5) * 9, 22 + p * 9, 4, swell(p), 1, age)),
  "outfit.vampire-count": (s) => stream(s, 14, 1.7, (p, age, r) => s.emit("dot", p < 0.4 ? "#c83850" : "#501830", (r(1) - 0.5) * 30, p * 12, (r(2) - 0.5) * 14, (1 - p) * 0.8, 3, age)),
  "back.spider-legs": (s) => shed(s, 14, ["dot"], ["#d070f0", "#f05890"], 1.9, "#8c40c0"),
  "back.haunted-moon": (s) => { s.emit("glow", "#ffb040", 0, 28, -10, 0.3, 70); },
  "hat.jack-o-lantern": (s) => { s.emit("glow", "#ffa030", 0, 33, 6, 0.5 + 0.12 * sin(s.t * 9), 26); flame(s, 8, EMBER, (r) => [(r(1) - 0.5) * 8, 44, 2], 6, 0.7); },
  "hand.ghost-lantern": (s) => { const x = petAt(s, 19); s.emit("glow", "#ffa838", x, 12, 4, 0.7 + 0.12 * sin(s.t * 8), 26); stream(s, 6, 1.4, (p, age, r) => s.emit("dot", "#ffd888", x + (r(1) - 0.5) * 9, 14 + p * 12, 4, swell(p), 1, age)); },
  "back.tattered-raven": (s) => shed(s, 10, ["feather", "feather2"], ["#3c4460", "#5c6888"], 3, "#4c60a0"),
  "back.bone-wings": (s) => shed(s, 18, ["dot"], ["#58f0c8", "#a8ffe8"], 1.6, "#30b898"),
  "hand.bone-cleaver": (s) => flame(s, 30, JADE, (r) => { const [x, y] = hand(s, { tilt: 18 }, (r(1) - 0.5) * 7, 6 + r(2) * 30); return [x, y, 3]; }, 8, 0.7),
  "hand.gear-staff": (s) => { orb(s, { tilt: 10 }, 34, "#d0fff8", "#38b8a8"); stream(s, 7, 1, (p, age, r) => { const [x, y] = hand(s, { tilt: 10 }, (r(1) - 0.5) * 14, 34); s.emit("spark", "#ffd060", x, y - p * p * 16, 4, 1 - p, 1, age); }); },
  "back.steam-boiler": (s) => { for (const k of s.facing === "side" ? [-10] : [-11, 11]) stream(s, 8, 1.8, (p, age, r) => s.emit("dot", p < 0.4 ? "#ffffff" : "#d0d4e0", k + (r(1) - 0.5) * 8 * p + sin(age * 2) * 2, 34 + p * 14, -2, (1 - p) * 0.7, 2 + p * 4, age)); },
  "back.thruster-wings": (s) => { const side = s.facing === "side"; for (const k of side ? [-9] : [-11, 11]) { s.emit("glow", "#48c0ff", k, 18, -4, 0.5, 24); flame(s, 16, AZURE, (r) => [k + (r(1) - 0.5) * 4, 16, -4], -14, 0.4, 0.8); } shed(s, 8, ["dot"], ["#a8f0ff"], 1.2); },
  "hand.beam-saber": (s) => { for (const y of [10, 20, 30]) s.emit("glow", "#38b8ff", ...hand(s, { tilt: 16 }, 0, y), 2, 0.5 + 0.06 * sin(s.t * 24), 22); edge(s, { tilt: 16 }, 6, 38, "#ffffff", "#58d0ff"); },
  "back.hologram-wings": (s) => { shed(s, 16, ["twinkle", "dot"], ["#a8f4ff", "#ffa8e8", "#d0b8ff"], 1.7, "#e068d8"); },
  "outfit.hologram-idol": (s) => { drift(s, ["#ffb0ec", "#a0f0ff", "#fff0a8"], 12, "star"); ring(s, "#f078d8", 15, 0.5, 0.7, { dash: 3, spin: s.t }); },
  "hand.star-mic": (s) => stream(s, 6, 1.8, (p, age, r, i) => s.emit(i % 2 ? "note" : "note2", ["#ffd860", "#ff9cd8", "#9ce8ff"][i % 3]!, petAt(s, 18) + sin(age * 3 + i) * 4, 18 + p * 22, 4, swell(p), 0.8, age)),
  "pet.pixel-heart": (s) => petGlow(s, 24, "#f05890", "#ffd0e4", 8),
  "back.rocket-pack": (s) => { for (const k of s.facing === "side" ? [-9] : [-5, 5]) { s.emit("glow", "#ff8c30", k, 6, -4, 0.5, 18); flame(s, 16, EMBER, (r) => [k + (r(1) - 0.5) * 3, 11, -3], -11, 0.35, 0.6); } },
  "back.ringed-planet": (s) => { motes(s, 14, ["#ffffff", "#c8d8ff", "#ffe8b0"], 58, 48, 2.2, "twinkle"); },
  "hand.magic-lamp": (s) => { const x = petAt(s, 21); stream(s, 18, 1.9, (p, age, r) => s.emit("dot", p < 0.4 ? "#c0f0ff" : "#8c80e8", x + sin(age * 4 + r(1)) * 6 * p, 12 + p * 26, 4, (1 - p) * 0.8, 2 + p * 3, age)); },
  "back.giant-snowflake": (s) => { stream(s, 14, 2.6, (p, age, r) => s.emit("flake", "#e8f8ff", (r(1) - 0.5) * 56 + sin(age * 2) * 3, 50 - p * 48, r(2) > 0.5 ? 4 : -4, swell(p), 0.9, age)); },
  "hand.ice-axe": (s) => edge(s, { tilt: 14 }, 22, 38, "#ffffff", "#70c8ff"),
  "back.giant-sunflower": (s) => { s.emit("glow", "#ffd050", 0, 28, -7, 0.45, 62); shed(s, 9, ["petal", "petal2"], ["#ffd850", "#ffb838"], 3); },
  "hand.watering-can": (s) => { const x = petAt(s, 16); stream(s, 16, 0.8, (p, age, r) => s.emit("dot", "#a0e0ff", x + (s.facing === "back" ? -1 : 1) * (p * 6 + r(1) * 3), 15 - p * p * 14, 4, 0.9, 1, age)); },
  "back.bee-wings": (s) => shed(s, 14, ["dot", "twinkle"], ["#ffe080", "#fff8d0"], 1.8, "#a8d8f8"),
  "hand.fungus-staff": (s) => { orb(s, { tilt: 8 }, 34, "#e8ffd0", "#58c8a0"); },
  "outfit.mushroom-robe": (s) => stream(s, 14, 2.4, (p, age, r, i) => s.emit("dot", i % 2 ? "#a8ffe0" : "#ffe8b0", (r(1) - 0.5) * 36, p * 34, (r(2) - 0.5) * 18, swell(p), r(3) > 0.6 ? 2 : 1, age)),
  "back.card-fan": (s) => motes(s, 12, ["#ffffff", "#ffe08a", "#ffa8b8"], 54, 46, 2, "twinkle"),
  "hand.surprise-wand": (s) => { const x = petAt(s, 18); stream(s, 16, 1.3, (p, age, r, i) => { const a = r(1) * Math.PI; s.emit(i % 4 ? "dot" : "star", ["#ff8ca8", "#ffe070", "#8ce0ff", "#b8f090"][i % 4]!, x + cos(a) * p * 16, 20 + sin(a) * p * 16 - p * p * 10, 4, 1 - p, 1, age); }); },
  "hat.dragon-visor": (s) => { for (const k of s.facing === "side" ? [4] : [-5, 5]) s.emit("glow", "#ff5030", k, 30, 6, s.facing === "back" ? 0.1 : 0.5, 9); },
  "hand.dragon-lance": (s) => blaze(s, { tilt: 12 }, 24, 42, EMBER, 34),
  "back.sunset-cactus": (s) => { s.emit("glow", "#ff9048", 0, 24, -7, 0.5, 64); stream(s, 10, 2.4, (p, age, r) => s.emit("dot", "#ffd8a0", -30 + ((r(1) * 60 + p * 24) % 60), 3 + r(2) * 10 + sin(age * 3) * 2, 3, swell(p) * 0.7, 1, age)); },
  "pet.treasure-mimic": (s) => { petGlow(s, 13, "#ffc040", "#fff0a8", 8); },
  "back.lily-pad": (s) => stream(s, 14, 1.3, (p, age, r) => s.emit("dot", "#a8dcff", (r(1) - 0.5) * 52, 50 - p * 50, (r(2) - 0.5) * 16, 0.8, 1, age)),
  "back.speaker-stack": (s) => { for (const k of s.facing === "side" ? [-10] : [-12, 12]) for (let i = 0; i < 2; i++) { const p = (s.t * 1.5 + i / 2) % 1; for (let j = 0; j < 14; j++) { const a = (j / 14) * TAU; s.emit("dot", "#f0a0a8", petAt(s, k) + cos(a) * (4 + p * 8), 14 + sin(a) * (4 + p * 8), -4, (1 - p) * 0.8, 1); } } },
  "hand.electric-guitar": (s) => { const x = petAt(s, 17); stream(s, 5, 1.6, (p, age, r, i) => s.emit(i % 2 ? "note" : "note2", i % 3 ? "#ffd890" : "#f08098", x + sin(age * 3 + i) * 5, 18 + p * 24, 4, swell(p), 0.9, age)); if (sin(s.t * 3) > 0.6) bolt(s, floor(s.t * 8), [x - 6, 6, 4], [x + 5, 22, 4], "#f0a040", "#fff4c8", 2.4); },
  "pet.walking-amp": (s) => stream(s, 3, 1.8, (p, age, r, i) => s.emit("note", "#ffe0a0", petAt(s, -10) + sin(age * 3 + i) * 3, 14 + p * 16, 3, swell(p), 0.8, age)),
  "hand.clear-umbrella": (s) => stream(s, 16, 0.8, (p, age, r) => { const x = petAt(s, 20) + (r(1) - 0.5) * 32; s.emit("dot", "#a8dcf8", x, 34 - p * 26 - r(2) * 4, 3, 0.85 * (1 - p), p < 0.5 ? 2 : 1, age); }),
  "pet.rain-cloud": (s) => { stream(s, 14, 0.75, (p, age, r) => { const x = petAt(s, -10) + (r(1) - 0.5) * 12; s.emit("dot", "#7cc0f4", x, 28 - p * 27, 3, 0.95, p < 0.9 ? 2 : 1, age); }); const p = (s.t * 1.6) % 1; for (let i = 0; i < 12; i++) s.emit("dot", "#a8dcf8", petAt(s, -10) + cos((i / 12) * TAU) * (2 + p * 6), 1 + sin((i / 12) * TAU) * (0.6 + p * 1.6), 3, 1 - p, 1); },
  "back.bread-basket": (s) => stream(s, 9, 2, (p, age, r) => s.emit("dot", "#fff8ec", (r(1) - 0.5) * 20 + sin(age * 2.4 + r(2) * 6) * 3, 34 + p * 16, -2, (1 - p) * 0.5, 2 + p * 2, age)),
  "back.patrol-banner": (s) => stream(s, 5, 1.6, (p, age, r) => s.emit("star", "#ffe08c", petAt(s, -13) + (r(1) - 0.5) * 16, 36 + r(2) * 9 + p * 4, 2, sin(p * Math.PI), 0.7, age)),
  "back.rotor-pack": (s) => { stream(s, 16, 0.8, (p, age, r) => { const a = r(1) * TAU + age * 9; s.emit("dot", "#dcecf8", cos(a) * (12 + p * 13), 46 - p * 40, sin(a) * 8, (1 - p) * 0.6, 1, age); }); s.emit("glow", floor(s.t * 2) % 2 ? "#f04c4c" : "#ffd8a0", 0, 49, 1, 0.5, 9); },
  "hand.search-light": (s) => { const x = petAt(s, 23), k = x < 0 ? -1 : 1; s.emit("glow", "#fff0a0", x, 13, 4, 0.7, 20); for (let d = 0; d < 26; d += 2) for (const w of [-1, -0.5, 0, 0.5, 1]) s.emit("dot", "#fff4b8", x + k * d, 13 + w * (3 + d * 0.32) + sin(s.t) * d * 0.12, 4, 0.36 * (1 - d / 28), 2); },
  "pet.mini-copter": (s) => { const red = sin(s.t * 6) > 0; s.emit("glow", red ? "#f04c4c" : "#ffb060", petAt(s, -10), 28, 2, red ? 0.6 : 0.25, 13); stream(s, 7, 0.6, (p, age, r) => s.emit("dot", "#e4f0fc", petAt(s, -9) + (r(1) - 0.5) * 16, 26 - p * 12, 2, (1 - p) * 0.6, 1, age)); },
  "back.holo-map": (s) => { s.emit("glow", "#4cb4d8", 0, 28, -6, 0.3, 48); const p = (s.t * 0.4) % 1; for (let x = -16; x <= 16; x += 1.4) s.emit("dot", "#c8f8ff", x, 38 - p * 20, s.facing === "back" ? 3 : -3, 0.7 * min(1, (1 - p) * 4, p * 6), 1); const beat = (s.t * 1.2) % 1; for (const [x, y] of [[-8, 31], [11, 26]] as const) for (let i = 0; i < 12; i++) s.emit("dot", "#ff8c9c", petAt(s, x) + cos((i / 12) * TAU) * beat * 6, y + sin((i / 12) * TAU) * beat * 6, -2, 1 - beat, 1); },
  "back.swan-wings": (s) => stream(s, 12, 2.8, (p, age, r, i) => s.emit(i % 2 ? "feather" : "feather2", i % 3 ? "#ffffff" : "#b8d4fc", (r(1) - 0.5) * 54 + sin(age * 2 + i) * 3, 44 - p * 40, i % 2 ? 4 : -6, swell(p), 0.9, age)),
  "outfit.swan-gown": (s) => { ring(s, "#a8ccf8", 13 + ((s.t * 7) % 9), 0.6, 1 - ((s.t * 7) % 9) / 9); motes(s, 9, ["#ffffff", "#b8d4fc"], 28, 20, 1.8); },
  "back.peacock-train": (s) => { for (let i = 0; i < 11; i++) { const a = ((90 + (i / 5 - 1) * 100) * Math.PI) / 180, lit = max(0, sin(s.t * 3 - i * 0.6)); if (lit > 0.5 && (s.facing !== "side" || i % 2)) s.emit("twinkle", "#d8fff0", cos(a) * 26 * (s.facing === "side" ? 0.42 : 1) - (s.facing === "side" ? 7 : 0), 25 + sin(a) * 25, s.facing === "back" ? 4 : -2, lit, 1); } motes(s, 10, ["#8ce0b8", "#f4dc88"], 44, 40, 2.2); },
  "hand.court-scepter": (s) => { const x = petAt(s, 17); s.emit("glow", "#58d0a8", x, 31, 3, 0.42, 20); stream(s, 7, 1.4, (p, age, r) => s.emit("dot", "#c8f8dc", x + (r(1) - 0.5) * 16, 28 + p * 14, 4, 1 - p, 1, age)); },
  "back.stained-glass-wings": (s) => { const cs = ["#f07888", "#f8c868", "#88d8a0", "#7cb4f4", "#b890f0"]; stream(s, 20, 2.2, (p, age, r, i) => s.emit(i % 4 ? "dot" : "twinkle", cs[i % 5]!, (i % 2 ? 1 : -1) * (6 + r(1) * 22), 44 - p * 38, i % 2 ? 3 : -5, swell(p), i % 3 ? 1 : 2, age)); const k = (s.t * 0.7) % 1.6; if (k < 1) for (const w of [-1, 1]) line(s, "#ffffff", [w * (6 + k * 20), 14 + k * 14, -2], [w * (10 + k * 18), 20 + k * 22, -2], 0.7 * sin(k * Math.PI), 1); },
  "back.astrolabe": (s) => { motes(s, 12, ["#fff4c8", "#a8c0ff"], 54, 48, 2.4, "twinkle"); },
  "back.treasure-hoard": (s) => { stream(s, 10, 1.5, (p, age, r) => { const k = r(1) > 0.5 ? 1 : -1; s.emit(floor(age * 9) % 2 ? "coin" : "coin2", "#f4c848", k * (9 + p * 13) + (r(2) - 0.5) * 5, 30 + sin(p * Math.PI) * 10 - p * 30, 4, min(1, (1 - p) * 4), 0.9, age); }); stream(s, 7, 1.2, (p, age, r) => s.emit("twinkle", "#fff8c8", (r(1) - 0.5) * 32, 26 + r(2) * 14, 3, sin(p * Math.PI), 1, age)); },
  "back.scroll-wings": (s) => stream(s, 9, 2.4, (p, age, r, i) => s.emit((["rune1", "rune2", "rune3", "rune4"] as const)[i % 4]!, i % 2 ? "#ffd890" : "#f08c80", (i % 2 ? 1 : -1) * (10 + r(1) * 18), 10 + r(2) * 18 + p * 18, i % 3 ? 4 : -4, swell(p), 1, age)),
  "back.lantern-branch": (s) => { for (const [x, y] of [[-14, 30], [-6, 24], [14, 31], [8, 25], [1, 41]] as const) s.emit("glow", "#ffb458", (s.facing === "side" ? -8 + x * 0.55 : petAt(s, x)), y, -2, 0.42 + 0.1 * sin(s.t * 3 + x), 14); motes(s, 10, ["#ffe49c", "#ffc070"], 40, 44, 2.4); },
  "hand.dragonbone-greatsword": (s) => { const x = petAt(s, 18); s.emit("glow", "#f06038", x, 22, 3, 0.4, 28); flame(s, 18, EMBER, (r) => { const k = r(1); return [petAt(s, 12 + k * 11), 14 + k * 26, 4]; }, 7, 0.6, 1.2, 2); },
  "hand.hourglass-staff": (s) => { const x = petAt(s, 18); s.emit("glow", "#f0c060", x, 34, 3, 0.4, 22); for (let i = 0; i < 24; i++) { const a = s.t * 1.7 - i * 0.16; s.emit("dot", i < 4 ? "#ffffff" : "#ffdc88", x + cos(a) * 10, 34 + sin(a * 2) * 2.4, 3 + sin(a) * 5, 1 - i / 24, i < 6 ? 2 : 1); } },
  "hand.sun-shield": (s) => { const x = petAt(s, 13); s.emit("glow", "#ffb040", x, 9, 2, 0.4 + 0.1 * sin(s.t * 3), 30); for (let i = 0; i < 8; i++) { const a = s.t * 0.5 + (i / 8) * TAU, k = 13 + 2 * sin(s.t * 3 + i); s.emit("dot", "#ffe08c", x + cos(a) * k, 9 + sin(a) * k, 3, 0.9, 2); } },
  "hand.twin-moon-blade": (s) => { const x = petAt(s, 20); stream(s, 9, 1.2, (p, age, r) => s.emit("dot", r(2) > 0.5 ? "#ffffff" : "#b8c4ff", x + (r(1) - 0.5) * 12, 34 - p * 16, 4, 1 - p, r(3) > 0.6 ? 2 : 1, age)); const a = (s.t * 0.8) % 1.8; if (a < 1) for (let i = 0; i < 16; i++) { const b = 2.2 - a * 2.4 - i * 0.05; s.emit("dot", "#d8e4ff", x * 0.5 + (x < 0 ? -1 : 1) * cos(b) * 20, 16 + sin(b) * 22, 5, (1 - i / 16) * sin(a * Math.PI), 2); } },
  "pet.jewel-hermit": (s) => { stream(s, 6, 1.2, (p, age, r, i) => s.emit("twinkle", ["#e0ccff", "#c0ecff", "#c8ffe0"][i % 3]!, petAt(s, -10) + (r(1) - 0.5) * 14, 5 + r(2) * 13, 4, sin(p * Math.PI), 1, age)); stream(s, 3, 2, (p, age) => s.emit("bubble", "#b8e4f8", petAt(s, -5) + sin(age * 3) * 2, 8 + p * 20, 3, swell(p), 0.7, age)); },
  "pet.pocket-golem": (s) => { const x = petAt(s, -9); s.emit("glow", "#58d8d0", x, 9, 3, 0.4 + 0.15 * sin(s.t * 2.4), 13); for (let i = 0; i < 3; i++) { const a = s.t * 1.3 + (i / 3) * TAU; s.emit("dot", "#a8b0bc", x + cos(a) * 9, 14 + sin(s.t * 2 + i) * 2, 3 + sin(a) * 5, 1, 2); } },
  "pet.lamp-genie": (s) => stream(s, 12, 1.5, (p, age, r) => s.emit(r(3) > 0.75 ? "twinkle" : "dot", p < 0.5 ? "#c8e4ff" : "#7ca8f0", petAt(s, -9) + sin(p * 9 + r(1) * 6) * (3 + p * 5), 10 + p * 24, 2, swell(p), 1, age)),
  "outfit.starry-cat-pajama": (s) => motes(s, 12, ["#fff4b0", "#a8b4ff"], 30, 28, 2), "back.comet-tail": (s) => { const x = petAt(s, s.facing === "side" ? -11 : -13); s.emit("glow", "#f8dc80", x, 32, 1, 0.45, 16); stream(s, 10, 1.4, (p, age, r) => s.emit(r(2) > 0.7 ? "star" : "dot", "#fff0a8", x + (r(1) - 0.5) * 10 - p * 3, 32 - p * 18, 1, 1 - p, r(2) > 0.7 ? 0.7 : 1, age)); },
  "back.windup-key": (s) => stream(s, 7, 1.1, (p, age, r) => s.emit("spark", "#ffd880", (r(1) - 0.5) * 34, 24 + r(2) * 20 - p * 8, -2, 1 - p, 1, age)),
  "hand.teapot": (s) => stream(s, 7, 1.7, (p, age, r) => s.emit("dot", "#ffffff", petAt(s, 19) + sin(age * 3 + r(1) * 6) * 3, 16 + p * 14, 4, (1 - p) * 0.6, 2 + p * 2, age)),
  "pet.music-box": (s) => stream(s, 4, 2, (p, age, r, i) => s.emit(i % 2 ? "note" : "note2", "#ffe0a8", petAt(s, -14) + sin(age * 3 + i) * 4, 16 + p * 18, 3, swell(p), 0.8, age)),
  "hand.giant-wrench": (s) => stream(s, 6, 0.9, (p, age, r) => s.emit("spark", "#ffd070", petAt(s, 18) + (r(1) - 0.5) * 14 * p, 22 - p * p * 14, 4, 1 - p, 1, age)),
  "back.exhaust-pipes": (s) => { for (const k of s.facing === "side" ? [-10] : [-13, 13]) flame(s, 12, EMBER, (r) => [k + (r(1) - 0.5) * 3, 27, -3], 10, 0.45); },
  "hair.wildfire": (s) => { s.emit("glow", "#f08030", 0, 40, -2, 0.35, 30); stream(s, 12, 1.1, (p, age, r) => s.emit("dot", p < 0.5 ? "#ffd070" : "#f07038", (r(1) - 0.5) * 24, 38 + r(2) * 6 + p * 10, 2, 1 - p, 1, age)); },
  // 강호, 디저트, 표정과 풍경 상자
  "back.seven-swords": (s) => { motes(s, 14, ["#e0fff4", "#c8d8ff"], 56, 48, 2, "twinkle"); },
  "hand.azure-jian": (s) => { edge(s, { tilt: 16 }, 6, 36, "#ffffff", "#58a8f8"); },
  "outfit.sword-immortal": (s) => stream(s, 14, 2.6, (p, age, r) => s.emit("dot", "#e8f4ff", (r(1) - 0.5) * 34 + sin(age * 1.6 + r(2) * 6) * 4, 1 + r(3) * 4 + p * 4, r(2) > 0.5 ? 5 : -5, swell(p) * 0.6, 3, age)),
  "pet.white-crane": (s) => stream(s, 3, 2.6, (p, age, r, i) => s.emit(i % 2 ? "feather" : "feather2", "#ffffff", petAt(s, -23) + (r(1) - 0.5) * 12 + sin(age * 2) * 3, 26 - p * 22, 3, swell(p), 0.8, age)),
  "back.herb-cabinet": (s) => stream(s, 14, 2, (p, age, r, i) => s.emit("dot", i % 2 ? "#b8f07c" : "#d8a0f8", petAt(s, i % 2 ? -12 : 12) + (r(1) - 0.5) * 8 + sin(age * 2 + i) * 3, 24 + p * 22, i % 3 ? 3 : -3, (1 - p) * 0.8, r(2) > 0.6 ? 2 : 1, age)),
  "hat.veiled-conical": (s) => motes(s, 8, ["#d8b8f8", "#b8f07c"], 34, 34, 2.4),
  "hand.serpent-cane": (s) => { const [x, y] = hand(s, { tilt: 10 }, 5, 34); s.emit("glow", "#8ce858", x, y, 3, 0.35 + 0.1 * sin(s.t * 3), 20); stream(s, 7, 1.5, (p, age, r) => s.emit("dot", "#a8f070", x + (r(1) - 0.5) * 8 + sin(age * 4) * 2, y - p * 18, 4, 1 - p, p < 0.4 ? 2 : 1, age)); },
  "back.great-shuriken": (s) => { motes(s, 8, ["#e8f0ff"], 54, 48, 1.6, "twinkle"); },
  "hand.chain-sickle": (s) => edge(s, { tilt: 12 }, 12, 24, "#ffffff", "#8c98d8"),
  "accessory.crimson-muffler": (s) => stream(s, 9, 1.3, (p, age, r) => { const k = s.facing === "back" ? 1 : -1; s.emit("dot", p < 0.5 ? "#ff9088" : "#c03850", k * (12 + p * 20), 18 + (r(1) - 0.5) * 10 + sin(age * 5) * 2, -3, 1 - p, 1, age); }),
  "back.tiger-spirit": (s) => { stream(s, 26, 1.7, (p, age, r, i) => { const a = r(1) * TAU, k = s.facing === "side" ? 0.45 : 1; s.emit("dot", i % 3 ? "#1c1622" : "#ffb858", (cos(a) * (24 + p * 7) - (k < 1 ? 14 : 0)) * k, 30 + sin(a) * 23 + p * 9, -4, 1 - p, r(2) > 0.6 ? 2 : 1, age); }); },
  "hand.tiger-claw": (s) => { const x = petAt(s, 14), p = (s.t * 0.8) % 1.6; if (p < 0.7) for (let i = 0; i < 3; i++) for (let j = 0; j < 10; j++) { const q = p / 0.7 - j * 0.05; if (q > 0) s.emit("dot", j < 3 ? "#ffffff" : "#ffb050", x + (petAt(s, 1) * (i * 4 + q * 8 - 4)), 32 - q * 26, 5, (1 - q) * (1 - j / 10), 2); } },
  "back.eight-trigrams": (s) => { stream(s, 20, 1.8, (p, age, r) => { const a = r(1) * TAU, d = 27 + p * 6; s.emit("dot", "#a8ffe0", cos(a) * d * (s.facing === "side" ? 0.42 : 1) - (s.facing === "side" ? 7 : 0), 26 + sin(a) * d, -3, swell(p), 1, age); }); },
  "hand.feather-fan": (s) => stream(s, 14, 1.4, (p, age, r) => { const x = petAt(s, 16), k = x < 0 ? -1 : 1; s.emit(r(3) > 0.8 ? "feather" : "dot", r(3) > 0.8 ? "#ffffff" : "#b8f0e0", x + k * p * 16, 16 + (r(1) - 0.5) * 18 + sin(p * 7 + r(2) * 6) * 3, 4, swell(p), 1, age); }),
  "pet.paper-cranes": (s) => motes(s, 6, ["#fff4d8"], 50, 44, 2.6, "twinkle"),
  "back.strawberry-vine": (s) => shed(s, 9, ["petal", "petal2"], ["#ffffff", "#ffc0cc"], 3),
  "hat.whole-cake": (s) => stream(s, 7, 1.5, (p, age, r, i) => s.emit("twinkle", ["#fff0b0", "#ffb8c8", "#ffffff"][i % 3]!, (r(1) - 0.5) * 30, 40 + r(2) * 12 + p * 5, 3, sin(p * Math.PI), 0.9, age)),
  "outfit.shortcake-dress": (s) => drift(s, ["#ffc0d0", "#fff4e8"], 10, "heart"),
  "back.giant-soda": (s) => stream(s, 16, 1.5, (p, age, r) => s.emit(r(3) > 0.7 ? "bubble" : "dot", "#d8ffe8", (r(1) - 0.5) * 26 + sin(age * 4 + r(2) * 6), 24 + p * 26, s.facing === "back" ? 4 : -3, swell(p), 1, age)),
  "hand.bubble-blaster": (s) => stream(s, 9, 1.7, (p, age, r) => { const x = petAt(s, 23), k = x < 0 ? -1 : 1; s.emit("bubble", r(2) > 0.5 ? "#c8ffe4" : "#ffd0dc", x + k * p * 9 + sin(age * 4) * 2, 16 + p * 20 * r(1), 4, swell(p), 0.8 + r(3) * 0.8, age); }),
  "pet.melon-slime": (s) => stream(s, 5, 1.3, (p, age, r) => s.emit("dot", "#e8fff4", petAt(s, -23) + (r(1) - 0.5) * 10, 3 + p * 14, 3, swell(p), 1, age)),
  "hat.chocolate-top": (s) => stream(s, 6, 1.2, (p, age, r, i) => s.emit("dot", ["#f08ca0", "#8cd0f0", "#f8d860", "#90d890"][i % 4]!, (r(1) - 0.5) * 22, 50 - p * p * 20, 4, 1 - p, 2, age)),
  "hand.cocoa-whisk": (s) => { const [x, y] = hand(s, { tilt: 14 }, 0, 24); stream(s, 8, 1.4, (p, age, r) => s.emit("dot", p < 0.5 ? "#a86848" : "#e0b890", x + cos(age * 7 + r(1) * 6) * (4 + p * 5), y + p * 12, 4, 1 - p, 2, age)); },
  "accessory.bonbon-box": (s) => stream(s, 5, 1.8, (p, age, r) => s.emit("heart", r(2) > 0.5 ? "#f07c94" : "#ffc0cc", petAt(s, -6) + (r(1) - 0.5) * 14 + sin(age * 3) * 2, 12 + p * 24, 5, swell(p), 0.9, age)),
  "back.street-stall": (s) => { for (const x of s.facing === "side" ? [-9] : [-10, 10]) s.emit("glow", "#ffb050", x, 34, s.facing === "back" ? 3 : -2, 0.55 + 0.08 * sin(s.t * 6 + x), 20); stream(s, 10, 2, (p, age, r) => s.emit("dot", "#fff8ec", (r(1) - 0.5) * 24 + sin(age * 2.4 + r(2) * 6) * 3, 26 + p * 20, -2, (1 - p) * 0.5, 2 + p * 2, age)); },
  "hand.taiyaki-bag": (s) => stream(s, 7, 1.6, (p, age, r) => s.emit("dot", "#ffffff", petAt(s, 14) + sin(age * 3 + r(1) * 6) * 3, 18 + p * 16, 4, (1 - p) * 0.55, 2 + p * 2, age)),
  "pet.roasty-fish": (s) => stream(s, 5, 1.5, (p, age, r) => s.emit("dot", p < 0.5 ? "#fff4d8" : "#f0c880", petAt(s, -23) + (r(1) - 0.5) * 12, 18 + p * 12, 3, (1 - p) * 0.7, 2, age)),
  "back.milky-swirl": (s) => { const k = s.facing === "side" ? 0.42 : 1, cx = s.facing === "side" ? -7 : 0; stream(s, 22, 3, (p, age, r, i) => { const a = i * 2.4 - p * 4, d = 32 * (1 - p * 0.85); s.emit(i % 4 ? "dot" : "twinkle", ["#ffffff", "#ffe08c", "#ffd0ec", "#c8e0ff"][i % 4]!, cx + cos(a) * d * k, 27 + sin(a) * d, -3, swell(p), 1, age); }); },
  "outfit.sundae-dress": (s) => drift(s, ["#ffe08c", "#ffc0e4", "#a8d0ff"], 11, "star"),
  "hand.sugar-cone": (s) => { const [x, y] = hand(s, { tilt: 8 }, 0, 33); s.emit("glow", "#ffe070", x, y, 3, 0.4 + 0.1 * sin(s.t * 3), 16); stream(s, 6, 1.6, (p, age, r, i) => s.emit("star", ["#ffe08c", "#ffb0d8", "#a8d0ff"][i % 3]!, x + (r(1) - 0.5) * 16, y - p * 22, 4, swell(p), 0.8, age)); },
  "face.heart-eyes": (s) => { if (s.facing !== "back") stream(s, 4, 1.7, (p, age, r) => s.emit("heart", r(2) > 0.5 ? "#f0607c" : "#ffa0b4", (r(1) - 0.5) * 24 + sin(age * 3) * 2, 28 + p * 20, 5, swell(p), 0.9, age)); },
  "face.glowing-eyes": (s) => { if (s.facing === "back") return; for (const x of s.facing === "side" ? [4] : [-3, 3]) { s.emit("glow", "#48c0ff", x, 25, 6, 0.55 + 0.12 * sin(s.t * 5), 11); stream(s, 5, 0.9, (p, age, r) => s.emit("dot", p < 0.4 ? "#ffffff" : "#58c8f8", x + (x < 0 ? -1 : 1) * p * 9, 25 + p * 5 + (r(1) - 0.5) * 2, 6, 1 - p, 1, age)); } },
  "face.abyss-eyes": (s) => { if (s.facing === "back") return; for (const x of s.facing === "side" ? [4] : [-3, 3]) { s.emit("glow", "#d02048", x, 25, 6, 0.45 + 0.12 * sin(s.t * 3), 10); stream(s, 5, 1.4, (p, age, r) => s.emit("dot", p < 0.4 ? "#c02c58" : "#4c1c48", x + (r(1) - 0.5) * 3, 24 - p * 9, 6, 1 - p, 1, age)); } },
  "face.ember-eyes": (s) => { if (s.facing === "back") return; for (const x of s.facing === "side" ? [4] : [-4, 4]) { s.emit("glow", "#ff8030", x, 25, 6, 0.5, 11); stream(s, 5, 0.8, (p, age, r) => s.emit("dot", p < 0.4 ? "#ffe890" : "#f0702c", x + (x < 0 ? -1 : 1) * (1 + p * 6), 26 + p * 8 + r(1), 6, 1 - p, 1, age)); } },
  "glasses.dream-goggles": (s) => { if (s.facing === "back") return; const x = s.facing === "side" ? 5 : 0; s.emit("glow", "#8c70f0", x, 25, 6, 0.35, 18); stream(s, 6, 1.5, (p, age, r, i) => s.emit("dot", ["#58d8f0", "#f078b8", "#c0a8ff"][i % 3]!, x + (r(1) - 0.5) * 18, 26 + p * 16, 6, swell(p), i % 2 ? 1 : 2, age)); },
  "accessory.neck-headphones": (s) => stream(s, 3, 1.8, (p, age, r, i) => s.emit(i % 2 ? "note" : "note2", i % 3 ? "#ffd890" : "#f8a0a8", (i % 2 ? 1 : -1) * (12 + p * 5) + sin(age * 3) * 2, 20 + p * 20, 4, swell(p), 0.9, age)),
};

/** 이 모습에서 그릴 효과. 효과 칸의 것을 먼저, 입은 아이템의 것을 뒤에 그린다. */
export const effectsOf = (itemIds: readonly string[]): string[] => itemIds.filter((id) => id in EFFECTS || id in ITEM_EFFECTS || isPlated(id)).sort((a, b) => Number(b in EFFECTS) - Number(a in EFFECTS));
export function playEffects(ids: readonly string[], stage: Stage) { for (const id of ids) (EFFECTS[id] ?? ITEM_EFFECTS[id])?.(stage); }
