import type { Mind } from "./types";

/** 체스, 장기, 오델로가 함께 쓰는 수읽기(알파베타). 왕을 잡으면 이긴 것으로 친다. */
export interface Engine<N extends { turn: 0 | 1 }, M> {
  /** 왕이 잡히는지는 따지지 않은 수. noisy면 잡는 수만 */
  moves(node: N, noisy: boolean): M[];
  play(node: N, move: M): N;
  /** 둘 차례인 쪽에서 본 값 */
  score(node: N): number;
  /** 이 수로 얻는 것. 왕을 잡으면 Infinity. 먼저 살필 차례를 정한다. */
  gain(node: N, move: M): number;
  /** 둘 수 있는 수가 모두 왕을 내주는데 지금 장군은 아니면 true(체스의 스테일메이트) */
  stuck?(node: N): boolean;
  /** 끝난 판의 값. 아니면 null */
  final?(node: N): number | null;
}
const MATE = 1_000_000, STOP = Symbol("시간");

export interface Limits { depth: number; ms: number; /** 이 값만큼 흔들어 늘 같은 수를 두지 않게 한다. */ wobble: number }
export function think<N extends { turn: 0 | 1 }, M>(engine: Engine<N, M>, root: N, legal: readonly M[], { depth, ms, wobble }: Limits, mind: Mind, repeats?: (move: M) => boolean): M {
  const end = mind.clock() + ms;
  let nodes = 0;
  const order = (node: N, moves: M[]) => moves.map((m) => ({ m, g: engine.gain(node, m) })).sort((a, b) => b.g - a.g);
  const look = (node: N, left: number, alpha: number, beta: number, ply: number): number => {
    if (!(++nodes & 511) && mind.clock() > end) throw STOP;
    const final = engine.final?.(node) ?? null;
    if (final !== null) return final;
    const quiet = left <= 0;
    let best = -MATE * 2;
    if (quiet) {
      best = engine.score(node);
      if (best >= beta || left < -6) return best;
      alpha = Math.max(alpha, best);
    }
    const moves = order(node, engine.moves(node, quiet));
    if (moves[0]?.g === Infinity) return MATE - ply;
    for (const { m } of moves) {
      const next = engine.play(node, m);
      const v = next.turn === node.turn ? look(next, left - 1, alpha, beta, ply + 1) : -look(next, left - 1, -beta, -alpha, ply + 1);
      if (v > best) best = v;
      if (best > alpha) alpha = best;
      if (alpha >= beta) break;
    }
    if (!quiet && best <= -(MATE - ply - 1) && engine.stuck?.(node)) return 0;
    return best;
  };
  let ranked = order(root, [...legal]).map(({ m }) => ({ m, v: 0 })), choice = ranked[0]!.m;
  for (let d = 1; d <= depth; d++) {
    const now: typeof ranked = [];
    let best = -MATE * 2;
    try {
      for (const { m } of ranked) {
        const next = engine.play(root, m), alpha = best - wobble - 1;
        let v = repeats?.(m) ? 0 : next.turn === root.turn ? look(next, d - 1, alpha, MATE * 2, 1) : -look(next, d - 1, -MATE * 2, -alpha, 1);
        if (Math.abs(v) < MATE / 2) v += mind.random() * wobble;
        now.push({ m, v });
        if (v > best) { best = v; }
      }
    } catch (e) {
      if (e !== STOP) throw e;
      // 다 보지 못한 깊이라도, 앞에서부터 본 것 가운데 가장 좋은 수는 쓸 만하다.
      if (now.length) choice = now.reduce((a, b) => (b.v > a.v ? b : a)).m;
      return choice;
    }
    ranked = now.sort((a, b) => b.v - a.v);
    choice = ranked[0]!.m;
    if (Math.abs(ranked[0]!.v) > MATE / 2) break;
  }
  return choice;
}
