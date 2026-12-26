"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb } from "@/db";
import { requireUser } from "@/modules/auth/session";
import { openBox, type OpenBoxResult } from "@/modules/shop/box";

const input = z.object({ boxId: z.string().max(40), requestId: z.uuid(), price: z.int().positive() });

export async function openMyBox(boxId: unknown, requestId: unknown, price: unknown): Promise<OpenBoxResult> {
  const user = await requireUser();
  const parsed = input.safeParse({ boxId, requestId, price });
  if (!parsed.success) return { ok: false, message: "상자를 확인하지 못했어요. 화면을 새로 고쳐 주세요." };
  const result = await openBox(getDb(), user.id, parsed.data.boxId, parsed.data.requestId, parsed.data.price);
  revalidatePath("/", "layout");
  return result;
}
