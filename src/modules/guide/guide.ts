import { eq, sql } from "drizzle-orm";
import type { Db } from "@/db";
import { queryRows } from "@/db/rows";
import { users } from "@/db/schema";

export interface FirstSteps { attended: boolean; played: boolean; met: boolean; got: boolean }

/** 처음 해 볼 것 가운데 이미 한 것. 따로 적어 두지 않고 남은 기록으로 안다. */
export async function getFirstSteps(db: Db, userId: string): Promise<FirstSteps> {
  const [row] = await queryRows<FirstSteps>(db, sql`
    select exists(select 1 from attendance where user_id = ${userId}) as attended,
      exists(select 1 from game_runs where user_id = ${userId} and status = 'verified') as played,
      exists(select 1 from folk_bonds where user_id = ${userId}) as met,
      exists(select 1 from box_opens where user_id = ${userId}) or exists(select 1 from purchases where user_id = ${userId}) as got`);
  return row!;
}

/** 광장의 처음 안내를 마쳤거나 닫았다고 적는다. again이면 다시 보이게 한다. */
export const setGuided = (db: Db, userId: string, again = false) => db.update(users).set({ guidedAt: again ? null : sql`now()` }).where(eq(users.id, userId));
