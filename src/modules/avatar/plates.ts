import type { ArtName } from "./plateArt";
import type { Facing } from "./sprite";

/**
 * 붓으로 그린 그림을 통째로 움직이는 층. 점을 찍는 효과(effects.ts)로는 굳어 보이는 것을 여기서 그린다.
 * 판(plate)은 그림 한 장을 돌리고 눕히고 접는 것이고, 띠(ribbon)는 그림을 길을 따라 휘게 붙이는 것이다.
 * 효과와 마찬가지로 시각만으로 자리를 계산하며, 의상실의 2D 화면과 광장의 3D 화면이 같은 식을 쓴다.
 * 움직임은 부드럽지만 화면에는 캐릭터와 같은 크기의 점으로 찍어, 도트 그림 옆에서 따로 놀지 않는다.
 * 좌표는 캐릭터의 점 단위다. x는 오른쪽, y는 발바닥에서 위, z는 보는 사람 쪽이다.
 */
export type V3 = readonly [x: number, y: number, z: number];
export interface Plate {
  x?: number; y: number; z: number;
  /** 돌리기 전의 너비와 높이. 음수면 뒤집는다. */
  w: number; h?: number;
  /** 제자리에서 돌린 각. 양수면 시계 반대 방향이다. */
  turn?: number;
  /** 돌린 다음 가로와 세로로 누르는 정도. 옆에서 본 원반에 쓴다. */
  sx?: number; sy?: number;
  /** 뒤로 눕힌 각. 0이면 서 있고 90도면 바닥에 놓인다. */
  lay?: number;
  /** 눕힌 다음 화면에서 기울인 각 */
  roll?: number;
  alpha?: number;
  /** 빛처럼 겹칠수록 밝아진다. */
  light?: boolean;
  /** 캐릭터를 둘러싸, 앞쪽 절반은 몸 앞에 그린다. */
  around?: boolean;
}
export interface PlateStage {
  t: number;
  facing: Facing;
  plate(art: ArtName, p: Plate): void;
  /** rows는 길을 따라 놓인 [왼쪽 끝, 오른쪽 끝]이다. 그림의 왼쪽에서 오른쪽으로 갈수록 길의 끝이다. */
  ribbon(art: ArtName, rows: readonly (readonly [V3, V3])[], alpha?: number, light?: boolean): void;
}
export type Choreography = (s: PlateStage) => void;

const { sin, cos, min, max, floor, abs, pow, PI } = Math, TAU = PI * 2;

/** 판 위의 점 (a, b)가 놓이는 자리. a와 b는 그림의 가운데에서 잰 -0.5부터 0.5까지의 값이고 b는 위가 양수다. */
export function onPlate(p: Plate, a: number, b: number): V3 {
  const { x = 0, y, z, w, h = abs(w), turn = 0, sx = 1, sy = 1 } = p, u = a * w, v = b * h;
  return settle({ x, y, z, lay: p.lay, roll: p.roll }, (u * cos(turn) - v * sin(turn)) * sx, (u * sin(turn) + v * cos(turn)) * sy);
}
/** 돌리고 누른 점을 눕히고 기울여 제자리에 놓는다. */
export function settle({ x = 0, y, z, lay = 0, roll = 0 }: Pick<Plate, "x" | "y" | "z" | "lay" | "roll">, u: number, v: number): V3 {
  const up = v * cos(lay), deep = -v * sin(lay);
  return [x + u * cos(roll) - up * sin(roll), y + u * sin(roll) + up * cos(roll), z + deep];
}

/** 도트로 찍을 때 명암의 단계 수와, 이보다 옅은 곳은 빛무리로 보는 투명도. 2D와 3D가 함께 쓴다. */
export const TONES = 7, SOLID = 0.5;
/** 이보다 옅은 가장자리는 번져 보여 찍지 않는다. */
export const FAINT = 0.2;

// ---- 움직임의 도구 ----
/** 등 뒤에 떠 있는 것이 놓이는 자리. 옆에서 보면 뒤로 물러나 좁아진다. 뒷모습에서도 캐릭터가 보이도록 늘 몸 너머에 띄운다. */
const onBack = (s: PlateStage) => (s.facing === "side" ? { x: -8, sx: 0.42, z: -9 } : { x: 0, sx: 1, z: -9 });
const spin = (s: PlateStage, art: ArtName, y: number, w: number, turn: number, more: Partial<Plate> = {}) => s.plate(art, { ...onBack(s), y, w, turn, ...more });
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const smooth = (k: number) => { const c = min(1, max(0, k)); return c * c * (3 - 2 * c); };

/** 가운데 선과 너비로 띠를 만든다. 너비는 살짝 내려다본 화면에서 길과 직각인 방향으로 벌어진다. 앞뒤로 도는 길도 끝에서 꼬이지 않는다. */
function along(path: readonly V3[], width: (k: number) => number): (readonly [V3, V3])[] {
  return path.map(([x, y, z], i) => {
    const a = path[max(0, i - 1)]!, b = path[min(path.length - 1, i + 1)]!, dx = b[0] - a[0], dy = b[1] - a[1] - (b[2] - a[2]) * 0.42, d = Math.hypot(dx, dy) || 1, w = width(i / (path.length - 1)) / 2;
    return [[x - (dy / d) * w, y + (dx / d) * w, z], [x + (dy / d) * w, y - (dx / d) * w, z]] as const;
  });
}
/** 몸 둘레의 궤도에 세워 붙인 띠. from과 to는 각이다. */
const hoop = (from: number, to: number, n: number, rx: number, rz: number, tall: number, high: (a: number, k: number) => number): (readonly [V3, V3])[] =>
  Array.from({ length: n + 1 }, (_, i) => { const k = i / n, a = lerp(from, to, k), x = cos(a) * rx, z = sin(a) * rz, y = high(a, k); return [[x, y + tall / 2, z], [x, y - tall / 2, z]] as const; });

// ---- 여러 아이템이 함께 쓰는 춤 ----
/** 몸을 감고 도는 용. 몸통은 띠, 머리는 판이다. */
const dragon = (body: ArtName, head: ArtName): Choreography => (s) => {
  const n = 40, at = (k: number): V3 => { const a = s.t * 1.15 - k * 0.165; return [cos(a) * 25, 27 + 15 * sin(a * 0.5 + s.t * 0.25) + 2.4 * sin(k * 0.5 - s.t * 2.6), sin(a) * 17]; };
  const path = Array.from({ length: n + 1 }, (_, k) => at(k));
  s.ribbon(body, along(path, (k) => 13 * min(1, 0.72 + k * 3) * pow(1 - pow(k, 2.2), 0.8) + 0.6));
  const [x, y, z] = at(-1.2), [px] = at(1), left = x < px;
  // 앞이나 뒤를 지날 때 고개가 돌아가는 동안에는 납작해지지 않게 너비를 남긴다.
  s.plate(head, { x: x + (left ? -2 : 2), y: y + 1.5 + sin(s.t * 2.6) * 0.6, z: z + 1, w: (left ? -1 : 1) * 25, h: 25, roll: (left ? -1 : 1) * 0.1 * sin(s.t * 1.7) });
};
const sigil = (art: ArtName, y = 0.6): Choreography => (s) => {
  const beat = 0.88 + 0.12 * sin(s.t * 2.4), floorOf = { y, z: 0, lay: PI / 2 };
  s.plate(art, { ...floorOf, w: 62, turn: s.t * 0.35, alpha: beat });
  s.plate("sigil-inner", { ...floorOf, y: y + 0.2, w: 33, turn: -s.t * 0.6, alpha: 0.7 * beat, light: true });
};
/** 판이 셋 겹친 천구의처럼 저마다 다른 축으로 도는 고리 */
const gimbal = (s: PlateStage, art: ArtName, y: number, w: number, phase: number, speed: number, roll: number) => {
  const { x, sx, z } = onBack(s), k = sin(s.t * speed + phase);
  s.plate(art, { x, y, z, w, sx: sx * (0.18 + 0.82 * abs(k)) * (k < 0 ? -1 : 1), roll });
};

/** 살랑이는 꼬리 하나. 밑동은 느리게, 끝은 늦게 따라와 말린다. */
function tail(s: PlateStage, art: ArtName, root: V3, angle: number, long: number, wide: number, phase: number, side: number) {
  const n = 16, path: V3[] = [root];
  let [x, y] = root, a = angle;
  for (let i = 1; i <= n; i++) {
    const k = i / n, wave = sin(s.t * 1.15 + phase - k * 2.7);
    a = angle + side * (wave * 0.62 * k + sin(s.t * 0.55 + phase * 1.7) * 0.16 + k * k * (0.55 + 0.75 * sin(s.t * 0.8 + phase - 1.9)));
    x += (cos(a) * long) / n; y += (sin(a) * long) / n;
    path.push([x, y, root[2]]);
  }
  s.ribbon(art, along(path, () => wide));
}

/** 뿌리(왼쪽 아래)를 축으로 접었다 펴는 날개 한 짝. angle은 위로 든 각이다. */
const wingAt = (s: PlateStage, art: ArtName, side: number, y: number, w: number, angle: number, z: number, more: Partial<Plate> = {}) => {
  const aside = s.facing === "side", k = aside ? 0.72 : 1, u = w * 0.42, v = w * 0.2, x = u * cos(angle) - v * sin(angle), h = u * sin(angle) + v * cos(angle);
  s.plate(art, { x: (aside ? -3 : 0) + side * (2 + x * k), y: y + h, z, w: side * w, h: w, sx: k, roll: side * angle, ...more });
};
/** 기운 궤도의 높이. 앞을 지날 때는 낮고 뒤를 지날 때는 높아서 얼굴을 가리지 않는다. */
const tilted = (a: number, y: number, lean: number) => y - sin(a) * lean;
const sides = (s: PlateStage) => (s.facing === "side" ? [-1] : [-1, 1]);
/** 몸 둘레를 나는 새. 진행 방향을 보고, 앞뒤에서 방향을 바꿀 때도 납작해지지 않는다. */
const flyer = (s: PlateStage, body: ArtName, wing: ArtName, a: number, y: number, size: number, beat: number) => {
  const x = cos(a) * 27, z = sin(a) * 16, turn = -sin(a), way = (turn < 0 ? -1 : 1) * max(0.72, abs(turn)), flap = sin(s.t * beat + a);
  s.plate(wing, { x: x - way * size * 0.1, y: y + size * (0.34 + flap * 0.16), z: z - 0.4, w: -way * size * 0.9, h: size * 0.95 * (0.55 + 0.45 * flap) || 1, alpha: 1 });
  s.plate(body, { x, y, z, w: way * size, h: size, roll: way * 0.12 * flap });
  s.plate(wing, { x: x - way * size * 0.24, y: y + size * (0.3 + flap * 0.2), z: z + 0.4, w: -way * size, h: size * (0.6 + 0.4 * flap) });
};
const fish = (s: PlateStage, art: ArtName, a: number, y: number, rx: number, rz: number, long: number, tall: number, wag: number, speed: number, n = 12) => {
  // 궤도 위에 몸을 누여 헤엄치게 하고, 꼬리로 갈수록 크게 흔든다.
  const path = Array.from({ length: n + 1 }, (_, i): V3 => { const k = i / n, b = a - (k * long) / rx, swing = sin(s.t * speed - k * 3.6) * wag * k * k; return [cos(b) * (rx + swing), y + sin(b * 2 + s.t) * 1.2, sin(b) * rz + swing * 0.7]; });
  s.ribbon(art, path.map(([x, v, z]) => [[x, v + tall / 2, z], [x, v - tall / 2, z]] as const));
};

/** 아이템 ID마다 그림을 움직이는 법. 여기 있는 등 장식은 점으로 그린 그림이 따로 없다. */
export const PLATES: Readonly<Record<string, Choreography>> = {
  // ---- 통째로 도는 것 ----
  "back.milky-swirl": (s) => { spin(s, "milky", 27, 62, -s.t * 0.7); spin(s, "milky-core", 27, 26, -s.t * 1.5, { light: true, alpha: 0.4 }); },
  "effect.galaxy": (s) => { const p = { y: 29, z: -10, sy: 0.66, roll: 0.3 }; s.plate("galaxy", { ...p, w: 66, turn: s.t * 0.55 }); s.plate("galaxy-stars", { ...p, w: 62, turn: s.t * 0.95, light: true, alpha: 0.75 + 0.2 * sin(s.t * 3) }); },
  "effect.black-hole": (s) => {
    const at = { y: 37, z: -10 };
    s.plate("accretion", { ...at, w: 40, turn: s.t * 1.1, alpha: 0.85 });
    s.plate("black-disc", { ...at, z: -9.5, w: 30 });
    s.plate("accretion", { ...at, z: -9, w: 66, sy: 0.4, roll: 0.3, turn: s.t * 0.9 });
  },
  "effect.rose-sigil": sigil("sigil-rose"),
  "effect.moon-sigil": sigil("sigil-moon"),
  "effect.sun-sigil": sigil("sigil-sun"),
  "back.eight-trigrams": (s) => { spin(s, "trigrams", 26, 58, -s.t * 0.35); spin(s, "taiji", 26, 25, s.t * 0.9); },
  "back.sun-wheel": (s) => { spin(s, "sun-rays", 28, 62, -s.t * 0.28); spin(s, "sun-wheel", 28, 44, s.t * 0.5); },
  "back.great-shuriken": (s) => {
    // 천천히 돌다가 이따금 바람을 가르며 빠르게 돈다.
    const u = (s.t % 4) / 4, burst = smooth((u - 0.55) / 0.35), turn = -(floor(s.t / 4) + u * 0.25 + burst * 1.75) * PI;
    // 등에 멘 것이라 뒤에서 보면 몸을 가린다. 캐릭터가 보이도록 조금 작게 그린다.
    const behind = s.facing === "back", w = behind ? 46 : 60, at = behind ? { z: 9 } : {};
    if (burst > 0.03 && burst < 0.97) for (const k of [1, 2, 3]) spin(s, "shuriken", 25, w, turn + k * 0.16, { ...at, alpha: 0.24 / k });
    spin(s, "shuriken", 25, w, turn, at);
  },
  "back.solar-eclipse": (s) => { spin(s, "corona", 30, 66 + 2 * sin(s.t * 2), s.t * 0.16); spin(s, "corona", 30, 58, -s.t * 0.27); spin(s, "eclipse", 30, 39, 0); },
  "back.giant-snowflake": (s) => { spin(s, "snowflake", 27, 60, s.t * 0.25); spin(s, "snowflake", 27, 27, -s.t * 0.5, { light: true, alpha: 0.55 }); },
  "back.astrolabe": (s) => { spin(s, "astro-frame", 27, 60, s.t * 0.12); gimbal(s, "astro-ring", 27, 48, 0, 0.9, 0.4); gimbal(s, "astro-ring", 27, 40, 2, -1.2, -0.7); spin(s, "astro-globe", 27, 21, s.t * 0.6); },
  "effect.clock-of-ages": (s) => {
    const tick = floor(s.t) + smooth((s.t % 1) * 5), at = { y: 29, z: -10 };
    s.plate("clock", { ...at, w: 60 }); s.plate("gear", { ...at, z: -9.8, w: 23, turn: s.t * 0.5, alpha: 0.9 });
    s.plate("clock-hand", { ...at, z: -9.4, w: 58, turn: -(tick / 60) * TAU * 5 }); s.plate("clock-hand", { ...at, z: -9.5, w: 40, turn: -(s.t / 60) * TAU * 0.8 - 1 });
  },
  "back.pocket-watch": (s) => { spin(s, "pocket-watch", 28, 62, sin(s.t * 1.3) * 0.08); const p = { y: 25.5, w: 38 }; spin(s, "clock-hand", p.y, p.w, s.t * 1.8); spin(s, "clock-hand", p.y, p.w * 0.68, s.t * 0.3 + 1); },
  "back.ringed-planet": (s) => { const { x, z, sx } = onBack(s), w = 66 * (0.55 + sx * 0.45), p = { x, y: 31, z, roll: 0.36 }; s.plate("planet-ring", { ...p, w, sy: 0.36, turn: s.t * 0.4 }); s.plate("planet", { ...p, z: z + 0.5, w: 38, roll: 0.36 + 0.03 * sin(s.t) }); s.plate("planet-ring-front", { ...p, z: z + 1, w, sy: 0.36 }); },
  "back.lotus-throne": (s) => { const b = sin(s.t * 1.3); spin(s, "lotus", 27, 62 + 2 * b, s.t * 0.12); spin(s, "lotus", 27, 47 - 2 * b, -s.t * 0.18 + 0.2); spin(s, "lotus-core", 27, 25, s.t * 0.3, { light: true }); },
  // ---- 달 ----
  "back.osmanthus-moon": (s) => { spin(s, "rabbit-moon", 29, 56, 0.05 * sin(s.t * 0.5)); clouds(s, "cloud", 0.8); },
  "back.haunted-moon": (s) => { spin(s, "haunted-moon", 29, 56, 0.04 * sin(s.t * 0.7)); clouds(s, "dark-cloud", 0.85); },
  "back.crescent-moon": (s) => { spin(s, "crescent", 28, 60, 0.1 * sin(s.t * 0.8)); clouds(s, "cloud", 0.6); },
  // ---- 먹그림 ----
  "back.tiger-spirit": (s) => {
    const p = onBack(s), breath = sin(s.t * 1.5), narrow = s.facing === "side" ? 0.62 : 1;
    for (const [i, k] of [-1, 1].entries()) s.plate("ink-smoke", { ...p, x: p.x + k * 11 * p.sx, y: 28 + 2 * sin(s.t * 0.9 + i * 2), z: p.z - 0.6, w: k * 58, turn: k * (s.t * 0.22 + i), alpha: 0.75 });
    s.plate("tiger", { ...p, sx: narrow, y: 34 + breath * 0.7, w: 57 + breath * 1.6, h: 57 + breath * 1.1, turn: 0.025 * sin(s.t * 0.8) });
    s.plate("tiger-eyes", { ...p, sx: narrow, y: 34 + breath * 0.7, z: p.z + 0.4, w: 57 + breath * 1.6, h: 57 + breath * 1.1, turn: 0.025 * sin(s.t * 0.8), light: true, alpha: 0.32 + 0.3 * sin(s.t * 2.2) });
  },
  "effect.ink-brush": (s) => {
    // 붓이 지나간 자리에 먹이 굵게 번졌다 마른다.
    for (let b = 0; b < 3; b++) { const head = s.t * (1.25 + b * 0.12) + (b * TAU) / 3; s.ribbon("ink-stroke", hoop(head, head - 2.9, 22, 24 + b, 15, 13, (a) => 12 + b * 12 + sin(a + b) * 5), 0.96); }
  },
  "effect.azure-dragon": dragon("azure-body", "azure-head"),
  "effect.golden-dragon": dragon("golden-body", "golden-head"),
  // ---- 살아 움직이는 것 ----
  "back.fox-tails": (s) => {
    const { z } = onBack(s), aside = s.facing === "side";
    s.plate("fox-eyes", { x: aside ? -10 : 0, y: 53 + sin(s.t * 0.7), z: z - 1, w: 34, sx: aside ? 0.6 : 1, sy: 0.35 + 0.65 * smooth(sin(s.t * 0.55) * 2), alpha: smooth(sin(s.t * 0.55) * 1.8 + 0.2) });
    // 바깥 꼬리부터 겹쳐 가운데가 앞에 온다.
    for (const [i, deg] of [8, 34, 64].entries()) for (const side of aside ? [1] : [-1, 1]) {
      const a = (deg * PI) / 180, phase = i * 1.35 + (side < 0 ? 0.6 : 0);
      if (aside) for (const twin of [0, 1]) tail(s, "fox-tail", [-4, 13, z + i * 0.2 + twin * 0.1], PI - a - twin * 0.36, 33 - twin * 3, 14, phase + twin * 1.1, -1);
      else tail(s, "fox-tail", [side * 1.5, 13, z + i * 0.2], side > 0 ? a : PI - a, 34.5 - i * 0.5, 15, phase, side);
    }
  },
  "effect.koi": (s) => { for (const [i, art] of (["koi-red", "koi-gold", "koi-ink"] as const).entries()) fish(s, art, s.t * 0.95 + (i / 3) * TAU, 12 + i * 12 + 3 * sin(s.t * 1.6 + i * 2), 26, 15, 29, 19, 3.4, 5.2); },
  "effect.sky-whale": (s) => {
    // 머리 위를 느리게 오가고, 끝에 닿으면 몸을 돌린다.
    const go = cos(s.t * 0.45), way = -(go < 0 ? -1 : 1) * max(0.3, min(1, abs(go) * 1.8)), x = 9 * sin(s.t * 0.45), n = 14;
    s.ribbon("whale", Array.from({ length: n + 1 }, (_, i) => { const k = i / n, y = 50 + 2.5 * sin(s.t * 1.1) + sin(s.t * 2.2 - k * 3) * (0.6 + k * k * 4), u = x + (k - 0.5) * 48 * way; return [[u, y + 13, -8], [u, y - 13, -8]] as const; }));
  },
  "effect.phoenix": (s) => {
    const beat = sin(s.t * 3), y = 33 + beat * 1.2, z = -10;
    for (const [i, side] of [-1, 1, 0].entries()) { const path = Array.from({ length: 13 }, (_, j): V3 => { const k = j / 12; return [side * (2 + k * k * 15) + sin(s.t * 2.4 - k * 3.4 + i) * 3.4 * k, y - 4 - k * (side ? 30 : 33), z]; }); s.ribbon("phoenix-tail", along(path, () => 9)); }
    for (const side of [-1, 1]) s.plate("phoenix-wing", { x: side * (2 + 16 * cos(beat * 0.3)), y: y + 9 + beat * 5, z: z + 0.3, w: side * 37, h: 37, sx: 0.9 + 0.1 * cos(beat), roll: side * beat * 0.24 });
    s.plate("phoenix-body", { y: y + 7, z: z + 0.6, w: 35, turn: 0.04 * sin(s.t * 1.5) });
  },
  "effect.light-wings": (s) => { const flap = sin(s.t * 1.8), z = s.facing === "back" ? 8 : -9; for (const side of s.facing === "side" ? [-1] : [-1, 1]) for (const [i, k] of [1, 0.8].entries()) s.plate("light-wing", { x: side * (17 * k + 1) * (0.94 + 0.06 * flap), y: 32 - i * 7, z: z + i * 0.3, w: side * 40 * k, h: 44 * k, sx: 0.9 + 0.1 * flap, roll: side * (flap * 0.1 - i * 0.5), alpha: 0.95 - i * 0.15 }); s.plate("light-halo", { y: 49 + sin(s.t * 2), z: 0, w: 22, lay: 1.2, turn: s.t * 0.6, around: true }); },
  // ---- 몸 둘레를 도는 것 ----
  "back.scroll-wings": (s) => {
    // 펼친 두루마리들이 높이를 달리해 몸 둘레를 맴돈다.
    for (let i = 0; i < 5; i++) { const a = s.t * 0.75 + (i / 5) * TAU, open = 0.46 + 0.07 * sin(s.t * 1.4 + i * 2), high = 24 + 10 * sin(i * 2.4) + 2 * sin(s.t * 1.2 + i); s.ribbon(i % 2 ? "scroll-red" : "scroll", hoop(a + open, a - open, 10, 27, 17, 15, (_, k) => high + sin(k * 4 + s.t * 2 + i) * 0.7)); }
  },
  "effect.water-ring": (s) => { for (const b of [0, 1]) { const a = s.t * (b ? -1.3 : 1.6); s.ribbon("water", hoop(a, a + TAU * 0.96, 34, 23 + b * 2, 15 + b, 11, (q) => 13 + b * 15 + cos(q) * (b ? 6 : -5) + sin(q * 3 + s.t * 3) * 1.3), 0.95); } },
  "effect.gale": (s) => { for (let i = 0; i < 5; i++) { const a = s.t * (2.7 - i * 0.18) + i * 2.1; s.ribbon("wind", hoop(a, a - 2.6, 18, 15 + i * 2.6, 11 + i * 1.4, 8, (q, k) => 4 + i * 9.5 + sin(q) * 1.6 - k * 3), 0.9, true); } },
  "effect.spirit-swords": (s) => { for (let i = 0; i < 9; i++) { const a = s.t * 0.55 + (i / 9) * TAU, x = cos(a) * 28, z = sin(a) * 17; s.plate("spirit-sword", { x, y: 28 + 3 * sin(s.t * 1.8 + i * 1.4), z, w: 32, sx: 0.55 + 0.45 * abs(sin(a)), roll: -cos(a) * 0.16 }); } },
  "back.seven-swords": (s) => { const p = onBack(s), fan = sin(s.t * 0.9) * 0.06; for (let i = 0; i < 7; i++) { const a = PI / 2 + (i - 3) * (0.5 + fan), out = 19 + 1.5 * sin(s.t * 1.6 + i); s.plate(i % 2 ? "sword-silver" : "sword-jade", { ...p, x: p.x + cos(a) * out * p.sx, y: 25 + sin(a) * out, w: 32, turn: a - PI / 2 }); } },
  "back.aurora-ribbon": (s) => { const { z } = onBack(s), k = s.facing === "side" ? 0.45 : 1; for (const b of [1, 0]) { const path = Array.from({ length: 27 }, (_, i): V3 => { const u = i / 26 - 0.5; return [u * 64 * k - (k < 1 ? 8 : 0), 25 + b * 5 + abs(u) * abs(u) * 62 + sin(u * 9 + s.t * 1.7 + b * 1.5) * 4, z - b * 0.3]; }); s.ribbon("silk", along(path, (q) => (13 + 3 * sin(q * 9 + s.t * 1.3)) * (1 - pow(abs(q * 2 - 1), 3) * 0.94)), 0.95 - b * 0.3); } },
  "effect.aurora": (s) => { for (const b of [2, 1, 0]) s.ribbon("aurora", Array.from({ length: 25 }, (_, i) => { const u = i / 24, x = (u - 0.5) * 68, sway = sin(u * 6 + s.t * 0.9 + b * 2.1), tall = 22 + 8 * sin(u * 9 - s.t * 1.2 + b), low = 25 + b * 6 + sway * 5; return [[x + sway * 3, low + tall, -11 - b], [x, low, -11 - b]] as const; }), 0.85 - b * 0.16, true); },
  "effect.heaven": (s) => { for (let i = 0; i < 5; i++) s.plate("beam", { x: (i - 2) * 7, y: 32, z: -11, w: 18 + (i % 2) * 6, h: 66, roll: (i - 2) * -0.07 + 0.03 * sin(s.t * 0.6 + i), alpha: 0.6 + 0.35 * sin(s.t * 1.1 + i * 2.3), light: true }); s.plate("light-halo", { y: 0.6, z: 0, w: 48, lay: PI / 2, turn: s.t * 0.3, alpha: 0.9 }); },
  // ---- 신화 등급 ----
  "back.lunar-throne": (s) => {
    const p = onBack(s), k = s.facing === "side" ? 0.5 : 1, breath = sin(s.t * 1.1);
    s.plate("lunar-ring", { ...p, y: 34, w: 63 + breath, turn: s.t * 0.22 }); s.plate("empress-moon", { ...p, y: 34, z: p.z + 0.2, w: 45, turn: 0.04 * sin(s.t * 0.5) });
    // 어깨에서 흘러내려 바람을 타는 천의
    for (const side of sides(s)) for (const [i, y] of [30, 24].entries()) { const path = Array.from({ length: 19 }, (_, j): V3 => { const q = j / 18, wave = sin(s.t * 1.5 - q * 5 + i * 1.6 + side); return [p.x + side * k * (5 + 25 * sin(q * 1.9) - i * 3) + wave * q * 2, y + 15 * sin(q * PI) * (1 - i * 0.7) - q * q * (24 - i * 6) + wave * 2.4 * q, p.z + 0.5 + i * 0.1]; }); s.ribbon("moon-silk", along(path, (q) => 8.5 * (1 - pow(q, 4) * 0.75))); }
  },
  "effect.moon-court": (s) => {
    s.plate("lunar-ring", { y: 0.6, z: 0, lay: PI / 2, w: 60, turn: s.t * 0.4, alpha: 0.95 });
    for (let i = 0; i < 8; i++) { const a = s.t * 0.8 + (i / 8) * TAU, size = 11 + 3 * sin(i * 0.8 + s.t); s.plate("moon-pearl", { x: cos(a) * 28, y: tilted(a, 26, 17) + 2 * sin(s.t * 2 + i), z: sin(a) * 17, w: size }); }
    const a = -s.t * 1.1; s.ribbon("moon-silk", hoop(a, a + 4.2, 26, 25, 15, 6, (q) => tilted(q, 21, 15)), 0.95);
  },
  "back.solar-wings": (s) => {
    const p = onBack(s), flap = sin(s.t * 1.7), z = s.facing === "back" ? 8 : -9, k = s.facing === "side" ? 0.5 : 1;
    s.plate("sun-crest", { ...p, y: 45, z: -10, w: 38 + 2 * sin(s.t * 2.4), turn: s.t * 0.3 });
    for (const [i, side] of (s.facing === "side" ? [-1, -0.4] : [-1, 1, -0.4, 0.4]).entries()) { const path = Array.from({ length: 15 }, (_, j): V3 => { const q = j / 14; return [p.x + side * k * (3 + 19 * pow(q, 1.3)) + sin(s.t * 1.8 - q * 3.4 + i) * 3 * q, 22 - q * 21 + sin(s.t * 1.3 + i) * q * 2, z - 0.6]; }); s.ribbon("sun-plume", along(path, () => 10)); }
    for (const side of sides(s)) { wingAt(s, "sun-wing", side, 19, 31, -0.62 + flap * 0.1, z - 0.3); wingAt(s, "sun-wing", side, 24, 43, 0.02 + flap * 0.16, z); }
  },
  "effect.firebirds": (s) => {
    for (const i of [0, 1]) { const a = s.t * 1.4 + i * PI, high = (q: number) => tilted(q, 27, 19); const path = Array.from({ length: 13 }, (_, j): V3 => { const q = a - 0.3 - j * 0.1; return [cos(q) * 27, high(q) - 1 + sin(j * 0.7 - s.t * 6) * 0.9, sin(q) * 16]; }); s.ribbon("blue-flame", along(path, () => 10), 1, true); flyer(s, "firebird", "blue-wing", a, high(a), 23, 8); }
  },
  "back.abyss-jelly": (s) => {
    const p = onBack(s), k = s.facing === "side" ? 0.55 : 1, pulse = sin(s.t * 1.9), y = 39 + pulse * 1.4;
    for (let i = 0; i < 7; i++) { const u = (i - 3) / 3, path = Array.from({ length: 17 }, (_, j): V3 => { const q = j / 16; return [p.x + k * u * (17 + 11 * q - pulse * 2 * q) + sin(s.t * 1.7 - q * 4.6 + i * 1.3) * 4.4 * q, y - 2 - q * (34 - abs(u) * 6), p.z - 0.2 - (i % 2) * 0.2]; }); s.ribbon("jelly-arm", along(path, () => (i % 2 ? 6.5 : 8.5))); }
    s.plate("jelly-bell", { ...p, y: y + 7, z: p.z + 0.3, w: 53 - pulse * 3, h: 36 + pulse * 3, turn: 0.04 * sin(s.t * 0.9) });
  },
  "effect.deep-shoal": (s) => {
    for (let i = 0; i < 9; i++) { const ring = i % 3, a = s.t * (1.15 + ring * 0.16) + (i / 9) * TAU + ring * 0.5; fish(s, "glow-fish", a, (ring < 2 ? tilted(a, 15 + ring * 13, 8 + ring * 8) : 50) + 2 * sin(s.t * 1.4 + i), 25 + ring * 1.6, 15 + ring, 12.5, 8.4, 1.5, 9, 6); }
    for (const b of [0, 1]) { const a = s.t * (b ? -1 : 1.2) + b * 2; s.ribbon("water", hoop(a, a + 3.6, 18, 24, 15, 8, (q) => (b ? tilted(q, 30, 24) : 5) + sin(q * 2 + s.t * 2) * 1.6), 0.9); }
  },
  "back.blossom-wings": (s) => {
    const z = s.facing === "back" ? 8 : -9;
    for (const side of sides(s)) for (const [i, [angle, w]] of ([[-0.95, 29], [0.5, 36], [-0.24, 40]] as const).entries()) wingAt(s, "blossom-bough", side, 19 + (i === 1 ? 5 : 2), w, angle + sin(s.t * 1.1 + i * 1.4) * 0.06, z - 0.6 + i * 0.3);
  },
  "effect.thousand-spring": (s) => {
    const open = 0.5 + 0.5 * sin(s.t * 0.9); s.plate("great-blossom", { y: 0.6, z: 0, lay: PI / 2, w: 58 + 6 * open, turn: s.t * 0.3 }); s.plate("great-blossom", { y: 1, z: 0, lay: PI / 2, w: 30 + 5 * open, turn: -s.t * 0.5 });
    for (const b of [0, 1]) { const a = s.t * 0.85 + b * PI; s.ribbon("garland", hoop(a, a - 2.9, 26, 27, 16, 10, (q) => tilted(q, 24, 17) + sin(q * 3 + s.t * 1.4) * 1.5)); }
  },
  "back.rose-wings": (s) => {
    const p = onBack(s), flap = sin(s.t * 1.4), z = s.facing === "back" ? 8 : -9;
    s.plate("great-rose", { ...p, y: 41, z: -10, w: 39 + 1.6 * sin(s.t * 2), turn: 0.16 * sin(s.t * 0.5) });
    for (const side of sides(s)) { wingAt(s, "rose-wing", side, 17, 30, -0.55 + flap * 0.08, z - 0.3); wingAt(s, "rose-wing", side, 21, 40, 0 + flap * 0.15, z); }
  },
  "effect.raven-court": (s) => {
    for (const b of [0, 1]) { const a = s.t * 0.5 + b * PI; s.ribbon("thorn-vine", hoop(a, a + 2.7, 28, 27, 15, 9.5, (q) => tilted(q, 23, 16) + sin(q * 2.2 + s.t) * 1.2)); }
    for (let i = 0; i < 3; i++) { const a = s.t * 1.25 + (i / 3) * TAU; flyer(s, "raven", "raven-wing", a, tilted(a, 30, 21) + 3 * sin(i * 2.1 + s.t), 19, 9 + i); }
  },
  "back.astral-wings": (s) => {
    const p = onBack(s), flap = sin(s.t * 1.3), z = s.facing === "back" ? 8 : -9;
    s.plate("star-compass", { ...p, y: 41, z: -10, w: 43, turn: -s.t * 0.35 });
    for (const side of sides(s)) { wingAt(s, "star-wing", side, 16, 29, -0.75 + flap * 0.07, z - 0.4); wingAt(s, "star-wing", side, 20, 37, -0.3 + flap * 0.1, z - 0.2); wingAt(s, "star-wing", side, 24, 44, 0.14 + flap * 0.14, z); }
  },
  "effect.star-system": (s) => {
    for (const [i, art, rx, y, size, speed] of [[0, "tiny-world", 27, 30, 15, 0.9], [1, "ember-world", 23, 13, 12, -1.3], [2, "planet", 29, 46, 13, 0.7]] as const) { const a = s.t * speed + i * 2.2, x = cos(a) * rx, z = sin(a) * rx * 0.6, v = tilted(a, y * 0.5 + 14, 17); s.plate(art, { x, y: v, z, w: size, turn: 0.2 }); if (i === 2) s.plate("planet-ring", { x, y: v, z: z + 0.2, w: 21, sy: 0.34, roll: 0.36 }); }
    for (const b of [0, 1]) { const a = s.t * (1.9 + b * 0.3) + b * 2.6; s.ribbon("comet", hoop(a, a - 2, 18, 28 - b * 4, 17 - b * 2, 7, (q) => tilted(q, 24, b ? 20 : 15)), 1, true); }
    s.plate("star-compass", { y: 0.6, z: 0, lay: PI / 2, w: 56, turn: s.t * 0.3 });
  },
  "back.great-wave": (s) => {
    const p = onBack(s), swell = sin(s.t * 1.2);
    s.plate("wave-back", { ...p, x: p.x + 3 * sin(s.t * 0.8) * p.sx, y: 25 + swell, z: p.z - 0.4, w: -60, h: 56, alpha: 0.9 });
    s.plate("wave", { ...p, y: 28 + swell * 1.5, w: 64, h: 60 + swell * 2, turn: -0.03 + 0.04 * sin(s.t * 1.2 - 0.8) });
  },
};
function clouds(s: PlateStage, art: ArtName, alpha: number) { const p = onBack(s); for (const [i, y] of [15, 40, 26].entries()) { const u = ((s.t * (0.05 + i * 0.012) + i * 0.37) % 1) * (i % 2 ? -1 : 1) + (i % 2 ? 1 : 0); s.plate(art, { ...p, x: p.x + (u - 0.5) * 52 * p.sx, y, z: p.z + 0.4, w: 27 - i * 2, alpha: alpha * min(1, u * 5, (1 - u) * 5) }); } }

export const isPlated = (id: string) => id in PLATES;
export function playPlates(ids: readonly string[], stage: PlateStage) { for (const id of ids) PLATES[id]?.(stage); }
