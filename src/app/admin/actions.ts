"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/db";
import { AdminError, changeSuspension, revokeRecord, setEventPaused, setGameEnabled, setOpeningDay } from "@/modules/admin/admin";
import { requireRole, type Member } from "@/modules/auth/session";

export type AdminResult = { ok: boolean; message: string } | null;
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

/** 운영 화면의 모든 변경이 거치는 길. 역할은 요청마다 다시 확인한다. */
async function run(work: (actor: Member) => Promise<string>): Promise<AdminResult> {
  const actor = await requireRole("moderator");
  try {
    const message = await work(actor);
    revalidatePath("/", "layout");
    return { ok: true, message };
  } catch (error) {
    if (error instanceof AdminError) return { ok: false, message: error.message };
    throw error;
  }
}

export async function manage(_: AdminResult, form: FormData): Promise<AdminResult> {
  const action = String(form.get("action")), target = String(form.get("target")), reason = form.get("reason");
  return run(async (actor) => {
    const db = getDb();
    if (action === "open" || action === "close") {
      await setGameEnabled(db, actor, target, action === "open", reason);
      return action === "open" ? "게임을 열었어요." : "게임을 닫았어요.";
    }
    if (action === "pause" || action === "resume") {
      await setEventPaused(db, actor, target, action === "pause", reason);
      return action === "pause" ? "이벤트를 멈췄어요." : "이벤트를 다시 열었어요.";
    }
    if (action === "opening") {
      await setOpeningDay(db, actor, form.get("day"), reason);
      return "개장일을 바꿨어요. 이벤트 일정도 함께 옮겼어요.";
    }
    if (!UUID.test(target)) throw new AdminError("대상을 찾을 수 없어요.");
    if (action === "suspend" || action === "restore") {
      await changeSuspension(db, actor, target, action === "suspend", reason);
      return action === "suspend" ? "정지했어요. 모든 기기에서 로그아웃돼요." : "정지를 풀었어요.";
    }
    if (action !== "revoke") throw new AdminError("알 수 없는 요청이에요.");
    const { reward, collected } = await revokeRecord(db, actor, target, reason);
    return `기록을 취소했어요. 보상 ${reward}포인트 가운데 ${collected}포인트를 회수했어요.`;
  });
}
