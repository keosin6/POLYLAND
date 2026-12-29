import { sql } from "drizzle-orm";
import type { Db } from "@/db";
import { queryRows } from "@/db/rows";

/** 한 달에 처리할 위치와 채팅 요청. Vercel 무료 한도(한 달 100만 번)의 60%라 다른 화면이 쓸 몫이 남는다. */
export const MONTHLY_REQUESTS = 600_000;
/** 설날 같은 행사 날에는 하루 평균의 세 배까지 쓴다. */
const BUSY_DAY = 3;

/** 오늘 쓸 수 있는 요청 수. 남은 몫을 남은 날로 나누므로, 며칠 많이 써도 한 달 한도를 넘지 않는다. */
export function todayLimit(usedBefore: number, daysLeft: number): number {
  const left = Math.max(0, MONTHLY_REQUESTS - usedBefore);
  return Math.floor(Math.min(left, (left / daysLeft) * BUSY_DAY));
}
/** 오늘 몫을 많이 썼을수록 뜸하게 묻게 하는 간격(ms). 다 썼으면 null이다. */
export const savingOf = (requests: number, limit: number) => (requests > limit ? null : requests > limit * 0.85 ? 12_000 : requests > limit * 0.65 ? 6000 : requests > limit * 0.45 ? 2000 : 0);

/** 요청 하나를 세면서, 새 채팅이 있는지도 한 번에 본다. */
export async function countRequest(db: Db): Promise<{ requests: number; limit: number; /** 가장 새 채팅의 번호 */ latest: number; /** 방금 가린 채팅 */ gone: number[] }> {
  const [usage] = await queryRows<{ requests: number; before: number; daysLeft: number; latest: number; gone: number[] }>(db, sql`
    insert into plaza_usage (day, requests) values ((now() at time zone 'Asia/Seoul')::date, 1)
    on conflict (day) do update set requests = plaza_usage.requests + 1
    returning requests,
      (select coalesce(sum(u.requests), 0)::int from plaza_usage u where u.day >= date_trunc('month', plaza_usage.day)::date and u.day < plaza_usage.day) as before,
      ((date_trunc('month', plaza_usage.day) + interval '1 month')::date - plaza_usage.day)::int as "daysLeft",
      (select coalesce(max(id), 0)::float8 from chat_messages) as latest,
      (select coalesce(json_agg(id), '[]') from chat_messages where hidden_at > now() - interval '2 minutes') as gone`);
  const { requests, before, daysLeft, latest, gone } = usage!;
  return { requests, limit: todayLimit(before, daysLeft), latest, gone };
}
