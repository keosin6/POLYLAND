import type { SQL } from "drizzle-orm";
import type { Db } from "./index";

/** 직접 쓴 SQL의 결과 행. 드라이버마다 다른 반환 모양을 맞춘다. 숫자는 ::float8이나 ::int로 바꿔서 고른다. */
export async function queryRows<T>(db: Db, query: SQL): Promise<T[]> {
  const result = (await db.execute(query)) as unknown as T[] | { rows: T[] };
  return Array.isArray(result) ? [...result] : result.rows;
}
