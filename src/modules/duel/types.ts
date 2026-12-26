/** 0은 먼저 두는 쪽, 1은 나중에 두는 쪽 */
export type Side = 0 | 1;
export const other = (side: Side): Side => (side ? 0 : 1);
export interface Result { winner: Side | null; reason: string }
/** 한 놀이의 규칙. 화면, 네트워크, DB를 모른다. 상태는 그대로 JSON으로 저장할 수 있다. */
export interface Rules<S extends { turn: Side }, M> {
  /** setups는 두 쪽이 고른 차림(장기의 상차림) */
  start(setups?: readonly [string, string]): S;
  /** 지금 둘 수 있는 수면 다듬어 돌려주고, 아니면 null */
  accept(state: S, raw: unknown): M | null;
  play(state: S, move: M): S;
  result(state: S): Result | null;
  /** 두 쪽의 형편을 한마디로 */
  tally(state: S): [string, string];
}
export type Level = "easy" | "normal" | "hard";
export interface Mind { level: Level; /** 0 이상 1 미만 */ random(): number; /** ms */ clock(): number }

/** 같은 모양이 되풀이되는지 보기 위한 짧은 이름표 */
export function keyOf(parts: readonly number[]): string {
  let a = 0x811c9dc5, b = 0x1b873593;
  for (const n of parts) { a = Math.imul(a ^ (n + 64), 0x01000193); b = Math.imul((b << 5) ^ (b >>> 27) ^ (n + 97), 0x5bd1e995); }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
}
export const isTurn = (raw: unknown): raw is Record<string, unknown> => typeof raw === "object" && raw !== null;
