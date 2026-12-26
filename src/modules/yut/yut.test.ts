import { describe, expect, it } from "vitest";
import type { Roll } from "../casino/cards";
import { ABSENT_MS, act, advance, emptyRoom, MAX_MISSED, optionsNow, THROW_MS, type Room } from "./room";
import { applyMove, bestMove, DONE, newPiece, optionsOf, readSticks, walk, type Piece, type Throw } from "./rules";

const seeded = (seed: number): Roll => (max) => { seed = (seed * 1664525 + 1013904223) >>> 0; return Math.floor((seed / 2 ** 32) * max); };
const at = (n: number, back = n - 1): Piece => ({ at: n, back });
const end = (p: Piece, n: Throw) => walk(p, n).path.at(-1);

describe("윷가락과 말판", () => {
  it("배가 보이는 수로 도개걸윷모를 읽고, 표시된 가락만 보이면 빽도다", () => {
    expect([[false, true, false, false], [true, false, false, false], [true, true, false, false], [false, true, true, true], [true, true, true, true], [false, false, false, false]].map((s) => readSticks(s as [boolean, boolean, boolean, boolean]))).toEqual([1, -1, 2, 3, 4, 5]);
  });
  it("모서리와 한가운데에 멈춰야 지름길로 간다", () => {
    expect(walk(newPiece(), 5).path).toEqual([1, 2, 3, 4, 5]);
    expect(walk(at(5), 3).path).toEqual([21, 22, 23]);
    expect(walk(at(4), 3).path).toEqual([5, 6, 7]);
    expect(walk(at(21), 5).path).toEqual([22, 23, 24, 25, 15]);
    expect(walk(at(23), 5).path).toEqual([28, 29, 20, DONE]);
    expect(walk(at(10), 5).path).toEqual([26, 27, 23, 28, 29]);
    expect(walk(at(9), 2).path).toEqual([10, 11]);
    expect(end(at(15), 5)).toBe(20);
  });
  it("참먹이에 멈추면 아직 나지 않았고, 다음에는 무엇이 나와도 난다", () => {
    expect(end(at(19), 1)).toBe(20);
    expect(end(at(20), 1)).toBe(DONE);
    expect(end(at(18), 5)).toBe(DONE);
  });
  it("빽도는 온 길로 한 칸 돌아가고, 도에서는 참먹이로 간다", () => {
    const go = (p: Piece, n: Throw): Piece => { const w = walk(p, n); return { at: w.path.at(-1)!, back: w.back }; };
    expect(end(go(newPiece(), 1), -1)).toBe(20);
    expect(end(go(at(20), -1), 1)).toBe(20);
    expect(end(go(at(5), 3), -1)).toBe(22);
    expect(end(go(at(10), 3), -1)).toBe(27);
    expect(end(go(at(25), 1), -1)).toBe(25);
    expect(end(go(at(14), 1), -1)).toBe(14);
    expect(optionsOf([[newPiece()], [newPiece()]], 0, [-1])).toEqual([]);
  });
  it("같은 칸의 말은 업고 함께 가고, 상대가 있으면 모두 잡는다", () => {
    const board = [[at(3), at(3), newPiece(), newPiece()], [at(5), at(5), newPiece(), newPiece()]];
    const options = optionsOf(board, 0, [2, 2, 3]);
    expect(options.map((o) => [o.piece, o.roll])).toEqual([[0, 2], [2, 2], [0, 3], [2, 3]]);
    expect(options[0]).toMatchObject({ pieces: [0, 1], caught: [[1, 0], [1, 1]] });
    expect(options[3]!.joins).toBe(true);
    expect(bestMove(board, 0, options)).toBe(options[0]);
    applyMove(board, 0, options[0]!);
    expect(board.map((s) => s.map((p) => p.at))).toEqual([[5, 5, -1, -1], [-1, -1, -1, -1]]);
  });
});

const people = (n: number, teams = 2): Room => ({ state: { ...emptyRoom(), teams }, members: Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `사람${i}`, team: i % teams, seq: i + 1, seen: 0 })) });
const me = (id: string, leads = false) => ({ id, name: id, leads });

describe("마당", () => {
  it.each([[1, 2, 4], [7, 3, 2], [50, 2, 4], [50, 4, 4]])("%i명이 %i편으로 말 %i개를 아무렇게나 둬도 늘 끝나고, 말은 늘거나 줄지 않는다", (n, teams, size) => {
    const roll = seeded(n * 7 + teams), room = people(n, teams), { state: s } = room;
    let now = 1000, throws = 0;
    s.size = size;
    advance(room, { now, roll });
    for (let game = 0; game < 40; game++) {
      act(room, { now, roll }, me(s.host!), { kind: "start" });
      let guard = 0;
      while (s.phase === "play") {
        if (++guard > 5000) throw new Error("끝나지 않는다");
        for (const m of room.members) m.seen = now;
        if (s.actor && roll(15)) {
          expect(room.members.find((m) => m.id === s.actor)!.team).toBe(s.turn);
          if (s.stage === "throw") { act(room, { now, roll }, me(s.actor), { kind: "throw" }); throws++; }
          else { const o = optionsNow(s); act(room, { now, roll }, me(s.actor), { kind: "move", ...o[roll(o.length)]! }); }
          now += 100;
        } else { now = s.until; advance(room, { now, roll }); }
        expect(s.board.map((x) => x.length)).toEqual(Array(teams).fill(size));
        // 서로 다른 편의 말이 한 칸에 있을 수 없다.
        const spots = s.board.map((x) => new Set(x.filter((p) => p.at > 0 && p.at < DONE).map((p) => p.at)));
        spots.forEach((a, i) => spots.slice(i + 1).forEach((b) => expect([...a].filter((x) => b.has(x))).toEqual([])));
      }
      expect(s.board.filter((x) => x.every((p) => p.at === DONE))).toHaveLength(1);
      expect(s.board[s.winner!]!.every((p) => p.at === DONE)).toBe(true);
      s.missed = {};
    }
    expect(throws).toBeGreaterThan(100);
    // 한 편 안에서 던진 횟수가 고르다.
    if (n === 50) for (let t = 0; t < teams; t++) { const c = room.members.filter((m) => m.team === t).map((m) => s.thrown[m.id]!); expect(Math.max(...c) - Math.min(...c)).toBeLessThanOrEqual(4); }
  });

  it("차례가 아닌 사람은 던지지 못하고, 이끄는 사람만 시작한다", () => {
    const roll = seeded(3), room = people(4), c = { now: 1000, roll }, { state: s } = room;
    advance(room, c);
    expect(s.host).toBe("p0");
    expect(() => act(room, c, me("p1"), { kind: "start" })).toThrow("마당을 연 사람만");
    act(room, c, me("p1", true), { kind: "start" });
    const other = room.members.find((m) => m.id !== s.actor)!.id;
    expect(() => act(room, c, me(other), { kind: "throw" })).toThrow("차례가 지났어요");
    expect(() => act(room, c, me(s.actor!), { kind: "move", piece: 0, roll: 1 })).toThrow("차례가 지났어요");
    expect(() => act(room, c, me("p0"), { kind: "setup", teams: 3, size: 4 })).toThrow("판이 끝난 뒤");
    expect(() => act(room, c, me("p0"), { kind: "join", team: 1 })).toThrow("판이 끝난 뒤");
    act(room, c, me("p9"), { kind: "join", team: null });
    expect(room.members).toHaveLength(5);
  });

  it("시간을 두 번 넘긴 사람은 건너뛰고, 돌아오면 다시 차례가 온다", () => {
    const roll = seeded(5), room = people(2), c = { now: 1000, roll }, { state: s } = room;
    advance(room, c);
    act(room, c, me("p0"), { kind: "start" });
    for (let i = 0; i < 400 && (s.missed.p0 ?? 0) < MAX_MISSED && s.phase === "play"; i++) {
      c.now = s.actor === "p1" ? c.now + 10 : s.until;
      room.members.forEach((m) => { m.seen = c.now; });
      if (s.actor === "p1") { if (s.stage === "throw") act(room, c, me("p1"), { kind: "throw" }); else act(room, c, me("p1"), { kind: "move", ...optionsNow(s)[0]! }); } else advance(room, c);
    }
    expect(s.missed.p0).toBe(MAX_MISSED);
    expect(s.log.some((e) => e.auto && e.name === "사람0")).toBe(true);
    act(room, c, me("p0"), { kind: "back" });
    expect(s.missed.p0).toBeUndefined();
  });

  it("차례인 사람이 나가면 같은 편이 이어받고, 모두 떠나면 마당이 비워진다", () => {
    const roll = seeded(8), room = people(4), c = { now: 1000, roll }, { state: s } = room;
    advance(room, c);
    act(room, c, me("p0"), { kind: "start" });
    const first = s.actor!, team = s.turn;
    act(room, c, me(first), { kind: "leave" });
    expect(room.members.find((m) => m.id === s.actor)!.team).toBe(team);
    act(room, c, me(s.actor!), { kind: "leave" });
    expect(s.actor).toBeNull();
    c.now += THROW_MS + ABSENT_MS;
    advance(room, c);
    expect(room.members).toEqual([]);
    expect(s).toMatchObject({ phase: "wait", host: null, board: [] });
  });

  it("편의 수를 줄이면 남는 사람은 적은 편으로 가고, 섞어도 고르게 나뉜다", () => {
    const room = people(9, 4), c = { now: 1, roll: seeded(2) };
    advance(room, c);
    const sizes = () => [0, 1, 2, 3].map((t) => room.members.filter((m) => m.team === t).length);
    act(room, c, me("p0"), { kind: "setup", teams: 2, size: 2 });
    expect(sizes().slice(2)).toEqual([0, 0]);
    expect(Math.abs(sizes()[0]! - sizes()[1]!)).toBeLessThanOrEqual(1);
    act(room, c, me("p0"), { kind: "shuffle" });
    expect(sizes()).toEqual([5, 4, 0, 0]);
  });
});
