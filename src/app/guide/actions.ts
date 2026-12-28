"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { requireUser } from "@/modules/auth/session";
import { setGuided } from "@/modules/guide/guide";

export async function finishGuide() {
  await setGuided(getDb(), (await requireUser()).id);
  revalidatePath("/");
}

export async function restartGuide() {
  await setGuided(getDb(), (await requireUser()).id, true);
  revalidatePath("/");
  redirect("/");
}
