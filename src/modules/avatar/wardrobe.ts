import { and, eq, inArray, notInArray, sql } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "@/db";
import { avatarEquips, items, userItems, users } from "@/db/schema";
import { dyeIn, HAIR_COLOR, isDye, STARTER_HAIR } from "./catalog";
import { AVATAR_SLOTS } from "./slots";

export type SaveLookResult = { ok: true } | { ok: false; message: string };

const look = z.array(z.string().max(80)).max(AVATAR_SLOTS.length + 3);

export async function getOwnedItems(db: Db, userId: string): Promise<string[]> {
  const rows = await db.select({ id: userItems.itemId }).from(userItems).where(eq(userItems.userId, userId)).orderBy(userItems.acquiredAt, userItems.itemId);
  return rows.map((r) => r.id);
}

/** 기본 머리를 모든 회원에게 준다. 기본 머리가 늘면 다음 시드 때 기존 회원도 받는다. */
export async function grantStarterHair(db: Db): Promise<void> {
  const ids = sql.join(STARTER_HAIR.map((i) => sql`${i.id}`), sql`, `);
  await db.execute(sql`
    insert into user_items (user_id, item_id, source)
    select u.id, i.id, 'starter' from users u cross join items i
    where u.status in ('active', 'suspended') and i.id in (${ids})
    on conflict do nothing`);
}

/** 입은 모습 전체를 바꾼다. 목록에 없는 칸은 벗고, 직접 정한 색이 없으면 머리와 옷의 원래 색으로 돌아간다. 하나라도 입을 수 없으면 아무것도 바꾸지 않는다. */
export async function saveLook(db: Db, userId: string, raw: unknown): Promise<SaveLookResult> {
  const parsed = look.safeParse(raw);
  if (!parsed.success) return { ok: false, message: "고른 모습을 확인하지 못했어요. 다시 골라 주세요." };
  const entries = [...new Set(parsed.data)], colors = entries.filter((e) => HAIR_COLOR.test(e)), dyes = entries.filter(isDye), ids = entries.filter((e) => !HAIR_COLOR.test(e) && !isDye(e));
  if (colors.length > 1) return { ok: false, message: "머리색은 하나만 고를 수 있어요." };
  if (dyes.length !== Number(!!dyeIn(dyes, "main")) + Number(!!dyeIn(dyes, "sub"))) return { ok: false, message: "옷 색은 주 색상과 부 색상을 하나씩만 고를 수 있어요." };
  return db.transaction(async (tx) => {
    // 두 창에서 동시에 저장해도 차례대로 처리한다.
    await tx.select({ id: users.id }).from(users).where(eq(users.id, userId)).for("no key update");
    const owned = ids.length
      ? await tx.select({ itemId: items.id, slot: items.slot }).from(userItems).innerJoin(items, eq(items.id, userItems.itemId)).where(and(eq(userItems.userId, userId), inArray(items.id, ids)))
      : [];
    if (owned.length !== ids.length) return { ok: false, message: "가지고 있지 않은 아이템이 섞여 있어요. 화면을 새로 고쳐 주세요." };
    const slots = owned.map((i) => i.slot);
    if (new Set(slots).size !== slots.length) return { ok: false, message: "한 칸에는 하나만 입을 수 있어요." };
    if (!slots.includes("face")) return { ok: false, message: "얼굴은 바꿀 수만 있고 비울 수는 없어요." };

    // 옷을 벗으면 옷 색도 지운다.
    const dressed = slots.includes("outfit");
    await tx.update(users).set({ hairColor: colors[0] ?? null, outfitMain: (dressed && dyeIn(dyes, "main")) || null, outfitSub: (dressed && dyeIn(dyes, "sub")) || null }).where(eq(users.id, userId));
    await tx.delete(avatarEquips).where(and(eq(avatarEquips.userId, userId), notInArray(avatarEquips.slot, slots)));
    await tx
      .insert(avatarEquips)
      .values(owned.map((i) => ({ userId, ...i })))
      .onConflictDoUpdate({ target: [avatarEquips.userId, avatarEquips.slot], set: { itemId: sql`excluded.item_id`, equippedAt: sql`now()` } });
    return { ok: true };
  });
}
