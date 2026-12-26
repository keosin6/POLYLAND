import { think, type Engine } from "./search";
import { isTurn, keyOf, other, type Mind, type Result, type Rules, type Side } from "./types";

/** 1 폰, 2 나이트, 3 비숍, 4 룩, 5 퀸, 6 킹. 백은 양수, 흑은 음수. 0번 칸이 a8, 63번 칸이 h1이다. */
export const NAMES = ["", "폰", "나이트", "비숍", "룩", "퀸", "킹"] as const;
export interface ChessMove { from: number; to: number; promo?: number }
interface Node { board: number[]; turn: Side; /** 1 백 킹쪽, 2 백 퀸쪽, 4 흑 킹쪽, 8 흑 퀸쪽 캐슬링이 남음 */ castle: number; /** 앙파상으로 잡을 수 있는 칸 */ ep: number }
export interface ChessState extends Node { /** 폰이 움직이거나 잡은 뒤 지난 수 */ half: number; seen: string[]; last: ChessMove | null }

const KNIGHT = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]] as const;
const LINES = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
const linesOf = (kind: number) => (kind === 3 ? LINES.slice(4) : kind === 4 ? LINES.slice(0, 4) : LINES);
const on = (x: number, y: number) => x >= 0 && y >= 0 && x < 8 && y < 8;

export function attacked(board: readonly number[], cell: number, by: Side): boolean {
  const x = cell & 7, y = cell >> 3, s = by ? -1 : 1;
  for (const dx of [-1, 1]) if (on(x + dx, y + s) && board[(y + s) * 8 + x + dx] === s) return true;
  for (const [dx, dy] of KNIGHT) if (on(x + dx, y + dy) && board[(y + dy) * 8 + x + dx] === 2 * s) return true;
  for (let i = 0; i < 8; i++) {
    const [dx, dy] = LINES[i]!;
    for (let n = 1; on(x + dx * n, y + dy * n); n++) {
      const p = board[(y + dy * n) * 8 + x + dx * n]! * s;
      if (!p) continue;
      if (p === 5 || p === (i < 4 ? 4 : 3) || (p === 6 && n === 1)) return true;
      break;
    }
  }
  return false;
}
export const inCheck = (n: Pick<Node, "board">, side: Side) => attacked(n.board, n.board.indexOf(side ? -6 : 6), other(side));

function pseudo({ board, turn, castle, ep }: Node, noisy: boolean): ChessMove[] {
  const s = turn ? -1 : 1, moves: ChessMove[] = [];
  const pawnTo = (from: number, to: number) => { if (to < 8 || to > 55) for (const promo of noisy ? [5] : [5, 4, 3, 2]) moves.push({ from, to, promo }); else moves.push({ from, to }); };
  for (let from = 0; from < 64; from++) {
    const kind = board[from]! * s;
    if (kind <= 0) continue;
    const x = from & 7, y = from >> 3;
    if (kind === 1) {
      const up = from - 8 * s;
      if (!board[up] && (!noisy || up < 8 || up > 55)) {
        pawnTo(from, up);
        if (!noisy && y === (turn ? 1 : 6) && !board[up - 8 * s]) moves.push({ from, to: up - 8 * s });
      }
      for (const dx of [-1, 1]) if (on(x + dx, y - s)) { const to = up + dx; if (board[to]! * s < 0 || to === ep) pawnTo(from, to); }
      continue;
    }
    const slides = kind >= 3 && kind <= 5;
    for (const [dx, dy] of kind === 2 ? KNIGHT : linesOf(kind)) for (let n = 1; on(x + dx * n, y + dy * n); n++) {
      const to = (y + dy * n) * 8 + x + dx * n, there = board[to]! * s;
      if (there > 0) break;
      if (there < 0 || !noisy) moves.push({ from, to });
      if (there < 0 || !slides) break;
    }
    if (kind === 6 && !noisy && from === (turn ? 4 : 60) && castle >> (turn * 2) & 3 && !attacked(board, from, other(turn))) {
      const rights = castle >> (turn * 2), foe = other(turn);
      if (rights & 1 && !board[from + 1] && !board[from + 2] && !attacked(board, from + 1, foe)) moves.push({ from, to: from + 2 });
      if (rights & 2 && !board[from - 1] && !board[from - 2] && !board[from - 3] && !attacked(board, from - 1, foe)) moves.push({ from, to: from - 2 });
    }
  }
  return moves;
}
const KEEP: Readonly<Record<number, number>> = { 60: 12, 63: 14, 56: 13, 4: 3, 7: 11, 0: 7 };
function step({ board: old, turn, castle, ep }: Node, { from, to, promo }: ChessMove): Node {
  const board = old.slice(), p = board[from]!, kind = Math.abs(p), s = turn ? -1 : 1;
  board[to] = promo ? promo * s : p;
  board[from] = 0;
  if (kind === 1 && to === ep) board[to + 8 * s] = 0;
  if (kind === 6 && Math.abs(to - from) === 2) { const right = to > from; board[right ? to - 1 : to + 1] = 4 * s; board[right ? to + 1 : to - 2] = 0; }
  return { board, turn: other(turn), castle: castle & (KEEP[from] ?? 15) & (KEEP[to] ?? 15), ep: kind === 1 && Math.abs(to - from) === 16 ? (from + to) / 2 : -1 };
}
export const legalMoves = (n: Node): ChessMove[] => pseudo(n, false).filter((m) => !inCheck(step(n, m), n.turn));

const keyFor = (n: Node) => keyOf([...n.board, n.turn, n.castle, pseudo(n, true).some((m) => m.to === n.ep && Math.abs(n.board[m.from]!) === 1) ? n.ep : -1]);
/** 킹만 남거나 킹과 나이트·비숍 하나뿐이면 누구도 이길 수 없다. */
const bare = (board: readonly number[]) => { const rest = board.map(Math.abs).filter((p) => p && p !== 6); return !rest.length || (rest.length === 1 && (rest[0] === 2 || rest[0] === 3)); };

const WORTH = [0, 100, 320, 330, 500, 900, 0];
const POINTS = [0, 1, 3, 3, 5, 9, 0];
export const chess: Rules<ChessState, ChessMove> = {
  start() {
    const back = [4, 2, 3, 5, 6, 3, 2, 4], n: Node = { board: [...back.map((p) => -p), ...Array(8).fill(-1), ...Array(32).fill(0), ...Array(8).fill(1), ...back], turn: 0, castle: 15, ep: -1 };
    return { ...n, half: 0, seen: [keyFor(n)], last: null };
  },
  accept(s, raw) {
    if (!isTurn(raw)) return null;
    return legalMoves(s).find((m) => m.from === raw.from && m.to === raw.to && (m.promo ?? 0) === (raw.promo ?? 0)) ?? null;
  },
  play(s, m) {
    const next = step(s, m), fresh = Math.abs(s.board[m.from]!) === 1 || s.board[m.to] !== 0;
    return { ...next, half: fresh ? 0 : s.half + 1, seen: [...(fresh ? [] : s.seen), keyFor(next)], last: m };
  },
  result(s): Result | null {
    if (!legalMoves(s).length) return inCheck(s, s.turn) ? { winner: other(s.turn), reason: "체크메이트" } : { winner: null, reason: "둘 수 있는 수가 없음(스테일메이트)" };
    if (bare(s.board)) return { winner: null, reason: "남은 기물로는 이길 수 없음" };
    if (s.seen.filter((k) => k === s.seen.at(-1)).length >= 3) return { winner: null, reason: "같은 모양이 세 번 나옴" };
    if (s.half >= 100) return { winner: null, reason: "50수 동안 잡거나 폰이 움직이지 않음" };
    return null;
  },
  tally: ({ board }) => [1, -1].map((s) => `기물 ${board.reduce((n, p) => n + (p * s > 0 ? POINTS[Math.abs(p)]! : 0), 0)}점`) as [string, string],
};

const engine: Engine<Node, ChessMove> = {
  moves: pseudo,
  play: step,
  gain: ({ board }, m) => { const v = Math.abs(board[m.to]!); return v === 6 ? Infinity : (v ? WORTH[v]! * 10 - Math.abs(board[m.from]!) : 0) + (m.promo === 5 ? 8000 : 0); },
  stuck: (n) => !inCheck(n, n.turn),
  score({ board, turn }) {
    let total = 0, heavy = 0;
    for (const p of board) heavy += Math.abs(p) > 1 ? POINTS[Math.abs(p)]! : 0;
    for (let i = 0; i < 64; i++) {
      const p = board[i]!;
      if (!p) continue;
      const kind = Math.abs(p), white = p > 0, x = i & 7, y = white ? i >> 3 : 7 - (i >> 3), mid = 3.5 - Math.max(Math.abs(x - 3.5), Math.abs(y - 3.5));
      const place = kind === 1 ? (6 - y) * (heavy < 24 ? 14 : 5) + (x > 1 && x < 6 ? (6 - y) * 5 : 0) : kind === 2 ? mid * 14 - 20 : kind === 3 ? mid * 8 - 8 : kind === 4 ? (y === 1 ? 20 : 0) + (x === 3 || x === 4 ? 6 : 0) : kind === 5 ? mid * 3 : heavy < 24 ? mid * 14 : (y === 7 && (x === 6 || x === 2) ? 30 : 0) - mid * 14;
      total += (WORTH[kind]! + place) * (white ? 1 : -1);
    }
    return Math.round(turn ? -total : total);
  },
};
export function chessMind(s: ChessState, mind: Mind): ChessMove {
  const limits = { easy: { depth: 1, ms: 500, wobble: 140 }, normal: { depth: 3, ms: 1500, wobble: 25 }, hard: { depth: 12, ms: 3000, wobble: 4 } }[mind.level];
  return think(engine, s, legalMoves(s), limits, mind, (m) => s.seen.includes(keyFor(step(s, m))));
}
