import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "@/db";
import { queryRows } from "@/db/rows";
import { plazaPresence } from "@/db/schema";
import { getEquippedItems } from "@/modules/profile/profile";
import { groundOf, SPACE_IDS } from "@/world/rooms";
import { TRAIL_POINTS, type TrailPoint } from "@/world/walker";

/** 한 달에 처리할 위치 요청. Vercel 무료 한도(한 달 100만 번)의 60%라 다른 화면이 쓸 몫이 남는다. */
export const MONTHLY_REQUESTS = 600_000;
/** 설날 같은 행사 날에는 하루 평균의 세 배까지 쓴다. */
const BUSY_DAY = 3;

/** 오늘 쓸 수 있는 요청 수. 남은 몫을 남은 날로 나누므로, 며칠 많이 써도 한 달 한도를 넘지 않는다. */
export function todayLimit(usedBefore: number, daysLeft: number): number {
  const left = Math.max(0, MONTHLY_REQUESTS - usedBefore);
  return Math.floor(Math.min(left, (left / daysLeft) * BUSY_DAY));
}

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
  }).refine(({ room, trail }) => { const g = groundOf(room); return trail.every(([, x, z]) => x >= g.x0 && x <= g.x1 && z >= g.z0 && z <= g.z1); }),
]);

export interface Person { nickname: string; look: string[]; trail: TrailPoint[] }
/** wait는 다음 요청까지 기다릴 시간(ms). null이면 오늘은 더 보내지 않는다. */
export interface PlazaState { wait: number | null; people: Person[] }

/** 사람이 많거나 오늘 몫을 많이 썼을수록 뜸하게, 혼자거나 가만히 있어도 뜸하게 묻게 한다. */
export function waitFor(requests: number, limit: number, others: number, idle: number): number | null {
  if (requests > limit) return null;
  const crowd = others > 25 ? 6000 : others > 10 ? 4000 : others > 3 ? 2000 : others ? 1000 : 3000;
  const saving = requests > limit * 0.85 ? 12_000 : requests > limit * 0.65 ? 6000 : requests > limit * 0.45 ? 2000 : 0;
  // 서서 구경하는 사람은 두 배로 뜸하게 묻는다. 모두 서 있으면 브라우저가 스스로 더 늦춘다.
  return Math.max(crowd, saving, [0, others ? Math.min(crowd * 2, 5000) : 5000, 20_000][idle]!);
}

export async function syncPlaza(db: Db, user: { id: string; nickname: string }, raw: z.output<typeof plazaInput>): Promise<PlazaState> {
  if ("leave" in raw) {
    // 방을 옮길 때는 새 방의 소식이 먼저 올 수 있다. 떠난 방에 있을 때만 지운다.
    await db.delete(plazaPresence).where(and(eq(plazaPresence.userId, user.id), eq(plazaPresence.room, raw.room)));
    return { wait: null, people: [] };
  }
  const [usage] = await queryRows<{ requests: number; before: number; daysLeft: number }>(db, sql`
    insert into plaza_usage (day, requests) values ((now() at time zone 'Asia/Seoul')::date, 1)
    on conflict (day) do update set requests = plaza_usage.requests + 1
    returning requests,
      (select coalesce(sum(u.requests), 0)::int from plaza_usage u where u.day >= date_trunc('month', plaza_usage.day)::date and u.day < plaza_usage.day) as before,
      ((date_trunc('month', plaza_usage.day) + interval '1 month')::date - plaza_usage.day)::int as "daysLeft"`);
  const limit = todayLimit(usage!.before, usage!.daysLeft);
  if (usage!.requests > limit) {
    await db.delete(plazaPresence).where(eq(plazaPresence.userId, user.id));
    return { wait: null, people: [] };
  }
  const rows = await queryRows<Person>(db, sql`
    select p.nickname, p.look, p.trail from plaza_presence p join users u on u.id = p.user_id
    where p.room = ${raw.room} and p.active_until > now() and p.user_id <> ${user.id} and u.status = 'active'
    order by p.active_until desc limit 60`);
  const wait = waitFor(usage!.requests, limit, rows.length, raw.idle);
  const activeUntil = sql`now() + ${(wait ?? 0) * 2 + 5000} * interval '1 millisecond'`;
  const update = { room: raw.room, trail: raw.trail as TrailPoint[], activeUntil };
  const known = raw.enter ? [] : await db.update(plazaPresence).set(update).where(eq(plazaPresence.userId, user.id)).returning({ id: plazaPresence.userId });
  if (!known.length) {
    const fresh = { ...update, nickname: user.nickname, look: await getEquippedItems(db, user.id) };
    await db.insert(plazaPresence).values({ userId: user.id, ...fresh }).onConflictDoUpdate({ target: plazaPresence.userId, set: fresh });
  }
  return { wait, people: rows };
}
