import { and, eq, inArray, ne, sql } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "@/db";
import { avatarEquips, userItems, users } from "@/db/schema";
import { colorEntries, HAIR_COLOR, STARTER_BASICS, STARTER_HAIR, STARTER_HAT, STARTER_OUTFITS } from "@/modules/avatar/catalog";
import { cleanName, comesFrom, nicknameCandidates } from "./nickname";

const input = z.object({
  hair: z.enum(STARTER_HAIR.map((i) => i.id)),
  outfit: z.enum(STARTER_OUTFITS.map((i) => i.id)),
  hat: z.boolean(),
  /** 없으면 고른 머리의 원래 색을 쓴다. */
  hairColor: z.string().regex(HAIR_COLOR).nullish(),
});

export type WelcomeResult = { ok: true } | { ok: false; message: string };

const isUnique = (error: unknown) => ((error as Error)?.cause as { code?: string } | undefined)?.code === "23505";

/** 이 회원이 쓸 수 있는 첫 번째 닉네임. 자기가 쓰던 이름은 비어 있는 것으로 본다. */
export async function pickNickname(db: Db, userId: string, discordName: string): Promise<string> {
  const candidates = nicknameCandidates(discordName);
  for (;;) {
    const batch = Array.from({ length: 50 }, () => candidates.next().value);
    const lower = sql<string>`lower(${users.nickname})`;
    const rows = await db.select({ name: lower }).from(users).where(and(inArray(lower, batch.map((n) => n.toLowerCase())), ne(users.id, userId)));
    const taken = new Set(rows.map((r) => r.name));
    const free = batch.find((n) => !taken.has(n.toLowerCase()));
    if (free) return free;
  }
}

/** 고른 사이에 다른 회원이 먼저 가져가면 다음 이름으로 다시 한다. 한 번 겹칠 때마다 누군가는 이름을 얻으므로 곧 끝난다. */
async function withNickname(db: Db, userId: string, discordName: string, save: (nickname: string) => Promise<void>) {
  for (let left = 50; ; left--) {
    const nickname = await pickNickname(db, userId, discordName);
    try {
      return await save(nickname);
    } catch (error) {
      if (!left || !isUnique(error)) throw error;
    }
  }
}

/**
 * 다시 로그인하거나 봇이 조직원인지 다시 확인할 때 디스코드의 새 이름을 닉네임에 반영한다. users.name은 지난번에 읽은 디스코드 이름이다.
 * 다듬은 이름이 그대로면 바꾸지 않는다. 그래서 겹쳐서 붙은 숫자가 로그인할 때마다 달라지지 않는다.
 */
export async function syncNickname(db: Db, userId: string, discordName: string): Promise<void> {
  const [user] = await db.select({ name: users.name, nickname: users.nickname }).from(users).where(eq(users.id, userId));
  if (!user?.nickname) return;
  if (cleanName(user.name) === cleanName(discordName) && comesFrom(user.nickname, discordName)) return;
  await withNickname(db, userId, discordName, async (nickname) => {
    await db.update(users).set({ name: discordName, nickname, updatedAt: sql`now()` }).where(and(eq(users.id, userId), eq(users.status, "active")));
  });
}

/** 첫 입장: 디스코드 이름으로 닉네임을 정하고 기본 아이템을 받아 입는다. 이미 마친 회원이 다시 보내면 아무것도 바꾸지 않는다. */
export async function completeWelcome(db: Db, userId: string, raw: unknown): Promise<WelcomeResult> {
  const parsed = input.safeParse(raw);
  if (!parsed.success) return { ok: false, message: "고른 모습을 확인하지 못했어요. 다시 골라 주세요." };
  const { hair, outfit, hat, hairColor } = parsed.data;
  const [user] = await db.select({ name: users.name }).from(users).where(eq(users.id, userId));
  if (!user) return { ok: false, message: "회원 정보를 찾지 못했어요. 다시 로그인해 주세요." };

  await withNickname(db, userId, user.name, (nickname) =>
    db.transaction(async (tx) => {
      const changed = await tx
        .update(users)
        .set({ nickname, status: "active", hairColor: hairColor ?? null, updatedAt: sql`now()` })
        .where(and(eq(users.id, userId), eq(users.status, "pending")))
        .returning({ id: users.id });
      if (!changed.length) return;
      const owned = [...STARTER_BASICS, ...STARTER_HAIR, ...STARTER_OUTFITS.filter((i) => i.id === outfit)];
      await tx.insert(userItems).values(owned.map(({ id }) => ({ userId, itemId: id, source: "starter" as const })));
      const worn = owned.filter((i) => (hat || i.id !== STARTER_HAT.id) && (i.slot !== "hair" || i.id === hair));
      await tx.insert(avatarEquips).values(worn.map(({ id, slot }) => ({ userId, itemId: id, slot })));
    }),
  );
  return { ok: true };
}

/** 입은 아이템 ID와 직접 정한 머리색. */
export async function getEquippedItems(db: Db, userId: string): Promise<string[]> {
  const rows = await db.select({ id: avatarEquips.itemId, hairColor: users.hairColor, outfitMain: users.outfitMain, outfitSub: users.outfitSub }).from(avatarEquips).innerJoin(users, eq(users.id, avatarEquips.userId)).where(eq(avatarEquips.userId, userId));
  return [...rows.map((r) => r.id), ...(rows[0] ? colorEntries(rows[0]) : [])];
}
