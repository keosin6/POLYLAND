"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb } from "@/db";
import { requireUser } from "@/modules/auth/session";
import { purchaseItem, type PurchaseResult } from "@/modules/shop/shop";

const input = z.object({ itemId: z.string().max(80), price: z.int().positive() });

export async function buyItem(itemId: unknown, price: unknown): Promise<PurchaseResult> {
  const user = await requireUser();
  const parsed = input.safeParse({ itemId, price });
  if (!parsed.success) return { ok: false, message: "고른 아이템을 확인하지 못했어요. 다시 골라 주세요." };
  const result = await purchaseItem(getDb(), user.id, parsed.data.itemId, parsed.data.price);
  // 실패했을 때도 바뀐 가격이나 품절을 바로 보여 준다.
  revalidatePath("/", "layout");
  return result;
}
