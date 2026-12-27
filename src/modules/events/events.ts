import { and, eq, inArray, isNotNull, sql } from "drizzle-orm";
import type { Db } from "@/db";
import { queryRows } from "@/db/rows";
import { eventRewards, items, settings, userItems, users } from "@/db/schema";
import { getCountedRuns } from "@/modules/missions/missions";
import { applyPoints, lockAccount } from "@/modules/points/ledger";
import { DEFAULT_OPENING, schedule, type EventMission, type EventPhase, type Scheduled } from "./catalog";

export class EventError extends Error {}
const KEY = "events";
export interface EventSettings { /** 개장일(한국 날짜) */ opening: string; /** 운영실에서 멈춘 이벤트 */ paused: string[] }

export async function getEventSettings(db: Db): Promise<EventSettings> {
  const [row] = await db.select({ value: settings.value }).from(settings).where(eq(settings.key, KEY));
  return { opening: DEFAULT_OPENING, paused: [], ...(row?.value as Partial<EventSettings> | undefined) };
}
export const saveEventSettings = (tx: Db, value: EventSettings, now = new Date()) =>
  tx.insert(settings).values({ key: KEY, value, updatedAt: now }).onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: now } });

export interface MissionView extends EventMission { progress: number; /** 보상을 받았다 */ done: boolean }
export interface EventView extends Omit<Scheduled, "event"> { id: string; title: string; summary: string; scene: string; paused: boolean; missions: MissionView[]; /** 채웠지만 받지 않은 보상의 수 */ ready: number }

const isClaimable = (phase: EventPhase) => phase === "live" || phase === "closing";

/** 이벤트 기간에 한 일을 센다. 진행도는 저장하지 않는다. */
async function measure(db: Db, userId: string, { event, start, end, first, last }: Scheduled): Promise<(m: EventMission) => number> {
  const from = start.toISOString(), to = end.toISOString();
  const [runs, [count]] = [
    await getCountedRuns(db, userId, start, end),
    await queryRows<Record<Exclude<EventMission["metric"], "runs" | "games" | "all">, number>>(db, sql`select
      (select count(*) from attendance where user_id = ${userId} and day between ${first} and ${last})::int as attend,
      (select count(*) from folk_errands where user_id = ${userId} and transaction_id is not null and day between ${first} and ${last})::int as errands,
      (select count(*) from point_transactions where user_id = ${userId} and reason = 'gift' and created_at >= ${from}::timestamptz and created_at < ${to}::timestamptz)::int as gifts,
      (select count(*) from duel_results where (first_id = ${userId} or second_id = ${userId}) and ended_at >= ${from}::timestamptz and ended_at < ${to}::timestamptz)::int as duels,
      (select coalesce(sum(throws), 0) from yut_throws where user_id = ${userId} and day between ${first} and ${last})::int as yut,
      (select count(*) from box_opens where user_id = ${userId} and created_at >= ${from}::timestamptz and created_at < ${to}::timestamptz)::int as boxes`),
  ];
  const of = (m: EventMission): number => {
    if (m.metric === "all") return event.missions.filter((o) => o.metric !== "all" && of(o) >= o.target).length;
    if (m.metric === "games") return new Set(runs.map((r) => r.gameId)).size;
    if (m.metric === "runs") return runs.filter((r) => !m.gameId || r.gameId === m.gameId).length;
    return count![m.metric];
  };
  return of;
}

async function view(db: Db, userId: string, s: Scheduled, paused: boolean, got: ReadonlySet<string>): Promise<EventView> {
  const { event, ...when } = s, open = !paused && isClaimable(s.phase), of = open ? await measure(db, userId, s) : () => 0;
  const missions = event.missions.map((m): MissionView => {
    const done = got.has(`${event.id}:${m.id}`);
    // 마지막 보상은 앞에서 이미 받은 미션도 채운 것으로 센다. 기록이 취소되어도 받은 보상은 그대로 둔다.
    const reached = m.metric === "all" ? event.missions.filter((o) => o.metric !== "all" && (got.has(`${event.id}:${o.id}`) || of(o) >= o.target)).length : of(m);
    return { ...m, done, progress: done ? m.target : Math.min(reached, m.target) };
  });
  return { ...when, id: event.id, title: event.title, summary: event.summary, scene: event.scene, paused, missions, ready: open ? missions.filter((m) => !m.done && m.progress >= m.target).length : 0 };
}

/** 이벤트와 내 진행도. wanted를 주면 그 이벤트만 센다. */
export async function getEvents(db: Db, userId: string, now = new Date(), wanted: (s: Scheduled) => boolean = () => true): Promise<EventView[]> {
  const { opening, paused } = await getEventSettings(db), list = schedule(opening, now).filter(wanted);
  if (!list.length) return [];
  const rows = await db.select({ e: eventRewards.eventId, m: eventRewards.missionId }).from(eventRewards).where(eq(eventRewards.userId, userId)), got = new Set(rows.map((r) => `${r.e}:${r.m}`));
  const views: EventView[] = [];
  for (const s of list) views.push(await view(db, userId, s, paused.includes(s.event.id), got));
  return views;
}

export interface Claimed { title: string; points: number; items: string[] }
/** 채운 미션의 보상을 모두 지급한다. 여러 번 불러도 한 번만 받는다. */
export async function claimEvent(db: Db, userId: string, eventId: string, now = new Date()): Promise<Claimed[]> {
  return db.transaction(async (tx) => {
    // 같은 사람이 동시에 누르면 차례로 처리한다.
    await lockAccount(tx, userId);
    const event = (await getEvents(tx, userId, now, (s) => s.event.id === eventId))[0];
    if (!event || event.paused || !isClaimable(event.phase)) throw new EventError("지금은 보상을 받을 수 없는 이벤트예요.");
    const claimed: Claimed[] = [];
    for (const m of event.missions.filter((m) => !m.done && m.progress >= m.target)) {
      const { transaction } = await applyPoints(tx, { userId, amount: m.points, reason: "event", idempotencyKey: `event:${userId}:${eventId}:${m.id}` });
      await tx.insert(eventRewards).values({ userId, eventId, missionId: m.id, points: m.points, grantedAt: now, transactionId: transaction.id });
      const ids = [...(m.items ?? [])];
      if (ids.length) await tx.insert(userItems).values(ids.map((itemId) => ({ userId, itemId, source: "event" as const, acquiredAt: now }))).onConflictDoNothing();
      const named = ids.length ? await tx.select({ name: items.name }).from(items).where(inArray(items.id, ids)) : [];
      claimed.push({ title: m.title, points: m.points, items: named.map((i) => i.name) });
    }
    return claimed;
  });
}

/** 끝난 이벤트에서 잊고 받지 않은 보상을 넣어 준다. 하루 한 번 부르고, 이레 동안 되풀이하므로 하루쯤 걸러도 된다. */
export async function settleEvents(db: Db, now = new Date()): Promise<number> {
  const { opening, paused } = await getEventSettings(db);
  const ended = schedule(opening, now).filter((s) => s.phase === "closing" && !paused.includes(s.event.id));
  if (!ended.length) return 0;
  const people = await db.select({ id: users.id }).from(users).where(and(eq(users.status, "active"), isNotNull(users.nickname)));
  let n = 0;
  for (const { event } of ended) for (const { id } of people) n += (await claimEvent(db, id, event.id, now)).length;
  return n;
}
