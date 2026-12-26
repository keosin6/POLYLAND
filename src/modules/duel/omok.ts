import { candidates, fiveThrough, place, SIZE, worth } from "@/games/gomoku/core";
import { think, type Engine } from "./search";
import { isTurn, other, type Mind, type Rules, type Side } from "./types";

export { SIZE };
/** 돌은 b(먼저), w. 흑은 삼삼에 둘 수 없다. */
export interface OmokState { board: string; turn: Side; last: number | null }
export interface OmokMove { cell: number }
const stoneOf = (side: Side) => (side ? "w" : "b");
const LINES = [[1, 0], [0, 1], [1, 1], [1, -1]] as const;

/** 흑이 여기에 두면 막지 않으면 열린 넷이 되는 줄(열린 삼)이 둘 넘게 생기는지. 다섯이 되면 괜찮다. */
export function isDoubleThree(before: string, cell: number): boolean {
  const board = place(before, cell, "b"), x = cell % SIZE, y = Math.floor(cell / SIZE);
  if (fiveThrough(board, cell).length) return false;
  const threes = LINES.filter(([dx, dy]) => {
    // 이 줄에서 앞뒤 다섯 칸씩. 판 밖은 #이다.
    const line = Array.from({ length: 11 }, (_, i) => { const nx = x + dx * (i - 5), ny = y + dy * (i - 5); return nx < 0 || ny < 0 || nx >= SIZE || ny >= SIZE ? "#" : board[ny * SIZE + nx]!; });
    const open = (cells: string[]) => { for (let i = 1; i <= 5; i++) if (cells[i - 1] === "." && cells.slice(i, i + 4).join("") === "bbbb" && cells[i + 4] === "." && i <= 5 && i + 3 >= 5) return true; return false; };
    // 이미 넷이면 삼이 아니다.
    for (let i = 1; i <= 5; i++) { const five = line.slice(i, i + 5); if (five.length === 5 && five.filter((c) => c === "b").length === 4 && five.includes(".")) return false; }
    return line.some((c, i) => c === "." && open(line.map((o, k) => (k === i ? "b" : o))));
  });
  return threes.length > 1;
}
export const canPlace = (s: Pick<OmokState, "board" | "turn">, cell: number) => s.board[cell] === "." && (s.turn === 1 || !isDoubleThree(s.board, cell));

export const omok: Rules<OmokState, OmokMove> = {
  start: () => ({ board: ".".repeat(SIZE * SIZE), turn: 0, last: null }),
  accept: (s, raw) => (isTurn(raw) && Number.isInteger(raw.cell) && canPlace(s, raw.cell as number) ? { cell: raw.cell as number } : null),
  play: (s, { cell }) => ({ board: place(s.board, cell, stoneOf(s.turn)), turn: other(s.turn), last: cell }),
  result(s) {
    if (s.last !== null && fiveThrough(s.board, s.last).length) return { winner: other(s.turn), reason: "다섯 알을 이음" };
    return s.board.includes(".") ? null : { winner: null, reason: "둘 곳이 없음" };
  },
  tally: ({ board }) => ["b", "w"].map((c) => `${board.split(c).length - 1}알`) as [string, string],
};

const WIN = 1_500_000;
interface Seen extends OmokMove { own: number; value: number }
/** 살펴볼 만한 자리들. 값은 내가 얻는 것과 상대에게서 막는 것을 더한다. */
function rank(s: Pick<OmokState, "board" | "turn">, keep: number, defence: number): Seen[] {
  const mine = stoneOf(s.turn), foe = stoneOf(other(s.turn)), best: Seen[] = [];
  const all = candidates(s.board).map((cell) => { const own = worth(s.board, cell, mine); return { cell, own, value: own + defence * worth(s.board, cell, foe) }; }).sort((a, b) => b.value - a.value);
  for (const c of all) { if (best.length >= keep) break; if (canPlace(s, c.cell)) best.push(c); }
  return best;
}

/** 판의 모든 다섯 칸 창 */
const WINDOWS = Array.from({ length: SIZE * SIZE }, (_, i) => i).flatMap((i) => LINES.flatMap(([dx, dy]) => { const x = i % SIZE + dx * 4, y = Math.floor(i / SIZE) + dy * 4; return x < 0 || x >= SIZE || y < 0 || y >= SIZE ? [] : [[0, 1, 2, 3, 4].map((k) => i + k * (dy * SIZE + dx))]; }));
const VALUE = [0, 1, 12, 90, 700];
const engine: Engine<OmokState, Seen> = {
  moves: (n, noisy) => (noisy ? [] : rank(n, 9, 0.9)),
  play: (n, m) => omok.play(n, m),
  gain: (_, m) => m.value,
  final: (n) => (n.last !== null && fiveThrough(n.board, n.last).length ? -900_000 : n.board.includes(".") ? null : 0),
  score({ board, turn }) {
    const mine = turn ? "w" : "b", count: [number[], number[]] = [[0, 0, 0, 0, 0], [0, 0, 0, 0, 0]];
    let own = 0, foe = 0;
    for (const w of WINDOWS) {
      let a = 0, b = 0;
      for (const i of w) { const c = board[i]!; if (c === ".") continue; if (c === mine) a++; else b++; if (a && b) break; }
      if (a && b) continue;
      if (a) { own += VALUE[a]!; count[0][a]!++; } else if (b) { foe += VALUE[b]!; count[1][b]!++; }
    }
    // 둘 차례인 쪽은 넷을 다섯으로, 셋을 열린 넷으로 만들 수 있다.
    if (count[0][4]) return 800_000;
    if (count[1][4]! > 1) return -700_000;
    if (!count[1][4] && count[0][3]! > 1) own += 20_000;
    return own * 1.2 - foe;
  },
};
export function omokMind(s: OmokState, mind: Mind): OmokMove {
  if (!/[bw]/.test(s.board)) return { cell: (SIZE * SIZE - 1) / 2 };
  const all = rank(s, mind.level === "easy" ? 5 : 10, mind.level === "easy" ? 0.45 : 0.9);
  // 가까이에 둘 곳이 없으면 아무 빈칸에나 둔다.
  if (!all.length) return { cell: [...s.board].findIndex((c, i) => c === "." && canPlace(s, i)) };
  const sure = all.find((c) => c.own >= WIN);
  if (sure) return { cell: sure.cell };
  if (mind.level === "easy") { const loose = all[0]!.value < 100_000 ? all : all.slice(0, 1); return { cell: loose[Math.floor(mind.random() * loose.length)]!.cell }; }
  if (mind.level === "hard") return { cell: think(engine, s, all, { depth: 10, ms: 2500, wobble: 3 }, mind).cell };
  // 두고 나서 상대가 얻을 가장 좋은 자리까지만 내다본다.
  let best = all[0]!, top = -Infinity;
  for (const c of all) {
    const v = c.value - 0.8 * Math.max(...rank(omok.play(s, c), 10, 0.9).map((o) => o.own)) + mind.random();
    if (v > top) { top = v; best = c; }
  }
  return { cell: best.cell };
}
