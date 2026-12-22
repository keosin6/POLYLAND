"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/db";
import { requireUser } from "@/modules/auth/session";
import { saveLook, type SaveLookResult } from "@/modules/avatar/wardrobe";

export async function saveMyLook(items: unknown): Promise<SaveLookResult> {
  const user = await requireUser();
  const result = await saveLook(getDb(), user.id, items);
  if (result.ok) revalidatePath("/", "layout");
  return result;
}
