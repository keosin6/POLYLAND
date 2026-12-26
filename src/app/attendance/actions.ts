"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/db";
import { checkIn } from "@/modules/attendance/attendance";
import { requireUser } from "@/modules/auth/session";

export async function checkInToday(): Promise<{ reward: number; streak: number; granted: boolean }> {
  const user = await requireUser();
  const { reward, streak, granted } = await checkIn(getDb(), user.id);
  revalidatePath("/", "layout");
  return { reward, streak, granted };
}
