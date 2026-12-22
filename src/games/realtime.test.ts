import { describe, expect, it } from "vitest";
import { blockStackCore, cellsOf, COLS, landing, ROWS, type BlockState } from "./block-stack/core";
import { bubbleCore, centerOf, MAX_ROWS, trace, WIDTH, type Aim, type BubbleState } from "./bubble-shooter/core";
import { endlessRunCore, OBSTACLES, RUNNER_X, speedOf } from "./endless-run/core";
import { BAND, fishingCore } from "./fishing/core";
import { verifyReplay } from "./sdk/replay";
import type { GameCore, ReplayEvent } from "./sdk/types";
import { SIZE, snakeCore, type Direction, type SnakeState } from "./snake/core";
import { LIVES, strokesOf, typingCore } from "./typing/core";
import { WORDS } from "./typing/words";
import { whackCore } from "./whack-a-mole/core";

const LIMITS = { maxEvents: 20_000, maxTicks: 432_000 };

/** 규칙대로 두는 봇으로 한 판을 끝내고, 서버가 같은 점수로 재현하는지 확인한다. */
function play<S, I>(core: GameCore<S, I>, seed: string, decide: (state: S) => I | null, maxTicks = 40_000) {
  let state = core.init(seed, "default"), tick = 0;
  const events: ReplayEvent[] = [];
  while (!core.result(state).over && tick < maxTicks) {
    const input = decide(state);
    if (input !== null) {
      state = core.apply(state, input);
      events.push({ tick, input: JSON.parse(JSON.stringify(input)) });
      if (core.result(state).over) break;
    }
    if (core.tick) { state = core.tick(state); tick++; }
  }
  const { over, score } = core.result(state);
  if (over && !core.result(state).failed) expect(verifyReplay(core, seed, "default", { events, endTick: tick }, LIMITS)).toMatchObject({ ok: true, score });
  return { state, score, over, tick, ms: core.minDurationMs!(state) };
}

describe("스네이크", () => {
  const at = (x: number, y: number) => y * SIZE + x;
  const chase = (s: SnakeState): Direction | null => {
    const head = s.body[0]!, x = head % SIZE, y = Math.floor(head / SIZE), fx = s.food % SIZE, fy = Math.floor(s.food / SIZE);
    const step = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] } as const;
    const safe = (["up", "down", "left", "right"] as const).filter((d) => {
      const nx = x + step[d][0], ny = y + step[d][1];
      return nx >= 0 && ny >= 0 && nx < SIZE && ny < SIZE && !s.body.includes(at(nx, ny));
    }).sort((a, b) => Math.abs(x + step[a][0] - fx) + Math.abs(y + step[a][1] - fy) - Math.abs(x + step[b][0] - fx) - Math.abs(y + step[b][1] - fy));
    try { return safe[0] && safe[0] !== s.dir ? (snakeCore.apply(s, safe[0]), safe[0]) : null; } catch { return safe[1] && safe[1] !== s.dir ? safe[1] : null; }
  };
  it("먹이를 따라가는 봇의 판을 재현한다", () => {
    const { score, over, state } = play(snakeCore, "snake", chase);
    expect(over).toBe(true);
    expect(score).toBeGreaterThan(50);
    expect(state.body).toHaveLength(3 + score / 10);
  });
  it("벽과 몸에 부딪히면 끝나고, 꼬리 자리로는 들어갈 수 있다", () => {
    const base: SnakeState = { ...snakeCore.init("s", "default"), food: at(16, 16) };
    expect(snakeCore.tick!({ ...base, body: [at(16, 0), at(15, 0)], dir: "right" }).dead).toBe(true);
    const square = [at(5, 5), at(6, 5), at(6, 6), at(5, 6)];
    expect(snakeCore.tick!({ ...base, body: square, dir: "down" }).dead).toBe(false);
    expect(snakeCore.tick!({ ...base, body: [...square, at(4, 6)], dir: "down" }).dead).toBe(true);
    expect(() => snakeCore.apply(base, "left")).toThrow();
  });
});

describe("블록 쌓기", () => {
  const start = blockStackCore.init("blocks", "default");
  it("쌓기만 해도 끝까지 재현된다", () => {
    const { over, score, state } = play(blockStackCore, "blocks", (s) => (s.ticks % 3 ? null : "hard"));
    expect(over).toBe(true);
    expect(score).toBeGreaterThan(0);
    expect(state.board).toHaveLength(COLS * ROWS);
  });
  it("빈틈을 줄이는 봇은 줄을 지우고, 그 판도 재현된다", () => {
    let plan: ("left" | "right" | "cw" | "hard")[] = [], planned = -1;
    const cost = (s: BlockState) => {
      let holes = 0, height = 0;
      for (let x = 0; x < COLS; x++) for (let y = 0, seen = false; y < ROWS; y++) {
        if (s.board[y * COLS + x]) { if (!seen) height += (ROWS - y) ** 1.5; seen = true; } else if (seen) holes++;
      }
      return holes * 30 + height - (s.lines - planned) * 5;
    };
    const { state } = play(blockStackCore, "bot", (s) => {
      if (!plan.length) {
        planned = s.lines;
        let best = Infinity;
        for (let turns = 0; turns < 4; turns++) for (let dx = -6; dx <= 6; dx++) {
          const moves = [...Array<"cw">(turns).fill("cw"), ...Array<"left" | "right">(Math.abs(dx)).fill(dx < 0 ? "left" : "right"), "hard" as const];
          try { const c = cost(moves.reduce((acc, m) => blockStackCore.apply(acc, m), s)); if (c < best) { best = c; plan = moves; } } catch { /* 놓을 수 없는 자리 */ }
        }
        if (!plan.length) plan = ["hard"];
      }
      const move = plan.shift()!;
      // 옮기는 사이 조각이 내려와 길이 막히면 그 자리에 놓는다.
      try { blockStackCore.apply(s, move); return move; } catch { plan = []; return "hard"; }
    }, 1200);
    expect(state.lines).toBeGreaterThan(10);
  });
  it("한 줄을 채우면 지우고 100점을 준다. 바꾸기는 조각마다 한 번이다", () => {
    const board = Array<number>(COLS * ROWS).fill(0);
    for (let x = 0; x < COLS; x++) if (x < 3 || x > 6) board[(ROWS - 1) * COLS + x] = 1;
    const next = blockStackCore.apply({ ...start, board, piece: { kind: 0, turn: 0, x: 3, y: ROWS - 2 } }, "hard");
    expect(next).toMatchObject({ lines: 1, score: 100 });
    expect(next.board.every((c) => c === 0)).toBe(true);
    const held = blockStackCore.apply(start, "hold");
    expect(held.hold).toBe(start.piece.kind);
    expect(() => blockStackCore.apply(held, "hold")).toThrow();
  });
  it("벽에 붙은 막대도 돌릴 수 있고, 조각은 언제나 판 안에 있다", () => {
    const wall = { ...start, piece: { kind: 0, turn: 1, x: -2, y: 5 } };
    const turned = blockStackCore.apply(wall, "cw");
    expect(cellsOf(turned.piece).every(([x]) => x >= 0 && x < COLS)).toBe(true);
    expect(cellsOf(landing(start.board, start.piece)).some(([, y]) => y === ROWS - 1)).toBe(true);
  });
});

describe("무한 달리기", () => {
  it("때맞춰 뛰고 숙이면 어떤 장애물도 넘을 수 있다", () => {
    for (let i = 0; i < 8; i++) {
      const { state, score } = play(endlessRunCore, `run${i}`, (s) => {
        const next = s.obstacles.find((o) => o.at - s.dist + OBSTACLES[o.kind].w > RUNNER_X)!, x = next.at - s.dist;
        const near = x < RUNNER_X + 12 + speedOf(s.dist) * 6;
        if (next.kind === "sign" ? near && !s.ducking : false) return "duckOn";
        if (s.ducking && !(next.kind === "sign" && near)) return "duckOff";
        const o = OBSTACLES[next.kind];
        // 한가운데를 지날 때 가장 높이 있도록 뛴다.
        const lead = x + o.w / 2 - RUNNER_X - 6;
        return next.kind !== "sign" && s.height === 0 && lead < speedOf(s.dist) * 15.7 ? "jump" : null;
      }, 6000);
      expect(state.hit, `run${i} ${score}m`).toBe(false);
      expect(new Set(state.obstacles.map((o) => o.kind)).size).toBeGreaterThan(0);
    }
  });
  it("가만히 있으면 부딪혀 끝난다", () => {
    const { over, score } = play(endlessRunCore, "idle", () => null);
    expect(over).toBe(true);
    expect(score).toBeGreaterThan(5);
  });
});

describe("버블 슈터", () => {
  const field = (rows: number[][], extra: Partial<BubbleState> = {}): BubbleState => ({ ...bubbleCore.init("b", "default"), rows, ...extra });
  const row = (...cells: number[]) => [...cells, ...Array<number>(10 - cells.length).fill(0)];
  it("벽에 튕긴 방울은 판을 벗어나지 않는다", () => {
    for (const dx of [-1000, -700, 333, 1000]) for (const p of trace(field([]), { dx, dy: 150 }).path) {
      expect(p.x).toBeGreaterThanOrEqual(8);
      expect(p.x).toBeLessThanOrEqual(WIDTH - 8);
    }
  });
  it("같은 색 셋이 모이면 터지고, 매달릴 곳을 잃은 방울은 떨어진다", () => {
    // 첫 줄 가운데의 1이 둘, 그 아래 2가 매달려 있다. 왼쪽 끝의 3은 천장에 붙어 남는다.
    const rows = [row(3, 0, 0, 0, 1, 1), row(0, 0, 0, 0, 2)];
    const target = centerOf(0, 6, 0), aim: Aim = { dx: Math.round(target.x - 84) * 3, dy: 1000 };
    const next = bubbleCore.apply(field(rows, { current: 1 }), aim);
    expect(next.rows).toEqual([row(3)]);
    expect(next.score).toBe(3 * 10 + 20);
  });
  it("다섯 번 못 터뜨리면 새 줄이 내려온다", () => {
    const next = bubbleCore.apply(field([row(1, 2, 1, 2, 1, 2, 1, 2, 1, 2)], { current: 3, misses: 4 }), { dx: 0, dy: 1000 });
    expect(next).toMatchObject({ shift: 1, misses: 0 });
    expect(next.rows).toHaveLength(3);
  });
  it("가장 많이 터지는 곳을 노리는 봇의 판을 재현한다", () => {
    const { score } = play(bubbleCore, "bubble", (s) => {
      let best: Aim = { dx: 0, dy: 1000 }, top = -1;
      if (s.shots > 60) return { dx: ((s.shots * 37) % 1600) - 800, dy: 600 };
      for (let dx = -1000; dx <= 1000; dx += 80) { const aim = { dx, dy: 600 }, gained = bubbleCore.apply(s, aim).score; if (gained > top) { top = gained; best = aim; } }
      return best;
    });
    expect(score).toBeGreaterThan(300);
  });
  it("조각난 방향은 거부한다", () => {
    for (const bad of [{ dx: 0.5, dy: 500 }, { dx: 0, dy: 0 }, { dx: 0, dy: -5 }, null]) expect(() => bubbleCore.parseInput(bad)).toThrow();
    expect(MAX_ROWS).toBe(12);
  });
});

describe("두더지 잡기", () => {
  it("두더지만 치면 점수를 얻고, 고양이와 빈 구멍을 치면 잃되 0점 아래로 가지 않는다", () => {
    const good = play(whackCore, "mole", (s) => { const t = s.up.find((c) => c.kind !== "cat" && c.until - s.ticks < 14); return t ? { hole: t.hole } : null; });
    expect(good.score).toBeGreaterThan(300);
    expect(good.ms).toBe(28_500);
    const masher = play(whackCore, "mole", (s) => ({ hole: s.ticks % 9 }));
    expect(masher.score).toBeLessThan(good.score / 4);
    expect(whackCore.apply(whackCore.init("m", "default"), { hole: 0 }).score).toBe(0);
  });
});

describe("타자", () => {
  it.each([["분수대", 7], ["꽃집", 6], ["왕", 4], ["닭", 4], ["의자", 5]])("%s은 %i타", (word, n) => expect(strokesOf(word)).toBe(n));
  it("낱말은 모두 한글 완성형 2~5자이고 겹치지 않는다", () => {
    for (const w of WORDS) expect(w).toMatch(/^[가-힣]{2,5}$/);
    expect(new Set(WORDS).size).toBe(WORDS.length);
  });
  it("떨어지는 낱말만 지울 수 있고, 다섯 개를 놓치면 끝난다", () => {
    const { state, score } = play(typingCore, "type", (s) => (s.ticks % 12 === 0 && s.ticks < 900 && s.words[0] ? s.words[0].text : null));
    expect(state.missed).toBeGreaterThanOrEqual(LIVES);
    expect(score).toBeGreaterThan(100);
    expect(() => typingCore.apply(typingCore.init("t", "default"), "분수대")).toThrow();
  });
});

describe("낚시", () => {
  it("줄을 물고기에 맞추면 낚고, 서두르면 헛챈다", () => {
    let caught = 0;
    for (let i = 0; i < 6; i++) {
      const { state } = play(fishingCore, `lake${i}`, (s) => {
        if (s.phase === "idle" || s.phase === "bite") return "down";
        if (s.phase === "wait") return null;
        const want = s.fishAt > s.band + BAND / 2 + s.speed * 8;
        return want === s.holding ? null : want ? "down" : "up";
      });
      caught += state.catches.filter(Boolean).length;
    }
    expect(caught).toBeGreaterThan(18);
    const hasty = play(fishingCore, "lake", () => "down");
    expect(hasty.score).toBe(0);
    expect(fishingCore.result(hasty.state)).toMatchObject({ over: true, failed: true });
  });
});
