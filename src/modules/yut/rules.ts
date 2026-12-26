import type { Roll } from "../casino/cards";

/**
 * 말판과 말의 움직임. 화면과 DB를 모른다.
 * 바깥 길은 1~20(20이 참먹이, 5·10·15는 모서리)이고, 5에서 15로 가는 지름길은 21 22 23 24 25,
 * 10에서 20으로 가는 지름길은 26 27 23 28 29다. 23이 한가운데(방)다.
 */
export const WAIT = -1, HOME = 20, CENTER = 23, DONE = 99;
export interface Piece { at: number; /** 빽도가 나오면 돌아갈 자리 */ back: number }
export const newPiece = (): Piece => ({ at: WAIT, back: WAIT });
export const onBoard = (p: Piece) => p.at !== WAIT && p.at !== DONE;

export type Throw = -1 | 1 | 2 | 3 | 4 | 5;
export const THROW_NAMES: Readonly<Record<Throw, string>> = { [-1]: "빽도", 1: "도", 2: "개", 3: "걸", 4: "윷", 5: "모" };
/** 윷가락 넷. true면 평평한 배가 보인다. 첫 가락에는 빽도 표시가 있다. */
export type Sticks = readonly [boolean, boolean, boolean, boolean];
export const readSticks = (sticks: Sticks): Throw => {
  const flat = sticks.filter(Boolean).length;
  return flat === 0 ? 5 : flat === 1 && sticks[0] ? -1 : (flat as Throw);
};
/** 윷가락은 배가 조금 더 잘 나온다(60%). 도와 빽도 15%, 개와 걸 35%씩, 윷 13%, 모 3%쯤이다. */
export const throwSticks = (roll: Roll): Sticks => [roll(10) < 6, roll(10) < 6, roll(10) < 6, roll(10) < 6];

/** 멈췄던 자리에서 떠날 때의 첫 칸. 모서리와 한가운데에서는 지름길로 든다. */
const leaveFrom = (at: number) => (at === WAIT ? 1 : at === 5 ? 21 : at === 10 ? 26 : at === CENTER ? 28 : along(at, at));
/** 지나가는 중의 다음 칸 */
function along(at: number, from: number): number {
  if (at === HOME) return DONE;
  if (at === CENTER) return from === 22 ? 24 : 28;
  if (at === 25) return 15;
  if (at === 27) return CENTER;
  if (at === 29) return HOME;
  return at + 1;
}
const before = (at: number) => (at === 1 ? HOME : at === 21 ? 5 : at === 26 ? 10 : at === CENTER ? 27 : at === 28 ? CENTER : at - 1);

/** 말이 지나는 칸들. 마지막 칸에 멈춘다. */
export function walk(piece: Piece, steps: Throw): { path: number[]; back: number } {
  if (steps === -1) return { path: [piece.back], back: before(piece.back) };
  const path: number[] = [];
  let at = piece.at, from = piece.at;
  for (let i = 0; i < steps && at !== DONE; i++) {
    const next = i ? along(at, from) : leaveFrom(at);
    from = at;
    at = next;
    path.push(at);
  }
  return { path, back: from === WAIT ? HOME : from };
}

export interface Move { /** 움직일 말. 업은 말은 함께 간다. */ piece: number; roll: Throw }
export interface Option extends Move { pieces: number[]; path: number[]; back: number; caught: [team: number, piece: number][]; /** 닿는 자리에 우리 말이 있다. */ joins: boolean }

/** 이 편이 지금 할 수 있는 모든 움직임. 겹쳐 있는 말은 하나로 친다. */
export function optionsOf(board: readonly (readonly Piece[])[], team: number, rolls: readonly Throw[]): Option[] {
  const mine = board[team]!, movers = mine.flatMap((p, i) => (p.at !== DONE && mine.findIndex((o) => o.at === p.at) === i ? [i] : []));
  return [...new Set(rolls)].flatMap((roll) =>
    movers.filter((i) => roll > 0 || onBoard(mine[i]!)).map((piece): Option => {
      const p = mine[piece]!, { path, back } = walk(p, roll), end = path.at(-1)!;
      const pieces = onBoard(p) ? mine.flatMap((o, i) => (o.at === p.at ? [i] : [])) : [piece];
      const caught = end === DONE ? [] : board.flatMap((other, t) => (t === team ? [] : other.flatMap((o, i): [number, number][] => (o.at === end ? [[t, i]] : []))));
      return { piece, roll, pieces, path, back, caught, joins: end !== DONE && mine.some((o, i) => o.at === end && !pieces.includes(i)) };
    }),
  );
}
export function applyMove(board: Piece[][], team: number, option: Option) {
  const at = option.path.at(-1)!;
  for (const i of option.pieces) board[team]![i] = { at, back: at === DONE ? DONE : option.back };
  for (const [t, i] of option.caught) board[t]![i] = newPiece();
}

/** 나기까지 남은 칸 수(지름길을 쓸 때) */
function distance(p: Piece): number {
  if (p.at === DONE) return 0;
  let at = leaveFrom(p.at), from = p.at, n = 1;
  while (at !== DONE) { const next = n > 0 && (at === 5 || at === 10) ? leaveFrom(at) : along(at, from); from = at; at = next; n++; }
  return n;
}
/** 컴퓨터가 고르는 수. 시간이 지난 사람 대신 둘 때도 쓴다. */
export function bestMove(board: readonly (readonly Piece[])[], team: number, options: readonly Option[]): Option {
  const score = (o: Option) => {
    const next = board.map((side) => side.map((p) => ({ ...p })));
    applyMove(next, team, o);
    const end = o.path.at(-1)!;
    let value = o.caught.reduce((n, [t, i]) => n + 12 + (20 - distance(board[t]![i]!)), 0) + (end === DONE ? 9 * o.pieces.length : 0) + (o.joins ? 4 : 0);
    value += o.pieces.reduce((n, i) => n + (distance(board[team]![i]!) - distance(next[team]![i]!)) * 0.6, 0);
    // 뒤따라오는 상대가 잡기 쉬운 자리는 피한다.
    if (end !== DONE) for (const [t, side] of next.entries()) if (t !== team) for (const p of side) for (const [k, risk] of [[1, 1], [2, 3], [3, 3], [4, 1.2]] as const) if (p.at !== DONE && walk(p, k).path.at(-1) === end) value -= risk * o.pieces.length;
    return value;
  };
  return options.reduce((best, o) => (score(o) > score(best) ? o : best));
}
