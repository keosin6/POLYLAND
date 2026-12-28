"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/db";
import { requireUser } from "@/modules/auth/session";
import { markSeen } from "@/modules/notices/notices";

export async function seeNotices(until: number) {
  const user = await requireUser();
  if (typeof until !== "number" || !Number.isFinite(until) || until <= 0) return;
  await markSeen(getDb(), user.id, until);
  revalidatePath("/");
}
