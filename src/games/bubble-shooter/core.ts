import { nextRandom, seedState } from "../sdk/rng";
import type { GameCore } from "../sdk/types";

export const COLS = 10;
/** 이 줄까지 방울이 내려오면 끝난다. */
export const MAX_ROWS = 12;
export const RADIUS = 8;
export const ROW_H = 14;
export const WIDTH = COLS * 16 + 8;
export const SHOOTER = { x: WIDTH / 2, y: MAX_ROWS * ROW_H + 26 } as const;
export const COLORS = 5;
export const MISSES_PER_ROW = 5;
const START_ROWS = 5;

export interface BubbleState {
  rng: number;
  /** 줄마다 색 번호. 0은 빈칸. */
  rows: number[][];
  /** 0이면 짝수 줄이, 1이면 홀수 줄이 왼쪽 벽에 붙는다. 새 줄이 내려올 때마다 바뀐다. */
  shift: 0 | 1;
  current: number;
  next: number;
  misses: number;
  shots: number;
  score: number;
}
/** 쏘는 방향. 삼각함수는 브라우저마다 결과가 조금 다를 수 있어 각도 대신 정수 벡터를 쓴다. */
export interface Aim { dx: number; dy: number }
type Field = Pick<BubbleState, "rows" | "shift">;

export const centerOf = (row: number, col: number, shift: number) => ({ x: RADIUS + col * 16 + ((row + shift) % 2) * 8, y: RADIUS + row * ROW_H });
const cell = (rows: readonly number[][], r: number, c: number) => rows[r]?.[c] ?? 0;

function around(r: number, c: number, shift: number): (readonly [number, number])[] {
  const d = (r + shift) % 2;
  return ([[r, c - 1], [r, c + 1], [r - 1, c - 1 + d], [r - 1, c + d], [r + 1, c - 1 + d], [r + 1, c + d]] as const).filter(([y, x]) => y >= 0 && x >= 0 && x < COLS);
}

/** 방울이 날아가는 길과 붙는 자리. */
export function trace({ rows, shift }: Field, { dx, dy }: Aim) {
  const length = Math.sqrt(dx * dx + dy * dy), step = 3;
  let x: number = SHOOTER.x, y: number = SHOOTER.y, vx = (dx / length) * step;
  const vy = (dy / length) * step, path = [{ x, y }];
  const touches = () => y <= RADIUS || rows.some((row, r) => row.some((color, c) => {
    if (!color) return false;
    const b = centerOf(r, c, shift);
    return (b.x - x) ** 2 + (b.y - y) ** 2 < 14 * 14;
  }));
  while (!touches()) {
    x += vx;
    y -= vy;
    if (x < RADIUS) { x = 2 * RADIUS - x; vx = -vx; }
    if (x > WIDTH - RADIUS) { x = 2 * (WIDTH - RADIUS) - x; vx = -vx; }
    path.push({ x, y });
  }
  let best = { row: 0, col: 0 }, nearest = Infinity;
  for (let r = 0; r <= rows.length; r++) for (let c = 0; c < COLS; c++) {
    if (cell(rows, r, c) || (r > 0 && !around(r, c, shift).some(([y2, x2]) => cell(rows, y2, x2)))) continue;
    const b = centerOf(r, c, shift), d = (b.x - x) ** 2 + (b.y - y) ** 2;
    if (d < nearest) { nearest = d; best = { row: r, col: c }; }
  }
  return { path, ...best };
}

function spread(rows: readonly number[][], shift: number, from: readonly (readonly [number, number])[], accept: (color: number) => boolean) {
  const seen = new Set(from.map(([r, c]) => r * COLS + c)), queue = [...from];
  while (queue.length) {
    const [r, c] = queue.pop()!;
    for (const [y, x] of around(r, c, shift)) {
      const key = y * COLS + x, color = cell(rows, y, x);
      if (!color || seen.has(key) || !accept(color)) continue;
      seen.add(key);
      queue.push([y, x]);
    }
  }
  return seen;
}

const trim = (rows: number[][]) => {
  while (rows.length && rows.at(-1)!.every((c) => !c)) rows.pop();
  return rows;
};

function draw(rng: number, choices?: readonly number[]) {
  const r = nextRandom(rng);
  return { rng: r.state, color: choices?.length ? choices[Math.floor(r.value * choices.length)]! : 1 + Math.floor(r.value * COLORS) };
}
function newRows(count: number, rng: number) {
  const rows = Array.from({ length: count }, () => Array.from({ length: COLS }, () => {
    const d = draw(rng);
    rng = d.rng;
    return d.color;
  }));
  return { rows, rng };
}

export const bubbleCore: GameCore<BubbleState, Aim> = {
  rulesetVersion: 1,
  init(seed) {
    const field = newRows(START_ROWS, seedState(seed)), a = draw(field.rng), b = draw(a.rng);
    return { rows: field.rows, rng: b.rng, shift: 0, current: a.color, next: b.color, misses: 0, shots: 0, score: 0 };
  },
  parseInput(raw) {
    const { dx, dy } = (raw ?? {}) as Partial<Aim>;
    if (!Number.isSafeInteger(dx) || !Number.isSafeInteger(dy) || Math.abs(dx!) > 1000 || dy! < 100 || dy! > 1000) throw new Error("쏠 수 없는 방향");
    return { dx: dx!, dy: dy! };
  },
  apply(state, aim) {
    const { row, col } = trace(state, aim);
    let rows = state.rows.map((r) => [...r]), { shift, misses, score, rng } = state;
    if (row === rows.length) rows.push(Array<number>(COLS).fill(0));
    rows[row]![col] = state.current;
    const group = spread(rows, shift, [[row, col]], (color) => color === state.current);
    if (group.size >= 3) {
      for (const key of group) rows[Math.floor(key / COLS)]![key % COLS] = 0;
      // 천장에서 이어지지 않는 방울은 떨어진다.
      const roots = (rows[0] ?? []).flatMap((color, c) => (color ? [[0, c] as const] : []));
      const held = spread(rows, shift, roots, () => true);
      let dropped = 0;
      rows = rows.map((r, y) => r.map((color, x) => {
        if (!color || held.has(y * COLS + x)) return color;
        dropped++;
        return 0;
      }));
      score += group.size * 10 + dropped * 20;
      trim(rows);
    } else if (++misses >= MISSES_PER_ROW) {
      const fresh = newRows(1, rng);
      rows = [...fresh.rows, ...rows];
      rng = fresh.rng;
      shift = shift ? 0 : 1;
      misses = 0;
    }
    if (!rows.length) {
      const fresh = newRows(START_ROWS, rng);
      rows = fresh.rows;
      rng = fresh.rng;
      score += 500;
      misses = 0;
    }
    // 판에 남은 색만 내보내 끝까지 터뜨릴 수 있게 한다.
    const drawn = draw(rng, [...new Set(rows.flat())].filter(Boolean).sort((a, b) => a - b));
    return { rows, shift, misses, score, rng: drawn.rng, current: state.next, next: drawn.color, shots: state.shots + 1 };
  },
  result: ({ rows, score }) => ({ over: rows.length > MAX_ROWS, score, failed: rows.length > MAX_ROWS && !score }),
  minDurationMs: ({ shots }) => shots * 150,
};
