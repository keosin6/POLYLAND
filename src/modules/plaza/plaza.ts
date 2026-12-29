import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "@/db";
import { queryRows } from "@/db/rows";
import { plazaPresence } from "@/db/schema";
import type { Role } from "@/modules/auth/roles";
import { readChat } from "@/modules/chat/chat";
import type { ChatNews } from "@/modules/chat/config";
import { getEquippedItems } from "@/modules/profile/profile";
import { countRequest, savingOf } from "./usage";
import { groundOf, SPACE_IDS } from "@/world/rooms";
import { TRAIL_POINTS, type TrailPoint } from "@/world/walker";

const point = z.tuple([z.number().int().nonnegative(), z.number(), z.number()]);
const room = z.enum(SPACE_IDS).default("plaza");
export const plazaInput = z.union([
  z.object({ leave: z.literal(true), room }),
  z.object({
    room,
    trail: z.array(point).min(1).max(TRAIL_POINTS),
    /** 광장을 새로 열었다. 닉네임과 옷을 다시 읽는다. */
    enter: z.boolean(),
    /** 가만히 있은 정도. 1은 30초, 2는 5분 넘게 */
    idle: z.number().int().min(0).max(2),
    /** 마지막으로 받은 채팅. 채팅을 모르는 예전 화면은 보내지 않는다. */
    since: z.number().int().nonnegative().optional(),
  }).refine(({ room, trail }) => { const g = groundOf(room); return trail.every(([, x, z]) => x >= g.x0 && x <= g.x1 && z >= g.z0 && z <= g.z1); }),
]);

export interface Person { nickname: string; look: string[]; trail: TrailPoint[] }
/** wait는 다음 요청까지 기다릴 시간(ms). null이면 오늘은 더 보내지 않는다. */
export interface PlazaState { wait: number | null; people: Person[]; /** 새 채팅이 없으면 없다. */ chat?: ChatNews }

/** 사람이 많거나 오늘 몫을 많이 썼을수록 뜸하게, 혼자거나 가만히 있어도 뜸하게 묻게 한다. */
export function waitFor(requests: number, limit: number, others: number, idle: number): number | null {
  const saving = savingOf(requests, limit);
  if (saving === null) return null;
  const crowd = others > 25 ? 6000 : others > 10 ? 4000 : others > 3 ? 2000 : others ? 1000 : 3000;
  // 서서 구경하는 사람은 두 배로 뜸하게 묻는다. 모두 서 있으면 브라우저가 스스로 더 늦춘다.
  return Math.max(crowd, saving, [0, others ? Math.min(crowd * 2, 5000) : 5000, 20_000][idle]!);
}

export async function syncPlaza(db: Db, user: { id: string; nickname: string; role: Role }, raw: z.output<typeof plazaInput>): Promise<PlazaState> {
  if ("leave" in raw) {
    // 방을 옮길 때는 새 방의 소식이 먼저 올 수 있다. 떠난 방에 있을 때만 지운다.
    await db.delete(plazaPresence).where(and(eq(plazaPresence.userId, user.id), eq(plazaPresence.room, raw.room)));
    return { wait: null, people: [] };
  }
  const usage = await countRequest(db), { requests, limit } = usage;
  if (requests > limit) {
    await db.delete(plazaPresence).where(eq(plazaPresence.userId, user.id));
    return { wait: null, people: [] };
  }
  const rows = await queryRows<Person>(db, sql`
    select p.nickname, p.look, p.trail from plaza_presence p join users u on u.id = p.user_id
    where p.room = ${raw.room} and p.active_until > now() and p.user_id <> ${user.id} and u.status = 'active'
    order by p.active_until desc limit 60`);
  const wait = waitFor(requests, limit, rows.length, raw.idle);
  const activeUntil = sql`now() + ${(wait ?? 0) * 2 + 5000} * interval '1 millisecond'`;
  const update = { room: raw.room, trail: raw.trail as TrailPoint[], activeUntil };
  const known = raw.enter ? [] : await db.update(plazaPresence).set(update).where(eq(plazaPresence.userId, user.id)).returning({ id: plazaPresence.userId });
  if (!known.length) {
    const fresh = { ...update, nickname: user.nickname, look: await getEquippedItems(db, user.id) };
    await db.insert(plazaPresence).values({ userId: user.id, ...fresh }).onConflictDoUpdate({ target: plazaPresence.userId, set: fresh });
  }
  const chat = raw.since === undefined ? null : await readChat(db, user, raw.since, usage);
  return { wait, people: rows, ...(chat && { chat }) };
}
