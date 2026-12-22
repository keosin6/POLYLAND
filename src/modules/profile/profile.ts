import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "@/db";
import { avatarEquips, userItems, users } from "@/db/schema";
import { STARTER_BASICS, STARTER_HAIR, STARTER_HAT, STARTER_OUTFITS } from "@/modules/avatar/catalog";
import { checkNickname } from "./nickname";

const input = z.object({
  nickname: z.string().max(100),
  hair: z.enum(STARTER_HAIR.map((i) => i.id)),
  outfit: z.enum(STARTER_OUTFITS.map((i) => i.id)),
  hat: z.boolean(),
});

export type WelcomeResult = { ok: true } | { ok: false; message: string };

const isUnique = (error: unknown) => ((error as Error)?.cause as { code?: string } | undefined)?.code === "23505";

/** 첫 입장: 닉네임을 정하고 기본 아이템을 받아 입는다. 이미 마친 회원이 다시 보내면 아무것도 바꾸지 않는다. */
export async function completeWelcome(db: Db, userId: string, raw: unknown): Promise<WelcomeResult> {
  const parsed = input.safeParse(raw);
  if (!parsed.success) return { ok: false, message: "고른 모습을 확인하지 못했어요. 다시 골라 주세요." };
  const nickname = checkNickname(parsed.data.nickname);
  if (!nickname.ok) return nickname;
  const { hair, outfit, hat } = parsed.data;

  try {
    await db.transaction(async (tx) => {
      const changed = await tx
        .update(users)
        .set({ nickname: nickname.value, status: "active", updatedAt: sql`now()` })
        .where(and(eq(users.id, userId), eq(users.status, "pending")))
        .returning({ id: users.id });
      if (!changed.length) return;
      const owned = [...STARTER_BASICS, ...STARTER_HAIR.filter((i) => i.id === hair), ...STARTER_OUTFITS.filter((i) => i.id === outfit)];
      await tx.insert(userItems).values(owned.map(({ id }) => ({ userId, itemId: id, source: "starter" as const })));
      const worn = owned.filter((i) => hat || i.id !== STARTER_HAT.id);
      await tx.insert(avatarEquips).values(worn.map(({ id, slot }) => ({ userId, itemId: id, slot })));
    });
    return { ok: true };
  } catch (error) {
    if (isUnique(error)) return { ok: false, message: "이미 다른 조직원이 쓰는 닉네임이에요. 다른 이름을 정해 주세요." };
    throw error;
  }
}

export async function getEquippedItems(db: Db, userId: string): Promise<string[]> {
  const rows = await db.select({ id: avatarEquips.itemId }).from(avatarEquips).where(eq(avatarEquips.userId, userId));
  return rows.map((r) => r.id);
}
