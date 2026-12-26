"use server";

import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { getCurrentUser } from "@/modules/auth/session";
import { completeWelcome } from "@/modules/profile/profile";

export async function submitWelcome(_previous: string | null, form: FormData): Promise<string | null> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const result = await completeWelcome(getDb(), user.id, {
    hair: form.get("hair"),
    outfit: form.get("outfit"),
    hat: form.get("hat") === "on",
    hairColor: form.get("hairColor"),
  });
  if (!result.ok) return result.message;
  redirect("/");
}
