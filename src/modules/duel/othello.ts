import { think, type Engine } from "./search";
import { isTurn, other, type Mind, type Rules, type Side } from "./types";

/** 1은 흑(먼저), -1은 백 */
export interface OthelloState { board: number[]; turn: Side; last: number | null; /** 상대가 둘 곳이 없어 차례가 돌아왔다. */ passed: boolean }
export interface OthelloMove { cell: number }
const AROUND = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;

export function flips(board: readonly number[], cell: number, side: Side): number[] {
  if (board[cell] !== 0) return [];
  const mine = side ? -1 : 1, x = cell & 7, y = cell >> 3, all: number[] = [];
  for (const [dx, dy] of AROUND) {
    const line: number[] = [];
    for (let nx = x + dx, ny = y + dy; ; nx += dx, ny += dy) {
      if (nx < 0 || ny < 0 || nx > 7 || ny > 7 || !board[ny * 8 + nx]) break;
      if (board[ny * 8 + nx] === mine) { all.push(...line); break; }
      line.push(ny * 8 + nx);
    }
  }
  return all;
}
const openFor = (board: readonly number[], side: Side): OthelloMove[] => board.flatMap((p, cell) => (!p && flips(board, cell, side).length ? [{ cell }] : []));
export const legalMoves = (s: Pick<OthelloState, "board" | "turn">) => openFor(s.board, s.turn);
const countOf = (board: readonly number[], p: number) => board.filter((c) => c === p).length;

export const othello: Rules<OthelloState, OthelloMove> = {
  start() { const board: number[] = Array(64).fill(0); board[27] = board[36] = -1; board[28] = board[35] = 1; return { board, turn: 0, last: null, passed: false }; },
  accept: (s, raw) => (isTurn(raw) ? (legalMoves(s).find((m) => m.cell === raw.cell) ?? null) : null),
  play(s, { cell }) {
    const board = s.board.slice(), p = s.turn ? -1 : 1;
    for (const i of [cell, ...flips(s.board, cell, s.turn)]) board[i] = p;
    const next = other(s.turn), passed = !openFor(board, next).length && openFor(board, s.turn).length > 0;
    return { board, turn: passed ? s.turn : next, last: cell, passed };
  },
  result({ board, turn }) {
    if (openFor(board, turn).length) return null;
    const a = countOf(board, 1), b = countOf(board, -1);
    return { winner: a === b ? null : a > b ? 0 : 1, reason: `${a} 대 ${b}` };
  },
  tally: ({ board }) => [`${countOf(board, 1)}개`, `${countOf(board, -1)}개`],
};

const VALUE = [120, -30, 18, 6, -30, -45, -4, -3, 18, -4, 10, 2, 6, -3, 2, 1];
const valueAt = (i: number) => { const x = Math.min(i & 7, 7 - (i & 7)), y = Math.min(i >> 3, 7 - (i >> 3)); return VALUE[y * 4 + x]!; };
const engine: Engine<OthelloState, OthelloMove> = {
  moves: (n, noisy) => (noisy ? [] : legalMoves(n)),
  play: othello.play,
  gain: (_, { cell }) => valueAt(cell),
  final: (n) => { if (legalMoves(n).length) return null; const d = n.board.reduce((a, b) => a + b, 0); return (n.turn ? -d : d) * 1000; },
  score(n) {
    const s = n.turn ? -1 : 1;
    let place = 0;
    for (let i = 0; i < 64; i++) place += n.board[i]! * s * valueAt(i);
    return place + 9 * (openFor(n.board, n.turn).length - openFor(n.board, other(n.turn)).length);
  },
};
export function othelloMind(s: OthelloState, mind: Mind): OthelloMove {
  const limits = { easy: { depth: 1, ms: 400, wobble: 60 }, normal: { depth: 3, ms: 1000, wobble: 12 }, hard: { depth: 16, ms: 2200, wobble: 0 } }[mind.level];
  return think(engine, s, legalMoves(s), limits, mind);
}
