import { isTurn, other, type Mind, type Rules, type Side } from "./types";

/**
 * 알까기. 판의 한 변은 1000이고 돌의 가운데가 밖으로 나가면 떨어진다.
 * 서버와 화면이 같은 결과를 내도록 더하기, 곱하기, 제곱근만 쓰고 자리는 정수로 맞춘다(삼각함수는 브라우저마다 조금 다르다).
 */
export const BOARD = 1000, RADIUS = 38, EACH = 6, PULL_MAX = 1000, PULL_MIN = 60;
const SPEED = 0.02, FRICTION = 0.17, BOUNCE = 0.94, SUB = 4, MAX_SHOTS = 120;
export type Spot = readonly [x: number, y: number] | null;
export interface AlkkagiMove { stone: number; /** 돌이 나아갈 방향과 세기 */ dx: number; dy: number }
export interface AlkkagiState { /** 앞의 여섯은 흑, 뒤의 여섯은 백. 떨어졌으면 null */ stones: Spot[]; turn: Side; shots: number; last: AlkkagiMove | null }
export const sideOf = (stone: number): Side => (stone < EACH ? 0 : 1);
export const leftOf = (stones: readonly Spot[], side: Side) => stones.filter((s, i) => s && sideOf(i) === side).length;

/** 튕긴 뒤 모두 멈출 때까지. watch는 1/60초마다의 모습을 받는다. */
export function flick(start: readonly Spot[], { stone, dx, dy }: AlkkagiMove, watch?: (stones: Spot[]) => void): Spot[] {
  const p = start.map((s) => (s ? { x: s[0], y: s[1], vx: 0, vy: 0 } : null)), first = p[stone]!;
  first.vx = dx * SPEED; first.vy = dy * SPEED;
  for (let tick = 0, moving = true; moving && tick < 400; tick++) {
    for (let k = 0; k < SUB; k++) {
      p.forEach((a, i) => { if (!a) return; a.x += a.vx / SUB; a.y += a.vy / SUB; if (a.x < 0 || a.y < 0 || a.x > BOARD || a.y > BOARD) p[i] = null; });
      for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) {
        const a = p[i], b = p[j];
        if (!a || !b) continue;
        const x = b.x - a.x, y = b.y - a.y, d2 = x * x + y * y;
        if (d2 >= 4 * RADIUS * RADIUS || d2 === 0) continue;
        const d = Math.sqrt(d2), nx = x / d, ny = y / d, push = (2 * RADIUS - d) / 2, speed = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
        a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
        if (speed <= 0) continue;
        const j2 = (speed * (1 + BOUNCE)) / 2;
        a.vx -= j2 * nx; a.vy -= j2 * ny; b.vx += j2 * nx; b.vy += j2 * ny;
      }
    }
    moving = false;
    for (const a of p) {
      if (!a) continue;
      const v = Math.sqrt(a.vx * a.vx + a.vy * a.vy);
      if (v <= FRICTION) { a.vx = 0; a.vy = 0; continue; }
      a.vx *= (v - FRICTION) / v; a.vy *= (v - FRICTION) / v;
      moving = true;
    }
    watch?.(p.map((a) => a && [a.x, a.y]));
  }
  return p.map((a) => a && [Math.round(a.x), Math.round(a.y)]);
}

export const alkkagi: Rules<AlkkagiState, AlkkagiMove> = {
  start: () => ({ stones: Array.from({ length: EACH * 2 }, (_, i): Spot => [150 + 140 * (i % EACH), i < EACH ? 820 : 180]), turn: 0, shots: 0, last: null }),
  accept(s, raw) {
    if (!isTurn(raw)) return null;
    const { stone, dx, dy } = raw as Record<string, number>;
    if (![stone, dx, dy].every(Number.isInteger) || !s.stones[stone!] || sideOf(stone!) !== s.turn) return null;
    const pull = dx! * dx! + dy! * dy!;
    return pull >= PULL_MIN ** 2 && pull <= (PULL_MAX + 2) ** 2 ? { stone: stone!, dx: dx!, dy: dy! } : null;
  },
  play: (s, m) => ({ stones: flick(s.stones, m), turn: other(s.turn), shots: s.shots + 1, last: m }),
  result({ stones, turn, shots }) {
    const a = leftOf(stones, 0), b = leftOf(stones, 1);
    if (!a && !b) return { winner: turn, reason: "마지막 돌이 함께 떨어져 튕긴 쪽이 짐" };
    if (!a || !b) return { winner: a ? 0 : 1, reason: "상대 돌을 모두 떨어뜨림" };
    return shots < MAX_SHOTS ? null : { winner: a === b ? null : a > b ? 0 : 1, reason: `${MAX_SHOTS}번을 튕겨 남은 돌로 정함` };
  },
  tally: ({ stones }) => [`${leftOf(stones, 0)}알`, `${leftOf(stones, 1)}알`],
};

const edge = ([x, y]: readonly [number, number]) => Math.min(x, y, BOARD - x, BOARD - y);
export function alkkagiMind(s: AlkkagiState, mind: Mind): AlkkagiMove {
  const shake = { easy: 0.13, normal: 0.045, hard: 0.012 }[mind.level], aims = mind.level === "easy" ? [0] : [-0.8, -0.4, 0, 0.4, 0.8], powers = mind.level === "easy" ? [0.6, 0.85] : [0.45, 0.62, 0.8, 1];
  const mine = s.stones.flatMap((p, i) => (p && sideOf(i) === s.turn ? [i] : [])), foes = s.stones.flatMap((p, i) => (p && sideOf(i) !== s.turn ? [i] : []));
  const value = (stones: readonly Spot[]) => stones.reduce((n, p, i) => { const sign = sideOf(i) === s.turn ? 1.15 : -1; return n + sign * (p ? 10 + Math.min(edge(p), 150) / 60 : 0); }, 0);
  let best: AlkkagiMove | null = null, top = -Infinity;
  for (const stone of mine) for (const foe of foes) for (const aim of aims) for (const power of powers) {
    const [x, y] = s.stones[stone]!, [fx, fy] = s.stones[foe]!, d = Math.sqrt((fx - x) ** 2 + (fy - y) ** 2);
    const tx = fx - x + ((fy - y) / d) * -aim * RADIUS, ty = fy - y + ((fx - x) / d) * aim * RADIUS, len = Math.sqrt(tx * tx + ty * ty);
    const move = { stone, dx: Math.round((tx / len) * PULL_MAX * power), dy: Math.round((ty / len) * PULL_MAX * power) }, v = value(flick(s.stones, move)) + mind.random() * 0.4;
    if (v > top) { top = v; best = move; }
  }
  // 손이 떨리는 만큼 빗나간다.
  const { stone, dx, dy } = best!, turn = (mind.random() + mind.random() - 1) * shake, power = 1 - mind.random() * shake;
  return { stone, dx: Math.round((dx - dy * turn) * power * 0.99), dy: Math.round((dy + dx * turn) * power * 0.99) };
}
