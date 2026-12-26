import type { Roll } from "../casino/cards";
import { MAX_MEMBERS } from "./config";
import { applyMove, bestMove, DONE, newPiece, optionsOf, readSticks, throwSticks, type Move, type Option, type Piece, type Sticks, type Throw } from "./rules";

/** 마당 하나의 진행. 화면, 네트워크, DB를 모르고 시각과 난수를 밖에서 받는다. */
export const THROW_MS = 20_000, MOVE_MS = 25_000;
/** 컴퓨터가 두는 간격. 화면이 던지고 움직이는 모습을 보여 줄 틈이다. */
const BOT_THROW_MS = 2_600, BOT_MOVE_MS = 2_200;
/** 이만큼 소식이 없으면 자리를 비운 것으로 본다. */
export const ABSENT_MS = 75_000;
/** 연달아 이만큼 시간을 넘긴 사람은 돌아왔다고 알릴 때까지 차례를 주지 않는다. */
export const MAX_MISSED = 2;
const IDLE_MS = 30_000, LOG = 14;

export interface Member { id: string; name: string; team: number; seq: number; seen: number }
export type YutEvent = { id: number; team: number; name: string; auto: boolean } & (
  | { kind: "throw"; sticks: Sticks; value: Throw }
  | { kind: "move"; value: Throw; pieces: number[]; path: number[]; caught: [number, number][] }
  | { kind: "rest" }
);
type NewEvent<E = YutEvent> = E extends YutEvent ? Omit<E, "id" | "team" | "name"> : never;
export interface RoomState {
  phase: "wait" | "play" | "over"; teams: number; size: number; board: Piece[][];
  turn: number; stage: "throw" | "move"; /** 던지거나 옮길 사람. null이면 컴퓨터 */ actor: string | null;
  rolls: Throw[]; /** 더 던져야 하는 횟수 */ throws: number; winner: number | null; host: string | null;
  /** 지금까지 던진 횟수. 적게 던진 사람부터 차례가 온다. 다음 판까지 이어진다. */ thrown: Record<string, number>;
  missed: Record<string, number>; log: YutEvent[]; event: number; until: number;
}
export interface Room { state: RoomState; members: Member[] }
export interface Context { now: number; roll: Roll }

export const emptyRoom = (): RoomState => ({ phase: "wait", teams: 2, size: 4, board: [], turn: 0, stage: "throw", actor: null, rolls: [], throws: 0, winner: null, host: null, thrown: {}, missed: {}, log: [], event: 0, until: 0 });
const isHere = (m: Member, now: number) => now - m.seen < ABSENT_MS;
export const isResting = (s: RoomState, id: string) => (s.missed[id] ?? 0) >= MAX_MISSED;
const nameOf = (room: Room) => room.members.find((m) => m.id === room.state.actor)?.name ?? "컴퓨터";

function note(room: Room, event: NewEvent) {
  const s = room.state;
  s.log = [...s.log, { id: ++s.event, team: s.turn, name: nameOf(room), ...event } as YutEvent].slice(-LOG);
}

/** 이 편에서 가장 적게 던진 사람. 아무도 없으면 컴퓨터가 맡는다. */
function nextActor({ state: s, members }: Room, now: number): string | null {
  const able = members.filter((m) => m.team === s.turn && isHere(m, now) && !isResting(s, m.id));
  // 늦게 온 사람이 혼자 몰아서 던지지 않도록 지금 가장 적은 횟수에서 시작한다.
  const least = Math.min(...able.map((m) => s.thrown[m.id] ?? Infinity));
  for (const m of able) s.thrown[m.id] ??= Number.isFinite(least) ? least : 0;
  return able.sort((a, b) => s.thrown[a.id]! - s.thrown[b.id]! || a.seq - b.seq)[0]?.id ?? null;
}
const wait = (s: RoomState, now: number) => { s.until = now + (s.stage === "throw" ? (s.actor ? THROW_MS : BOT_THROW_MS) : s.actor ? MOVE_MS : BOT_MOVE_MS); };

export const optionsNow = (s: RoomState): Option[] => (s.phase === "play" && s.stage === "move" ? optionsOf(s.board, s.turn, s.rolls) : []);

/** 던질 것이 남았으면 던지고, 옮길 것이 있으면 옮기고, 아니면 다음 편으로 넘긴다. */
function settle(room: Room, c: Context) {
  const s = room.state;
  if (s.throws > 0) { s.stage = "throw"; s.actor = nextActor(room, c.now); return wait(s, c.now); }
  s.stage = "move";
  if (optionsNow(s).length) return wait(s, c.now);
  // 말이 없는데 빽도만 나왔다.
  if (s.rolls.length) note(room, { kind: "rest", auto: false });
  s.turn = (s.turn + 1) % s.teams;
  s.rolls = [];
  s.throws = 1;
  settle(room, c);
}

function doThrow(room: Room, c: Context, auto: boolean) {
  const s = room.state, sticks = throwSticks(c.roll), value = readSticks(sticks);
  s.throws += value >= 4 ? 0 : -1;
  s.rolls.push(value);
  if (s.actor) s.thrown[s.actor] = (s.thrown[s.actor] ?? 0) + 1;
  note(room, { kind: "throw", sticks, value, auto });
  settle(room, c);
}
function doMove(room: Room, c: Context, option: Option, auto: boolean) {
  const s = room.state;
  s.rolls.splice(s.rolls.indexOf(option.roll), 1);
  applyMove(s.board, s.turn, option);
  note(room, { kind: "move", value: option.roll, pieces: option.pieces, path: option.path, caught: option.caught, auto });
  if (s.board[s.turn]!.every((p) => p.at === DONE)) { s.phase = "over"; s.winner = s.turn; s.actor = null; s.rolls = []; s.until = c.now + IDLE_MS; return; }
  if (option.caught.length) s.throws++;
  settle(room, c);
}

export type RoomAction =
  | { kind: "join"; team: number | null } | { kind: "leave" } | { kind: "back" }
  | { kind: "setup"; teams: number; size: number } | { kind: "shuffle" } | { kind: "start" } | { kind: "stop" }
  | { kind: "throw" } | ({ kind: "move" } & Move);
export class YutError extends Error {}

const counts = (room: Room) => Array.from({ length: room.state.teams }, (_, t) => room.members.filter((m) => m.team === t).length);
const smallest = (room: Room) => { const n = counts(room); return n.indexOf(Math.min(...n)); };

/** 사람의 선택. 규칙에 어긋나면 YutError를 던진다. leads는 마당을 이끌 수 있는 운영자인지다. */
export function act(room: Room, c: Context, me: { id: string; name: string; leads: boolean }, action: RoomAction) {
  const { state: s } = room, mine = room.members.find((m) => m.id === me.id);
  const lead = () => { if (s.host !== me.id && !me.leads) throw new YutError("마당을 연 사람만 할 수 있어요."); };
  const idle = () => { if (s.phase === "play") throw new YutError("판이 끝난 뒤에 바꿀 수 있어요."); };
  switch (action.kind) {
    case "join": {
      if (mine && s.phase === "play") throw new YutError("판이 끝난 뒤에 편을 바꿀 수 있어요.");
      if (!mine && room.members.length >= MAX_MEMBERS) throw new YutError("자리가 다 찼어요. 구경은 할 수 있어요.");
      const others = { ...room, members: room.members.filter((m) => m !== mine) }, team = action.team ?? smallest(others);
      if (!(team >= 0 && team < s.teams)) throw new YutError("없는 편이에요.");
      if (mine) mine.team = team;
      else room.members.push({ id: me.id, name: me.name, team, seq: Math.max(0, ...room.members.map((m) => m.seq)) + 1, seen: c.now });
      s.host ??= me.id;
      return;
    }
    case "leave":
      if (!mine) return;
      room.members.splice(room.members.indexOf(mine), 1);
      delete s.thrown[me.id];
      delete s.missed[me.id];
      if (s.host === me.id) s.host = null;
      if (s.phase === "play" && s.actor === me.id) { s.actor = nextActor(room, c.now); wait(s, c.now); }
      return;
    case "back": delete s.missed[me.id]; return;
    case "setup":
      lead(); idle();
      s.phase = "wait"; s.teams = action.teams; s.size = action.size; s.board = []; s.winner = null;
      for (const m of room.members) if (m.team >= s.teams) { m.team = -1; m.team = smallest(room); }
      return;
    case "shuffle": {
      lead(); idle();
      const order = [...room.members];
      for (let i = order.length - 1; i > 0; i--) { const k = c.roll(i + 1); [order[i], order[k]] = [order[k]!, order[i]!]; }
      order.forEach((m, i) => { m.team = i % s.teams; });
      return;
    }
    case "start":
      lead(); idle();
      s.phase = "play"; s.winner = null; s.missed = {}; s.log = []; s.rolls = []; s.throws = 1;
      s.board = Array.from({ length: s.teams }, () => Array.from({ length: s.size }, newPiece));
      s.turn = c.roll(s.teams);
      return settle(room, c);
    case "stop": lead(); Object.assign(s, { phase: "wait", board: [], winner: null, actor: null, rolls: [], log: [] } satisfies Partial<RoomState>); return;
    case "throw": case "move": {
      if (s.phase !== "play" || s.stage !== action.kind || s.actor !== me.id) throw new YutError("그사이 차례가 지났어요.");
      delete s.missed[me.id];
      if (action.kind === "throw") return doThrow(room, c, false);
      const option = optionsNow(s).find((o) => o.piece === action.piece && o.roll === action.roll);
      if (!option) throw new YutError("옮길 수 없는 말이에요.");
      return doMove(room, c, option, false);
    }
  }
}

/** 시간이 지난 일을 진행한다. 따로 도는 서버가 없어서, 누군가 물을 때마다 부른다. */
export function advance(room: Room, c: Context) {
  const { state: s } = room;
  if (c.now >= s.until || !s.host) {
    const here = room.members.filter((m) => isHere(m, c.now));
    // 판이 도는 동안에는 잠깐 나간 사람의 자리를 남겨 둔다. 모두 떠났으면 마당을 비운다.
    if (s.phase !== "play" || !here.length) room.members.splice(0, Infinity, ...here);
    if (!here.length) Object.assign(s, { ...emptyRoom(), event: s.event, until: c.now + IDLE_MS });
    if (!here.some((m) => m.id === s.host)) s.host = here.sort((a, b) => a.seq - b.seq)[0]?.id ?? null;
  }
  if (s.phase !== "play") { if (c.now >= s.until) s.until = c.now + IDLE_MS; return; }
  // 아무도 묻지 않던 동안의 일은 한꺼번에 하지 않고, 몇 수만 따라잡는다.
  for (let i = 0; i < 4 && s.phase === "play" && c.now >= s.until; i++) {
    const at = { ...c, now: Math.max(s.until, c.now - 6_000) }, late = s.actor;
    if (late) s.missed[late] = (s.missed[late] ?? 0) + 1;
    if (s.stage === "throw") doThrow(room, at, !!late);
    else doMove(room, at, bestMove(s.board, s.turn, optionsNow(s)), !!late);
  }
}
