import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { games } from "@/db/schema";
import { GAME_CATALOG } from "@/games/catalog";
import { serverEnv } from "@/lib/env";

// 여러 번 실행해도 안전하다. 운영자가 바꾼 enabled 값은 덮어쓰지 않는다.
const client = postgres(serverEnv().DATABASE_URL, { max: 1 });
try {
  const rows = GAME_CATALOG.map(({ id, title, scoreOrder }) => ({ id, title, scoreOrder }));
  await drizzle(client)
    .insert(games)
    .values(rows)
    .onConflictDoUpdate({ target: games.id, set: { title: sql`excluded.title`, scoreOrder: sql`excluded.score_order` } });
  console.log(`게임 ${rows.length}종을 동기화했습니다.`);
} finally {
  await client.end();
}
