import { describe, expect, it } from "vitest";
import { SIZE } from "@/games/gomoku/core";
import { alkkagi, flick, type AlkkagiState, type Spot } from "./alkkagi";
import { chess, legalMoves as chessMoves, type ChessState } from "./chess";
import { chooseMove, DUEL_GAMES, RULES } from "./games";
import { inCheck as janggiCheck, janggi, legalMoves as janggiMoves, W, type JanggiState } from "./janggi";
import { isDoubleThree, omok, type OmokState } from "./omok";
import { legalMoves as othelloMoves, othello } from "./othello";
import type { Level, Mind } from "./types";

const seeded = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
/** 부를 때마다 조금씩 가는 시계. 컴퓨터의 빠르기와 상관없이 같은 결과가 나온다. */
const mind = (level: Level, seed = 1, tick = 5): Mind => { let now = 0; return { level, random: seeded(seed), clock: () => (now += tick) }; };

const LETTERS = " pnbrqk";
function fen(text: string): ChessState {
  const [rows, turn, castle, ep] = text.split(" ") as [string, string, string, string];
  const board = [...rows.replaceAll("/", "")].flatMap((c) => (/\d/.test(c) ? Array<number>(Number(c)).fill(0) : [LETTERS.indexOf(c.toLowerCase()) * (c === c.toLowerCase() ? -1 : 1)]));
  return { board, turn: turn === "w" ? 0 : 1, castle: [..."KQkq"].reduce((n, c, i) => n + (castle.includes(c) ? 1 << i : 0), 0), ep: ep === "-" ? -1 : ep.charCodeAt(0) - 97 + (8 - Number(ep[1])) * 8, half: 0, seen: [], last: null };
}
const perft = (s: ChessState, depth: number): number => { const moves = chessMoves(s); return depth === 1 ? moves.length : moves.reduce((n, m) => n + perft(chess.play(s, m), depth - 1), 0); };
const sq = (name: string) => name.charCodeAt(0) - 97 + (8 - Number(name[1])) * 8;
const playChess = (s: ChessState, text: string) => text.split(" ").reduce((now, m) => { const move = chess.accept(now, { from: sq(m.slice(0, 2)), to: sq(m.slice(2, 4)) }); if (!move) throw new Error(m); return chess.play(now, move); }, s);

describe("체스", () => {
  // 널리 알려진 자리에서 둘 수 있는 수의 개수
  it.each([
    ["rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -", [20, 400, 8902]],
    ["r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq -", [48, 2039]],
    ["8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - -", [14, 191, 2812, 43238]],
    ["r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq -", [6, 264, 9467]],
    ["rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ -", [44, 1486]],
  ])("%s", (position, counts) => { expect(counts.map((_, i) => perft(fen(position), i + 1))).toEqual(counts); }, 20_000);
  it("끝나는 경우를 안다", () => {
    expect(chess.result(playChess(chess.start(), "f2f3 e7e5 g2g4 d8h4"))).toEqual({ winner: 1, reason: "체크메이트" });
    expect(chess.result(fen("7k/5Q2/6K1/8/8/8/8/8 b - -"))!.reason).toContain("스테일메이트");
    expect(chess.result(fen("7k/8/6K1/8/8/8/8/6N1 b - -"))!.winner).toBeNull();
    expect(chess.result(playChess(chess.start(), "g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1 f6g8"))!.reason).toContain("세 번");
    expect(chess.accept(chess.start(), { from: sq("e2"), to: sq("e5") })).toBeNull();
    expect(chess.accept(fen("8/P7/8/8/8/8/8/k1K5 w - -"), { from: sq("a7"), to: sq("a8") })).toBeNull();
  });
  it("보통과 어려움은 한 수에 끝내는 수를 찾고, 공짜로 잡히는 말을 잡는다", () => {
    for (const level of ["normal", "hard"] as const) {
      expect(chooseMove("chess", fen("6k1/5ppp/8/8/8/8/8/R3K3 w - -"), mind(level))).toEqual({ from: sq("a1"), to: sq("a8") });
      expect(chooseMove("chess", fen("4k3/8/8/3q4/4P3/8/8/4K3 w - -"), mind(level))).toEqual({ from: sq("e4"), to: sq("d5") });
    }
  });
});

/** 대문자는 초, 소문자는 한. K장 R차 C포 H마 E상 A사 P졸 */
const jang = (rows: string[], turn: 0 | 1 = 0): JanggiState => ({ ...janggi.start(), board: rows.flatMap((r) => [...r].map((c) => (c === "." ? 0 : (" krcheap".indexOf(c.toLowerCase())) * (c === c.toUpperCase() ? 1 : -1)))), turn, seen: [] });
const at = (x: number, y: number) => y * W + x;
const targets = (s: JanggiState, x: number, y: number) => janggiMoves(s).filter((m) => m.from === at(x, y)).map((m) => [m.to % W, Math.floor(m.to / W)]).sort((a, b) => a[1]! - b[1]! || a[0]! - b[0]!);
const EMPTY = ".........";

describe("장기", () => {
  it("상차림대로 놓고, 처음 점수는 초 72, 한 73.5다", () => {
    const s = janggi.start(["left", "right"]);
    expect(s.board.slice(81)).toEqual([2, 5, 4, 6, 0, 6, 5, 4, 2]);
    // 한은 맞은편에서 보므로 판에서는 뒤집혀 보인다: 오른상차림(마상마상)
    expect(s.board.slice(0, 9)).toEqual([-2, -5, -4, -6, 0, -6, -5, -4, -2]);
    expect(janggi.tally(s)).toEqual(["72점", "73.5점"]);
    expect(janggiCheck(s, 0) || janggiCheck(s, 1)).toBe(false);
  });
  it("차와 포는 궁성의 대각선으로도 가고, 포는 포가 아닌 말 하나를 넘는다", () => {
    const s = jang(["...k.....", EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, "...R.....", "....P....", "....K...."]);
    expect(targets(s, 3, 7)).not.toContainEqual([4, 8]);
    const free = jang(["....k....", EMPTY, EMPTY, EMPTY, "....p....", EMPTY, EMPTY, "...R.....", EMPTY, "....K...."]);
    expect(targets(free, 3, 7)).toEqual(expect.arrayContaining([[4, 8], [5, 9]]));
    const cannon = jang(["...k.....", EMPTY, "C..p..c..", EMPTY, "....p....", EMPTY, EMPTY, "...C.....", "....P....", "....K...."]);
    expect(targets(cannon, 3, 7)).toEqual([[3, 0], [3, 1], [5, 9]]);
    // 졸을 넘어 갈 수 있지만 포는 잡지 못한다.
    expect(targets(cannon, 0, 2)).toEqual([[4, 2], [5, 2]]);
  });
  it("마와 상은 길이 막히면 가지 못하고, 졸은 뒤로 가지 못한다", () => {
    const s = jang(["...k.....", EMPTY, EMPTY, EMPTY, "....H....", "....P....", ".E.......", EMPTY, EMPTY, "....K...."]);
    expect(targets(s, 4, 4)).toEqual([[3, 2], [5, 2], [2, 3], [6, 3], [2, 5], [6, 5]]);
    expect(targets(s, 1, 6)).toEqual([[3, 3], [4, 8], [3, 9]]);
    expect(targets(s, 4, 5)).toEqual([[3, 5], [5, 5]]);
    const deep = jang(["...k.....", EMPTY, "...P.....", EMPTY, "....p....", EMPTY, EMPTY, EMPTY, EMPTY, "....K...."]);
    expect(targets(deep, 3, 2)).toEqual([[3, 1], [4, 1], [2, 2], [4, 2]]);
  });
  it("장군이면 쉴 수 없고, 막지 못하면 외통이다", () => {
    const check = jang(["....k....", EMPTY, EMPTY, EMPTY, "....R....", EMPTY, EMPTY, EMPTY, EMPTY, "...K....."], 1);
    expect(janggiCheck(check, 1)).toBe(true);
    expect(janggiMoves(check).every((m) => m.from >= 0)).toBe(true);
    const mate = jang(["....k...R", "........R", EMPTY, EMPTY, "....P....", EMPTY, EMPTY, EMPTY, EMPTY, "...K....."], 1);
    expect(janggi.result(mate)).toEqual({ winner: 0, reason: "외통" });
  });
  it("빅장을 풀지 않거나 둘 다 쉬면 점수로 정한다", () => {
    const s = jang(["....k....", EMPTY, EMPTY, EMPTY, "R........", EMPTY, EMPTY, EMPTY, EMPTY, "...K....."]);
    const face = janggi.play(s, janggi.accept(s, { from: at(3, 9), to: at(4, 9) })!);
    expect(face.facing).toBe(true);
    expect(janggi.result(face)).toBeNull();
    expect(janggi.result(janggi.play(face, janggi.accept(face, { from: -1, to: -1 })!))).toEqual({ winner: 0, reason: "빅장을 풀지 않음, 점수 13 대 1.5" });
    const start = janggi.start(), rest = (x: JanggiState) => janggi.play(x, janggi.accept(x, { from: -1, to: -1 })!);
    expect(janggi.result(rest(start))).toBeNull();
    expect(janggi.result(rest(rest(start)))).toMatchObject({ winner: 1 });
  });
});

describe("오목", () => {
  const stones = (cells: Record<string, [number, number][]>): string => { const b = Array<string>(SIZE * SIZE).fill("."); for (const [c, list] of Object.entries(cells)) for (const [x, y] of list) b[y * SIZE + x] = c; return b.join(""); };
  const cell = 7 * SIZE + 7;
  it("흑은 열린 삼이 둘 생기는 곳에 두지 못하고, 백은 둘 수 있다", () => {
    const cross = stones({ b: [[5, 7], [6, 7], [7, 5], [7, 6]] });
    expect(isDoubleThree(cross, cell)).toBe(true);
    expect(omok.accept({ board: cross, turn: 0, last: null }, { cell })).toBeNull();
    expect(omok.accept({ board: cross.replaceAll("b", "w"), turn: 1, last: null }, { cell })).toEqual({ cell });
    // 띄어 놓은 삼도 센다.
    expect(isDoubleThree(stones({ b: [[4, 7], [6, 7], [7, 5], [7, 6]] }), cell)).toBe(true);
    // 한쪽이 막혔거나, 하나가 넷이면 괜찮다.
    expect(isDoubleThree(stones({ b: [[5, 7], [6, 7], [7, 5], [7, 6]], w: [[4, 7]] }), cell)).toBe(false);
    expect(isDoubleThree(stones({ b: [[4, 7], [5, 7], [6, 7], [7, 5], [7, 6]] }), cell)).toBe(false);
  });
  it("어려움은 열린 셋을 막고 이길 수 있으면 이긴다", () => {
    const s = { board: stones({ b: [[5, 7], [6, 7], [7, 7]], w: [[0, 0], [2, 2]] }), turn: 1, last: 0 } as OmokState;
    for (const level of ["normal", "hard"] as const) expect([4, 8].map((x) => 7 * SIZE + x)).toContain((chooseMove("omok", s, mind(level, 1, 200)) as { cell: number }).cell);
    const win = { board: stones({ b: [[5, 7], [6, 7], [7, 7], [8, 7]], w: [[1, 1], [2, 2], [3, 3], [4, 4]] }), turn: 1, last: 0 } as OmokState;
    expect(omok.result(omok.play(win, chooseMove("omok", win, mind("hard", 1, 200)) as { cell: number }))!.winner).toBe(1);
  });
});

it("오델로는 끼인 돌을 뒤집고, 둘 곳이 없으면 차례가 넘어간다", () => {
  const s = othello.start();
  expect(othelloMoves(s).map((m) => m.cell)).toEqual([19, 26, 37, 44]);
  expect(othello.tally(othello.play(s, { cell: 19 }))).toEqual(["4개", "1개"]);
  const board = Array<number>(64).fill(0);
  board[1] = -1; board[2] = 1; board[8] = -1; board[16] = 1;
  const after = othello.play({ board: board.map((v, i) => (i === 8 || i === 16 ? 0 : i === 3 ? -1 : v)), turn: 0, last: null, passed: false }, { cell: 0 });
  expect(after).toMatchObject({ turn: 0, passed: true });
});

describe("알까기", () => {
  it("부딪히면 상대가 밀려나고, 같은 수는 늘 같은 결과다", () => {
    const stones: Spot[] = Array<Spot>(12).fill(null);
    stones[0] = [500, 500]; stones[6] = [500, 200];
    const s: AlkkagiState = { stones, turn: 0, shots: 0, last: null }, move = alkkagi.accept(s, { stone: 0, dx: 0, dy: -1000 })!;
    let frames = 0;
    const end = flick(stones, move, () => frames++);
    expect(end[6]).toBeNull();
    expect(end[0]).not.toBeNull();
    expect(frames).toBeGreaterThan(20);
    expect(alkkagi.play(s, move).stones).toEqual(end);
    expect(alkkagi.result(alkkagi.play(s, move))).toMatchObject({ winner: 0 });
    for (const bad of [{ stone: 6, dx: 0, dy: 500 }, { stone: 1, dx: 0, dy: 500 }, { stone: 0, dx: 0, dy: 5000 }, { stone: 0, dx: 0.5, dy: 500 }, { stone: 0, dx: 0, dy: 1 }, null]) expect(alkkagi.accept(s, bad)).toBeNull();
  });
});

describe("AI", () => {
  it.each(DUEL_GAMES.map((g) => g.id))("%s: AI끼리 두면 늘 규칙에 맞는 수로 끝나고, 센 쪽이 더 이긴다", (id) => {
    const rules = RULES[id];
    let strong = 0, weak = 0;
    for (let game = 0; game < 4; game++) {
      let s = rules.start(["inner", "outer"]), n = 0;
      const hard = game % 2;
      while (!rules.result(s)) {
        if (++n > 700) throw new Error("끝나지 않는다");
        const move = rules.accept(s, chooseMove(id, s, mind(s.turn === hard ? "normal" : "easy", game * 1000 + n, 40)));
        expect(move).not.toBeNull();
        s = JSON.parse(JSON.stringify(rules.play(s, move))) as typeof s;
      }
      const { winner } = rules.result(s)!;
      if (winner === hard) strong++; else if (winner !== null) weak++;
    }
    expect(strong).toBeGreaterThan(weak);
  }, 60_000);
});
