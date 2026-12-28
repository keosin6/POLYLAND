"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/db";
import { requireUser } from "@/modules/auth/session";
import { markRepliesRead, sendSuggestion, SuggestionError } from "@/modules/suggestions/suggestions";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

export async function suggest(form: FormData): Promise<{ ok: boolean; message: string }> {
  const user = await requireUser(), id = String(form.get("id"));
  if (!UUID.test(id)) return { ok: false, message: "화면을 새로 고친 뒤 다시 보내 주세요." };
  try {
    await sendSuggestion(getDb(), user.id, id, { kind: form.get("kind"), body: form.get("body") });
  } catch (error) {
    if (error instanceof SuggestionError) return { ok: false, message: error.message };
    throw error;
  }
  revalidatePath("/", "layout");
  return { ok: true, message: "잘 받았어요. 답장이 오면 광장에서 알려 드릴게요." };
}

export async function readReplies(until: number) {
  const user = await requireUser();
  if (typeof until !== "number" || !Number.isFinite(until) || until <= 0) return;
  await markRepliesRead(getDb(), user.id, until);
  revalidatePath("/");
}
