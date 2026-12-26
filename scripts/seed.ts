import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import * as schema from "@/db/schema";
import { GAME_CATALOG } from "@/games/catalog";
import { connect } from "@/db/connect";
import { serverEnv } from "@/lib/env";
import { ACHIEVEMENTS } from "@/modules/achievements/catalog";
import { MISSIONS } from "@/modules/missions/catalog";
import { ITEMS } from "@/modules/avatar/catalog";
import { CASINO_ID } from "@/modules/casino/config";
import { DUEL_ID } from "@/modules/duel/games";
import { YUT_ID } from "@/modules/yut/config";
import { grantStarterHair } from "@/modules/avatar/wardrobe";

// 여러 번 실행해도 안전하다. 운영자가 바꾼 게임과 미션의 공개 여부, 판매 기간, 한정 수량은 덮어쓰지 않는다.
const client = connect(serverEnv().DATABASE_URL, { max: 1 });
try {
  // 도박장, 윷놀이, 대결은 미니게임이 아니지만, 운영실에서 여닫을 수 있게 같은 표에 넣는다.
  const rows = [...GAME_CATALOG.map(({ id, title, scoreOrder }) => ({ id, title, scoreOrder })), { id: CASINO_ID, title: "도박장", scoreOrder: "desc" as const }, { id: DUEL_ID, title: "대결", scoreOrder: "desc" as const }, { id: YUT_ID, title: "윷놀이", scoreOrder: "desc" as const }];
  const db = drizzle(client, { schema });
  const { achievements, games, items, missions } = schema;
  await db
    .insert(games)
    .values(rows)
    .onConflictDoUpdate({ target: games.id, set: { title: sql`excluded.title`, scoreOrder: sql`excluded.score_order` } });
  await db
    .insert(items)
    .values(ITEMS.map(({ id, slot, name, rarity, price, stockLimit, saleEndsAt }) => ({ id, slot, name, rarity, price, stockLimit, saleEndsAt })))
    .onConflictDoUpdate({ target: items.id, set: { slot: sql`excluded.slot`, name: sql`excluded.name`, rarity: sql`excluded.rarity`, price: sql`excluded.price` } });
  console.log(`아이템 ${ITEMS.length}종을 동기화했습니다.`);
  await grantStarterHair(db);
  await db
    .insert(missions)
    .values([...MISSIONS])
    .onConflictDoUpdate({
      target: missions.id,
      set: { period: sql`excluded.period`, title: sql`excluded.title`, metric: sql`excluded.metric`, filter: sql`excluded.filter`, target: sql`excluded.target`, rewardPoints: sql`excluded.reward_points` },
    });
  await db
    .insert(achievements)
    .values([...ACHIEVEMENTS])
    .onConflictDoUpdate({
      target: achievements.id,
      set: {
        gameId: sql`excluded.game_id`, title: sql`excluded.title`, description: sql`excluded.description`, metric: sql`excluded.metric`, filter: sql`excluded.filter`,
        target: sql`excluded.target`, rewardPoints: sql`excluded.reward_points`, rewardItemId: sql`excluded.reward_item_id`, hidden: sql`excluded.hidden`,
      },
    });
  console.log(`업적 ${ACHIEVEMENTS.length}종을 동기화했습니다.`);
  console.log(`미션 ${MISSIONS.length}종을 동기화했습니다.`);
  console.log(`게임 ${rows.length}종을 동기화했습니다.`);
} finally {
  await client.end();
}
