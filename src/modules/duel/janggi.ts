import { think, type Engine } from "./search";
import { isTurn, keyOf, other, type Mind, type Result, type Rules, type Side } from "./types";

/** 1 장, 2 차, 3 포, 4 마, 5 상, 6 사, 7 졸·병. 초(먼저, 아래쪽)는 양수, 한은 음수. 가로 9줄, 세로 10줄이다. */
export const W = 9, H = 10;
export const NAMES = ["", "장", "차", "포", "마", "상", "사", "졸"] as const;
/** 상차림. 자기 쪽에서 본 왼쪽부터 (4 마, 5 상) */
export const SETUPS = [
  { id: "inner", title: "안상차림", order: [4, 5, 5, 4] }, { id: "outer", title: "바깥상차림", order: [5, 4, 4, 5] },
  { id: "left", title: "왼상차림", order: [5, 4, 5, 4] }, { id: "right", title: "오른상차림", order: [4, 5, 4, 5] },
] as const;
export interface JanggiMove { /** 한 수 쉬면 -1 */ from: number; to: number }
interface Node { board: number[]; turn: Side }
export interface JanggiState extends Node { /** 잡지 않고 지난 수 */ half: number; seen: string[]; last: JanggiMove | null; /** 방금 빅장을 불렀다. */ facing: boolean; draws: Result | null }
const PASS: JanggiMove = { from: -1, to: -1 };
export const isPass = (m: JanggiMove) => m.from < 0;

const at = (x: number, y: number) => (x < 0 || y < 0 || x >= W || y >= H ? -1 : y * W + x);
const inPalace = (x: number, y: number) => x > 2 && x < 6 && (y < 3 || y > 6);
/** 궁성의 대각선이 지나는 점인지 (네 모서리와 가운데) */
const onCross = (x: number, y: number) => inPalace(x, y) && (y < 3 ? x + y : x + y + 1) % 2 === 1;
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const, CORNERS = [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
const HOPS = SIDES.flatMap(([dx, dy]) => CORNERS.filter(([a, b]) => a === dx || b === dy).map(([a, b]) => [dx, dy, a, b] as const));

function pseudo({ board, turn }: Node, noisy: boolean): JanggiMove[] {
  const s = turn ? -1 : 1, moves: JanggiMove[] = [];
  for (let from = 0; from < W * H; from++) {
    const kind = board[from]! * s;
    if (kind <= 0) continue;
    const x = from % W, y = (from - x) / W, cross = onCross(x, y);
    const go = (to: number) => { if (to < 0) return; const t = board[to]! * s; if (t < 0 || (!t && !noisy)) moves.push({ from, to }); };
    if (kind === 1 || kind === 6) {
      for (const [dx, dy] of cross ? [...SIDES, ...CORNERS] : SIDES) if (inPalace(x + dx, y + dy) && (y < 3) === (y + dy < 3)) go(at(x + dx, y + dy));
    } else if (kind === 7) {
      go(at(x - 1, y)); go(at(x + 1, y)); go(at(x, y - s));
      if (cross) for (const dx of [-1, 1]) if (onCross(x + dx, y - s)) go(at(x + dx, y - s));
    } else if (kind === 4 || kind === 5) {
      for (const [dx, dy, a, b] of HOPS) {
        if (at(x + dx, y + dy) < 0 || board[at(x + dx, y + dy)]) continue;
        const x1 = x + dx + a, y1 = y + dy + b;
        if (kind === 4) go(at(x1, y1));
        else if (at(x1, y1) >= 0 && !board[at(x1, y1)]) go(at(x1 + a, y1 + b));
      }
    } else {
      for (const [dx, dy] of cross ? [...SIDES, ...CORNERS] : SIDES) {
        const slant = dx !== 0 && dy !== 0;
        let jumped = false;
        for (let n = 1; ; n++) {
          const nx = x + dx * n, ny = y + dy * n, to = at(nx, ny);
          if (to < 0 || (slant && !(onCross(nx, ny) && (y < 3) === (ny < 3)))) break;
          const t = board[to]!;
          if (kind === 2) { go(to); if (t) break; continue; }
          // 포는 포가 아닌 말 하나를 넘어야 가고, 포를 넘거나 잡지 못한다.
          if (Math.abs(t) === 3) break;
          if (jumped) { go(to); if (t) break; } else if (t) jumped = true;
        }
      }
    }
  }
  return moves;
}
function step({ board: old, turn }: Node, { from, to }: JanggiMove): Node {
  if (from < 0) return { board: old, turn: other(turn) };
  const board = old.slice();
  board[to] = board[from]!;
  board[from] = 0;
  return { board, turn: other(turn) };
}
/** side의 장이 지금 잡힐 수 있는지 */
export const inCheck = ({ board }: Pick<Node, "board">, side: Side) => { const king = side ? -1 : 1; return pseudo({ board, turn: other(side) }, true).some((m) => board[m.to] === king); };
export function legalMoves(n: Node): JanggiMove[] {
  const moves = pseudo(n, false).filter((m) => !inCheck(step(n, m), n.turn));
  return inCheck(n, n.turn) ? moves : [...moves, PASS];
}
/** 두 장 사이에 아무것도 없이 마주 본다. */
function facing(board: readonly number[]): boolean {
  const a = board.indexOf(1), b = board.indexOf(-1);
  if (a % W !== b % W) return false;
  for (let i = b + W; i < a; i += W) if (board[i]) return false;
  return true;
}
const POINTS = [0, 0, 13, 7, 5, 3, 3, 2];
/** 나중에 두는 한은 1.5점을 더 받는다. 그래서 점수로는 비기지 않는다. */
export const pointsOf = (board: readonly number[]): [number, number] => [board.reduce((n, p) => n + (p > 0 ? POINTS[p]! : 0), 0), board.reduce((n, p) => n + (p < 0 ? POINTS[-p]! : 0), 1.5)];
const byPoints = (board: readonly number[], why: string): Result => { const [cho, han] = pointsOf(board); return { winner: cho > han ? 0 : 1, reason: `${why}, 점수 ${cho} 대 ${han}` }; };

export const janggi: Rules<JanggiState, JanggiMove> = {
  start(setups = ["inner", "inner"]) {
    const board: number[] = Array(W * H).fill(0);
    for (const side of [0, 1] as const) {
      const s = side ? -1 : 1, set = (x: number, up: number, kind: number) => { board[side ? up * W + (8 - x) : (9 - up) * W + x] = kind * s; };
      const { order } = SETUPS.find((o) => o.id === setups[side]) ?? SETUPS[0];
      [2, order[0], order[1], 6, 0, 6, order[2], order[3], 2].forEach((k, x) => { if (k) set(x, 0, k); });
      set(4, 1, 1); set(1, 2, 3); set(7, 2, 3);
      for (let x = 0; x < W; x += 2) set(x, 3, 7);
    }
    return { board, turn: 0, half: 0, seen: [keyOf([...board, 0])], last: null, facing: false, draws: null };
  },
  accept(s, raw) {
    if (!isTurn(raw)) return null;
    return legalMoves(s).find((m) => m.from === raw.from && m.to === raw.to) ?? null;
  },
  play(s, m) {
    const next = step(s, m), took = !isPass(m) && s.board[m.to] !== 0, face = facing(next.board), half = took ? 0 : s.half + 1;
    const seen = [...(took ? [] : s.seen), keyOf([...next.board, next.turn])];
    const draws = s.facing && face ? byPoints(next.board, "빅장을 풀지 않음") : isPass(m) && s.last && isPass(s.last) ? byPoints(next.board, "둘 다 한 수 쉼")
      : seen.filter((k) => k === seen.at(-1)).length >= 3 ? byPoints(next.board, "같은 모양이 세 번 나옴") : half >= 100 ? byPoints(next.board, "100수 동안 잡지 않음") : null;
    return { ...next, half, seen, last: m, facing: face, draws };
  },
  result: (s) => (legalMoves(s).length ? s.draws : { winner: other(s.turn), reason: "외통" }),
  tally: ({ board }) => pointsOf(board).map((n) => `${n}점`) as [string, string],
};

const WORTH = [0, 0, 1300, 700, 500, 320, 300, 200];
const engine: Engine<Node, JanggiMove> = {
  moves: (n, noisy) => { const moves = pseudo(n, noisy); if (!noisy) moves.push(PASS); return moves; },
  play: step,
  gain: ({ board }, m) => { if (m.from < 0) return -1; const v = Math.abs(board[m.to]!); return v === 1 ? Infinity : v ? WORTH[v]! * 10 - WORTH[Math.abs(board[m.from]!)]! / 10 : 0; },
  score({ board, turn }) {
    let total = 0;
    for (let i = 0; i < W * H; i++) {
      const p = board[i]!;
      if (!p) continue;
      const kind = Math.abs(p), x = i % W, up = p > 0 ? 9 - Math.floor(i / W) : Math.floor(i / W), mid = 4 - Math.abs(x - 4);
      const place = kind === 7 ? (up > 7 ? -30 : up * 5) + mid * 6 : kind === 4 ? mid * 7 + Math.min(up, 6) * 6 : kind === 5 ? mid * 4 + Math.min(up, 4) * 6 : kind === 2 ? mid * 3 + (up > 0 ? 12 : 0) : kind === 3 ? (x === 4 ? 25 : 0) : kind === 1 ? (up === 0 ? 20 : up === 2 ? -30 : 0) : 0;
      total += (WORTH[kind]! + place) * (p > 0 ? 1 : -1);
    }
    return turn ? -total : total;
  },
};
export function janggiMind(s: JanggiState, mind: Mind): JanggiMove {
  const limits = { easy: { depth: 1, ms: 500, wobble: 160 }, normal: { depth: 3, ms: 1800, wobble: 25 }, hard: { depth: 12, ms: 3500, wobble: 4 } }[mind.level];
  const legal = legalMoves(s), real = legal.filter((m) => !isPass(m));
  // 한 수 쉬는 것은 움직일 말이 없을 때만 쓴다.
  return think(engine, s, real.length ? real : legal, limits, mind, (m) => s.seen.includes(keyOf([...step(s, m).board, other(s.turn)])));
}
