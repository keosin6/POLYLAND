import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { games, items } from "@/db/schema";
import { GAME_CATALOG } from "@/games/catalog";
import { serverEnv } from "@/lib/env";
import { ITEMS } from "@/modules/avatar/catalog";

// 여러 번 실행해도 안전하다. 운영자가 바꾼 게임 공개 여부, 판매 기간, 한정 수량은 덮어쓰지 않는다.
const client = postgres(serverEnv().DATABASE_URL, { max: 1 });
try {
  const rows = GAME_CATALOG.map(({ id, title, scoreOrder }) => ({ id, title, scoreOrder }));
  const db = drizzle(client);
  await db
    .insert(games)
    .values(rows)
    .onConflictDoUpdate({ target: games.id, set: { title: sql`excluded.title`, scoreOrder: sql`excluded.score_order` } });
  await db
    .insert(items)
    .values(ITEMS.map(({ id, slot, name, rarity, price, stockLimit }) => ({ id, slot, name, rarity, price, stockLimit })))
    .onConflictDoUpdate({ target: items.id, set: { name: sql`excluded.name`, rarity: sql`excluded.rarity`, price: sql`excluded.price` } });
  console.log(`아이템 ${ITEMS.length}종을 동기화했습니다.`);
  console.log(`게임 ${rows.length}종을 동기화했습니다.`);
} finally {
  await client.end();
}
