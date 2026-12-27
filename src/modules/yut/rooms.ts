import { randomInt } from "node:crypto";
import { and, count, eq, gt, inArray, lt, sql } from "drizzle-orm";
import type { Db } from "@/db";
import { games, yutMembers, yutRooms, yutThrows } from "@/db/schema";
import type { User } from "@/modules/auth/session";
import { kstDate } from "@/lib/time";
import { hasRole } from "@/modules/auth/roles";
import { getEquippedItems } from "@/modules/profile/profile";
import { findRoom, ROOMS, YUT_ID } from "./config";
import { ABSENT_MS, act, advance, emptyRoom, isResting, optionsNow, YutError, type Member, type Room, type RoomAction, type RoomState } from "./room";
import type { Option } from "./rules";

const roll = (max: number) => randomInt(max);
const SEEN_EVERY = 25_000;
type Saved = RoomState & { /** 차례인 사람의 모습 */ face?: string[] };
/** step과 roster는 화면이 이미 알고 있는 값이다. 그대로면 보내지 않는다. 처음이면 -1 */
export type RoomRequest = { step: number; roster: number } & ({ kind: "look" } | Exclude<RoomAction, { kind: "throw" | "move" }> | (Extract<RoomAction, { kind: "throw" | "move" }> & { /** 화면이 본 마지막 일. 그 뒤에 누가 던지거나 옮겼으면 거절한다. */ event: number }));

export interface RoomView extends Pick<RoomState, "phase" | "teams" | "size" | "turn" | "stage" | "actor" | "rolls" | "throws" | "winner" | "host" | "log" | "event"> {
  /** 편마다 말의 자리 */ board: number[][]; actorName: string; face: string[]; /** 지금 할 수 있는 움직임. 구경하는 사람에게도 보인다. */ options: Option[]; resting: string[];
}
export interface MemberView { id: string; name: string; team: number }
export interface RoomNews { step: number; roster: number; /** 차례가 끝날 때까지 남은 ms */ left: number; view?: RoomView; members?: MemberView[] }

export async function isYutOpen(db: Db) {
  const [row] = await db.select({ enabled: games.enabled }).from(games).where(eq(games.id, YUT_ID));
  return row?.enabled ?? true;
}
const membersOf = async (db: Db, roomId: string): Promise<Member[]> =>
  (await db.select().from(yutMembers).where(eq(yutMembers.roomId, roomId)).orderBy(yutMembers.seq)).map((m) => ({ id: m.userId, name: m.name, team: m.team, seq: m.seq, seen: m.seenAt.getTime() }));

/** 마당을 잠그고 밀린 일과 change를 적용한다. ask가 false면 다른 요청이 이미 진행하고 있을 때 기다리지 않는다. */
async function update(db: Db, roomId: string, now: number, must: boolean, change?: (tx: Db, room: Room) => Promise<void>) {
  await db.transaction(async (tx) => {
    const [row] = await tx.select().from(yutRooms).where(eq(yutRooms.id, roomId)).for("update", must ? {} : { skipLocked: true });
    if (!row) return;
    const before = await membersOf(tx, roomId), room: Room = { state: row.state as Saved, members: before.map((m) => ({ ...m })) }, old = JSON.stringify(row.state), actor = room.state.actor;
    const context = { now, roll };
    advance(room, context);
    await change?.(tx, room);
    advance(room, context);
    const state = room.state as Saved;
    if (state.actor !== actor) state.face = state.actor ? await getEquippedItems(tx, state.actor) : [];
    const gone = before.filter((m) => !room.members.some((o) => o.id === m.id)).map((m) => m.id);
    const moved = room.members.filter((m) => before.find((o) => o.id === m.id)?.team !== m.team);
    if (gone.length) await tx.delete(yutMembers).where(and(eq(yutMembers.roomId, roomId), inArray(yutMembers.userId, gone)));
    for (const m of moved) await tx.insert(yutMembers).values({ userId: m.id, roomId, team: m.team, name: m.name, seenAt: new Date(now) }).onConflictDoUpdate({ target: yutMembers.userId, set: { team: m.team, name: m.name } });
    await tx.update(yutRooms).set({ state, until: state.until, step: row.step + Number(JSON.stringify(state) !== old), roster: row.roster + Number(gone.length + moved.length > 0) }).where(eq(yutRooms.id, roomId));
  });
}

async function news(db: Db, roomId: string, known: { step: number; roster: number }, now: number): Promise<RoomNews> {
  const [row] = await db
    .select({ step: yutRooms.step, roster: yutRooms.roster, until: yutRooms.until, state: sql<Saved | null>`case when ${yutRooms.step} <> ${known.step} then ${yutRooms.state} end` })
    .from(yutRooms).where(eq(yutRooms.id, roomId));
  const { step, roster, until, state: s } = row!, result: RoomNews = { step, roster, left: Math.max(0, until - now) };
  if (roster !== known.roster) result.members = (await membersOf(db, roomId)).map(({ id, name, team }) => ({ id, name, team }));
  if (s) {
    const { phase, teams, size, turn, stage, actor, rolls, throws, winner, host, log, event } = s;
    const [person] = actor ? await db.select({ name: yutMembers.name }).from(yutMembers).where(eq(yutMembers.userId, actor)) : [];
    result.view = { phase, teams, size, turn, stage, actor, rolls, throws, winner, host, log, event, board: s.board.map((side) => side.map((p) => p.at)), actorName: person?.name ?? "컴퓨터", face: s.face ?? [], options: optionsNow(s), resting: Object.keys(s.missed).filter((id) => isResting(s, id)) };
  }
  return result;
}

export async function playRoom(db: Db, user: Pick<User, "id" | "nickname" | "role">, roomId: string, request: RoomRequest, now = Date.now()): Promise<RoomNews> {
  if (!findRoom(roomId)) throw new YutError("없는 마당이에요.");
  const { step, roster, ...action } = request;
  const find = async () => (await db.select({ step: yutRooms.step, until: yutRooms.until }).from(yutRooms).where(eq(yutRooms.id, roomId)))[0];
  let row = await find();
  if (!row) { await db.insert(yutRooms).values({ id: roomId, state: emptyRoom() }).onConflictDoNothing(); row = (await find())!; }
  // 있다고 알리는 일은 자기 줄만 바꾸므로 마당을 잠그지 않는다.
  await db.update(yutMembers).set({ seenAt: new Date(now) }).where(and(eq(yutMembers.userId, user.id), eq(yutMembers.roomId, roomId), sql`${yutMembers.seenAt} < ${new Date(now - SEEN_EVERY).toISOString()}::timestamptz`));
  if (action.kind === "look") {
    if (now >= row.until) await update(db, roomId, now, false);
    return news(db, roomId, { step, roster }, now);
  }
  if ((action.kind === "join" || action.kind === "start") && !(await isYutOpen(db))) throw new YutError("윷놀이는 지금 쉬는 중이에요.");
  await update(db, roomId, now, true, async (tx, room) => {
    if (action.kind === "join") {
      const [seat] = await tx.select({ roomId: yutMembers.roomId, seen: yutMembers.seenAt }).from(yutMembers).where(eq(yutMembers.userId, user.id));
      if (seat && seat.roomId !== roomId) {
        if (now - seat.seen.getTime() < ABSENT_MS) throw new YutError(`${findRoom(seat.roomId)?.title ?? "다른 마당"}에 들어 있어요. 그 마당에서 나온 뒤에 들어와 주세요.`);
        // 떠난 지 오래된 자리는 비운다. 그 마당은 다음 진행 때 사람이 없는 것을 안다.
        await tx.delete(yutMembers).where(eq(yutMembers.userId, user.id));
        await tx.update(yutRooms).set({ roster: sql`${yutRooms.roster} + 1` }).where(eq(yutRooms.id, seat.roomId));
      }
    }
    // 두 번 눌렀거나 늦게 도착한 선택이 다음 차례에 쓰이지 않게 한다.
    // 누가 드나드는 것은 상관없으므로 step이 아니라 event로 가린다.
    if ((action.kind === "throw" || action.kind === "move") && action.event !== room.state.event) throw new YutError("그사이 차례가 지났어요.");
    act(room, { now, roll }, { id: user.id, name: user.nickname!, leads: hasRole(user, "moderator") }, action);
    if (action.kind === "throw") await tx.insert(yutThrows).values({ userId: user.id, day: kstDate(new Date(now)), throws: 1 }).onConflictDoUpdate({ target: [yutThrows.userId, yutThrows.day], set: { throws: sql`${yutThrows.throws} + 1` } });
  });
  return news(db, roomId, { step, roster }, now);
}

/** 아무도 묻지 않아 멈춘 마당을 정리한다. 판 번호가 이어지도록 줄은 지우지 않는다. */
export async function sweepRooms(db: Db, now = Date.now()) {
  for (const { id } of await db.select({ id: yutRooms.id }).from(yutRooms).where(lt(yutRooms.until, now))) await update(db, id, now, false);
}

export interface RoomSummary { id: string; people: number; playing: boolean; mine: boolean }
export async function getRooms(db: Db, userId: string, now = Date.now()): Promise<RoomSummary[]> {
  const here = gt(yutMembers.seenAt, new Date(now - ABSENT_MS));
  const [people, rooms] = await Promise.all([
    db.select({ id: yutMembers.roomId, people: count(), mine: sql<boolean>`bool_or(${yutMembers.userId} = ${userId})` }).from(yutMembers).where(here).groupBy(yutMembers.roomId),
    db.select({ id: yutRooms.id, phase: sql<string>`${yutRooms.state}->>'phase'` }).from(yutRooms),
  ]);
  return ROOMS.map(({ id }) => { const p = people.find((x) => x.id === id); return { id, people: p?.people ?? 0, mine: p?.mine ?? false, playing: !!p && rooms.find((x) => x.id === id)?.phase === "play" }; });
}
/** 광장에 알릴 만한 마당. 두 사람 넘게 모인 곳 가운데 가장 많은 곳 */
export const getGathering = async (db: Db, userId: string) => (await getRooms(db, userId)).filter((r) => r.people > 1).sort((a, b) => b.people - a.people)[0] ?? null;
