"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/db";
import { requireUser } from "@/modules/auth/session";
import { claimEvent, EventError, type Claimed } from "@/modules/events/events";
import { claimWelcomeGift } from "@/modules/events/welcome";

export async function claim(eventId: string): Promise<{ claimed: Claimed[]; message?: string }> {
  const user = await requireUser();
  try {
    const claimed = await claimEvent(getDb(), user.id, String(eventId));
    revalidatePath("/", "layout");
    return { claimed };
  } catch (error) {
    if (error instanceof EventError) return { claimed: [], message: error.message };
    throw error;
  }
}

export async function takeWelcomeGift(): Promise<void> {
  const user = await requireUser();
  await claimWelcomeGift(getDb(), user.id);
  revalidatePath("/", "layout");
}
