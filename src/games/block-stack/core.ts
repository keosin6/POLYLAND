import { seedState, shuffle } from "../sdk/rng";
import type { GameCore } from "../sdk/types";

export const COLS = 10;
export const ROWS = 20;
export const TICK_MS = 50;
const LOCK_TICKS = 10;
const MAX_RESETS = 15;

/** 조각마다 회전에 쓰는 정사각형의 크기와 칸. */
const SHAPES = [
  { size: 4, cells: [[0, 1], [1, 1], [2, 1], [3, 1]] },
  { size: 2, cells: [[0, 0], [1, 0], [0, 1], [1, 1]] },
  { size: 3, cells: [[1, 0], [0, 1], [1, 1], [2, 1]] },
  { size: 3, cells: [[1, 0], [2, 0], [0, 1], [1, 1]] },
  { size: 3, cells: [[0, 0], [1, 0], [1, 1], [2, 1]] },
  { size: 3, cells: [[0, 0], [0, 1], [1, 1], [2, 1]] },
  { size: 3, cells: [[2, 0], [0, 1], [1, 1], [2, 1]] },
] as const;

export interface Piece { kind: number; turn: number; x: number; y: number }
const TURNED: readonly (readonly (readonly [number, number])[])[][] = SHAPES.map(({ size, cells }) => {
  const turns: (readonly [number, number])[][] = [cells.map(([x, y]) => [x, y] as const)];
  for (let i = 1; i < 4; i++) turns.push(turns[i - 1]!.map(([x, y]) => [size - 1 - y, x] as const));
  return turns;
});
export const cellsOf = ({ kind, turn, x, y }: Piece) => TURNED[kind]![turn]!.map(([cx, cy]) => [x + cx, y + cy] as const);

export interface BlockState {
  rng: number;
  /** 0은 빈칸, 나머지는 조각 번호 + 1. */
  board: number[];
  piece: Piece;
  queue: number[];
  hold: number | null;
  held: boolean;
  soft: boolean;
  fall: number;
  lock: number;
  resets: number;
  lines: number;
  score: number;
  ticks: number;
  over: boolean;
}
const INPUTS = ["left", "right", "cw", "ccw", "softOn", "softOff", "hard", "hold"] as const;
export type BlockInput = (typeof INPUTS)[number];

const GRAVITY = [16, 14, 12, 10, 8, 7, 6, 5, 4, 3, 2, 2, 2, 2, 1];
export const levelOf = (lines: number) => Math.floor(lines / 10) + 1;
const LINE_SCORES = [0, 100, 300, 500, 800];
// 벽이나 다른 블록에 걸리면 이 순서로 비켜 본다.
const KICKS = [[0, 0], [-1, 0], [1, 0], [0, -1], [-1, -1], [1, -1], [-2, 0], [2, 0], [0, -2]] as const;

const fits = (board: readonly number[], piece: Piece) => cellsOf(piece).every(([x, y]) => x >= 0 && x < COLS && y < ROWS && (y < 0 || !board[y * COLS + x]));
const spawnAt = (kind: number): Piece => ({ kind, turn: 0, x: Math.floor((COLS - SHAPES[kind]!.size) / 2), y: kind === 0 ? -1 : 0 });
export const landing = (board: readonly number[], piece: Piece): Piece => {
  let y = piece.y;
  while (fits(board, { ...piece, y: y + 1 })) y++;
  return { ...piece, y };
};

/** 일곱 조각을 한 벌씩 섞어 내보내므로 같은 조각이 오래 안 나오는 일이 없다. */
function refill(queue: readonly number[], rng: number) {
  if (queue.length >= 5) return { queue: [...queue], rng };
  const bag = shuffle([0, 1, 2, 3, 4, 5, 6], rng);
  return { queue: [...queue, ...bag.items], rng: bag.rng };
}

function bring(state: BlockState, kind: number): BlockState {
  const piece = spawnAt(kind);
  return { ...state, piece, fall: 0, lock: 0, resets: 0, over: !fits(state.board, piece) };
}
function bringNext(state: BlockState): BlockState {
  const { queue, rng } = refill(state.queue.slice(1), state.rng);
  return bring({ ...state, queue, rng }, state.queue[0]!);
}

function settle(state: BlockState): BlockState {
  const board = [...state.board];
  let above = false;
  for (const [x, y] of cellsOf(state.piece)) {
    if (y < 0) above = true;
    else board[y * COLS + x] = state.piece.kind + 1;
  }
  if (above) return { ...state, board, over: true };
  const kept = Array.from({ length: ROWS }, (_, y) => board.slice(y * COLS, (y + 1) * COLS)).filter((row) => row.includes(0));
  const cleared = ROWS - kept.length;
  return bringNext({
    ...state, held: false, lines: state.lines + cleared, score: state.score + LINE_SCORES[cleared]! * levelOf(state.lines),
    board: cleared ? [...Array<number>(cleared * COLS).fill(0), ...kept.flat()] : board,
  });
}

function shift(state: BlockState, piece: Piece): BlockState {
  if (!fits(state.board, piece)) throw new Error("움직일 수 없는 자리");
  // 바닥에서 움직이면 굳는 시간을 다시 재되, 끝없이 버틸 수는 없게 횟수를 제한한다.
  const reset = state.lock > 0 && state.resets < MAX_RESETS;
  return { ...state, piece, lock: reset ? 0 : state.lock, resets: state.resets + Number(reset) };
}

export const blockStackCore: GameCore<BlockState, BlockInput> = {
  rulesetVersion: 1,
  init(seed) {
    const { queue, rng } = refill([], seedState(seed));
    const empty: BlockState = { rng, queue, board: Array<number>(COLS * ROWS).fill(0), piece: spawnAt(0), hold: null, held: false, soft: false, fall: 0, lock: 0, resets: 0, lines: 0, score: 0, ticks: 0, over: false };
    return bringNext(empty);
  },
  parseInput(raw) {
    if (INPUTS.includes(raw as BlockInput)) return raw as BlockInput;
    throw new Error("알 수 없는 입력");
  },
  apply(state, input) {
    const { piece } = state;
    if (input === "softOn" || input === "softOff") return { ...state, soft: input === "softOn" };
    if (input === "left" || input === "right") return shift(state, { ...piece, x: piece.x + (input === "left" ? -1 : 1) });
    if (input === "hard") {
      const landed = landing(state.board, piece);
      return settle({ ...state, piece: landed, score: state.score + (landed.y - piece.y) * 2 });
    }
    if (input === "hold") {
      if (state.held) throw new Error("이미 바꾼 조각");
      const next = { ...state, hold: piece.kind, held: true };
      return state.hold === null ? bringNext(next) : bring(next, state.hold);
    }
    const turned = { ...piece, turn: (piece.turn + (input === "cw" ? 1 : 3)) % 4 };
    const kick = KICKS.find(([dx, dy]) => fits(state.board, { ...turned, x: turned.x + dx, y: turned.y + dy }));
    if (!kick) throw new Error("돌릴 수 없는 자리");
    return shift(state, { ...turned, x: turned.x + kick[0], y: turned.y + kick[1] });
  },
  tick(old) {
    const state = { ...old, ticks: old.ticks + 1 };
    const below = { ...state.piece, y: state.piece.y + 1 };
    if (!fits(state.board, below)) return state.lock + 1 >= LOCK_TICKS ? settle(state) : { ...state, lock: state.lock + 1, fall: 0 };
    const wait = state.soft ? 1 : GRAVITY[Math.min(levelOf(state.lines), GRAVITY.length) - 1]!;
    if (state.fall + 1 < wait) return { ...state, fall: state.fall + 1 };
    return { ...state, piece: below, fall: 0, lock: 0, score: state.score + Number(state.soft) };
  },
  result: ({ over, score }) => ({ over, score, failed: over && !score }),
  minDurationMs: ({ ticks }) => ticks * TICK_MS * 0.95,
};
