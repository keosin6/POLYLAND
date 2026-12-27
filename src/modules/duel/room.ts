import { findDuel, RULES, type AnyState, type DuelGameId } from "./games";
import type { Side } from "./types";

/** 대결 방 하나의 진행. 화면, 네트워크, DB를 모르고 시각과 난수를 밖에서 받는다. */
/** 한 사람이 걸 수 있는 포인트. 0은 걸지 않는 대결이다. */
export const STAKES = [0, 10, 30, 50, 100] as const;
export const stakeText = (stake: number) => (stake ? `${stake}포인트` : "포인트 없이");
/** 이만큼 소식이 없으면 자리를 비운 것으로 본다. 대결 중에는 시간 제한이 대신한다. */
export const ABSENT_MS = 60_000;
const IDLE_MS = 30_000;
/** 첫 수를 기다리는 시간. 떠난 사람과 짝이 되었을 때 오래 기다리지 않게 한다. */
export const FIRST_MS = 45_000;
export interface Seat { id: string; setup: string }
export type Pair<T> = [T, T];
export interface DuelState {
  phase: "wait" | "play" | "over"; seats: Pair<Seat | null>;
  /** 먼저 두는 자리 */ first: Side; game: AnyState | null; /** 이번 판에서 둔 수. 늦게 온 요청을 가린다. */ moves: number; until: number;
  /** 비기자고 한 자리 */ offer: Side | null; /** 한 판 더 하자고 한 자리 */ again: Pair<boolean>;
  result: { winner: Side | null; reason: string } | null;
  /** 이번 판에 건 포인트의 기록 번호. 두는 동안에만 있고, 비워지면 duels.ts가 셈을 치른다. */ rounds?: Pair<string> | null;
}
export interface Finished { firstId: string; secondId: string; winnerId: string | null; reason: string; moves: number }
export interface Context { now: number; /** 0 또는 1 */ coin(): Side }
export type DuelAction =
  | { kind: "sit"; setup: string } | { kind: "leave" } | { kind: "move"; moves: number; move: unknown }
  | { kind: "resign" } | { kind: "draw" } | { kind: "again"; setup: string };
export class DuelError extends Error {}

export const emptyDuel = (host: Seat, now: number): DuelState => ({ phase: "wait", seats: [host, null], first: 0, game: null, moves: 0, until: now + IDLE_MS, offer: null, again: [false, false], result: null });
export const seatOf = (s: DuelState, id: string): Side | null => (s.seats[0]?.id === id ? 0 : s.seats[1]?.id === id ? 1 : null);
/** 자리 번호와 두는 순서를 서로 바꾼다. */
export const swap = (s: Pick<DuelState, "first">, n: Side): Side => (n === s.first ? 0 : 1);
const flip = (n: Side): Side => (n ? 0 : 1);

function begin(s: DuelState, game: DuelGameId, first: Side, now: number) {
  const setup = (side: Side) => s.seats[side === 0 ? first : flip(first)]!.setup;
  Object.assign(s, { phase: "play", first, game: RULES[game].start([setup(0), setup(1)]), moves: 0, offer: null, again: [false, false], result: null, rounds: null, until: now + FIRST_MS } satisfies Partial<DuelState>);
}
function finish(s: DuelState, winner: Side | null, reason: string, now: number): Finished {
  Object.assign(s, { phase: "over", offer: null, again: [false, false], result: { winner, reason }, rounds: null, until: now + IDLE_MS } satisfies Partial<DuelState>);
  return { firstId: s.seats[s.first]!.id, secondId: s.seats[flip(s.first)]!.id, winnerId: winner === null ? null : s.seats[winner]!.id, reason, moves: s.moves };
}
/** 한 사람이라도 나가면 남은 사람이 새 상대를 기다린다. */
export function vacate(s: DuelState, seat: Side, now: number) {
  s.seats[seat] = null;
  Object.assign(s, { phase: "wait", game: null, again: [false, false], rounds: null, until: now + IDLE_MS } satisfies Partial<DuelState>);
}

export function act(s: DuelState, game: DuelGameId, me: string, action: DuelAction, c: Context): Finished | null {
  const mine = seatOf(s, me);
  if (action.kind === "sit") {
    if (mine !== null) return null;
    if (s.seats[0] && s.seats[1]) throw new DuelError("이미 두 사람이 앉아 있어요. 구경은 할 수 있어요.");
    const free: Side = s.seats[0] ? 1 : 0;
    s.seats[free] = { id: me, setup: action.setup };
    s.result = null;
    if (s.seats[0] && s.seats[1]) begin(s, game, c.coin(), c.now);
    return null;
  }
  if (mine === null) throw new DuelError("이 방에 앉아 있지 않아요.");
  if (action.kind === "leave") {
    const done = s.phase === "play" ? finish(s, flip(mine), "상대가 나감", c.now) : null;
    // 방금 끝난 결과는 남은 사람이 볼 수 있게 둔다. 남은 사람이 고르기 전에는 새 상대를 받지 않는다.
    if (done || (s.phase === "over" && s.seats[flip(mine)])) { s.seats[mine] = null; s.again = [false, false]; } else vacate(s, mine, c.now);
    return done;
  }
  if (action.kind === "again") {
    if (s.phase !== "over") return null;
    s.seats[mine]!.setup = action.setup;
    if (!s.seats[flip(mine)]) { s.phase = "wait"; s.game = null; s.result = null; s.until = c.now + IDLE_MS; return null; }
    s.again[mine] = true;
    if (s.again[0] && s.again[1]) begin(s, game, flip(s.first), c.now);
    return null;
  }
  if (s.phase !== "play") throw new DuelError("대결이 이미 끝났어요.");
  if (action.kind === "resign") return finish(s, flip(mine), "기권", c.now);
  if (action.kind === "draw") {
    if (s.offer === flip(mine)) return finish(s, null, "서로 비기기로 함", c.now);
    s.offer = mine;
    return null;
  }
  const rules = RULES[game], state = s.game!;
  if (swap(s, state.turn) !== mine || action.moves !== s.moves) throw new DuelError("그사이 차례가 지났어요.");
  const move = rules.accept(state, action.move);
  if (move === null) throw new DuelError("둘 수 없는 수예요.");
  s.game = rules.play(state, move);
  s.moves++;
  // 내가 둔 수는 상대의 비기자는 말을 거절한 것으로 본다.
  if (s.offer !== mine) s.offer = null;
  s.until = c.now + (s.moves < 2 ? FIRST_MS : findDuel(game)!.turnMs);
  const result = rules.result(s.game);
  return result && finish(s, result.winner === null ? null : swap(s, result.winner), result.reason, c.now);
}

/** 시간이 지난 일을 정리한다. seen은 자리마다 마지막으로 소식을 들은 때다. */
export function advance(s: DuelState, seen: Pair<number>, now: number): Finished | null {
  if (now < s.until) return null;
  if (s.phase === "play") {
    const late = swap(s, s.game!.turn);
    if (s.moves > 1) return finish(s, flip(late), "시간 초과", now);
    // 첫 수도 두지 않았으면 오지 않은 것이다. 전적에 남기지 않고 새 상대를 기다린다.
    vacate(s, late, now);
    return null;
  }
  for (const seat of [0, 1] as const) if (s.seats[seat] && now - seen[seat] >= ABSENT_MS) { if (s.phase === "over" && s.seats[flip(seat)]) { s.seats[seat] = null; s.again = [false, false]; } else vacate(s, seat, now); }
  s.until = now + IDLE_MS;
  return null;
}
