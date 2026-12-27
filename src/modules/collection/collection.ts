import { and, eq, ne } from "drizzle-orm";
import type { Db } from "@/db";
import { achievements, items, userItems } from "@/db/schema";
import { boxOf } from "@/modules/avatar/boxes";
import { eventOf, schedule } from "@/modules/events/catalog";
import { getEventSettings } from "@/modules/events/events";

export interface DexEntry {
  id: string;
  acquiredAt: Date | null;
  /** 아직 없는 아이템을 얻는 방법. */
  source: string;
  /** 지금은 얻을 방법이 없다. 달성률에서 뺀다. */
  gone: boolean;
}

/** 칭호를 뺀 모든 아이템과 보유 여부. 아직 팔지 않는 아이템은 숨긴다. */
export async function getDex(db: Db, userId: string, now = new Date()): Promise<DexEntry[]> {
  const rows = await db
    .select({ item: items, acquiredAt: userItems.acquiredAt, achievement: achievements.title, hidden: achievements.hidden })
    .from(items)
    .leftJoin(userItems, and(eq(userItems.itemId, items.id), eq(userItems.userId, userId)))
    .leftJoin(achievements, eq(achievements.rewardItemId, items.id))
    .where(ne(items.slot, "title"));
  const events = new Map(schedule((await getEventSettings(db)).opening, now).map((s) => [s.event.id, s]));
  return rows.flatMap(({ item, acquiredAt, achievement, hidden }) => {
    if (!acquiredAt && item.saleStartsAt && item.saleStartsAt > now) return [];
    if (achievement) return [{ id: item.id, acquiredAt, source: hidden && !acquiredAt ? "숨은 업적 보상" : `업적 '${achievement}' 보상`, gone: false }];
    const box = boxOf(item.id);
    if (box) return [{ id: item.id, acquiredAt, source: `${box.name}에서 나와요`, gone: false }];
    const event = eventOf(item.id);
    if (event) {
      const { phase, first } = events.get(event.id)!, [, month, day] = first.split("-").map(Number);
      return [{ id: item.id, acquiredAt, source: phase === "upcoming" ? `${month}월 ${day}일부터 '${event.title}' 이벤트에서` : phase === "live" ? `지금 '${event.title}' 이벤트에서` : "이벤트가 끝났어요", gone: phase !== "live" }];
    }
    if (item.price === null) return [{ id: item.id, acquiredAt, source: "첫 입장 선물", gone: false }];
    const ended = !!item.saleEndsAt && item.saleEndsAt <= now, soldOut = item.stockLimit !== null && item.stockSold >= item.stockLimit;
    return [{ id: item.id, acquiredAt, source: ended ? "판매가 끝났어요" : soldOut ? "모두 팔렸어요" : `상점에서 ${item.price.toLocaleString("ko-KR")}포인트`, gone: ended || soldOut }];
  });
}

export function completion(entries: readonly DexEntry[]) {
  const reachable = entries.filter((e) => e.acquiredAt || !e.gone);
  return { owned: reachable.filter((e) => e.acquiredAt).length, total: reachable.length };
}
