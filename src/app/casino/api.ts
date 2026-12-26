import { ApiError } from "@/games/api";
import type { CasinoReply } from "../api/casino/reply";

/** 경찰이 출동하면 이 이름의 사건으로 알린다. RaidGuard가 듣는다. */
export const RAID_EVENT = "polyland:raid";

/** 도박장 요청. 거절되거나 연결이 끊기면 보여 줄 문장을 담은 오류를 던진다. */
export async function ask<T>(path: string, body: unknown): Promise<{ view: T; balance: number; left: number }> {
  let response: Response;
  try {
    response = await fetch(`/api/casino/${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  } catch {
    throw new ApiError("network");
  }
  const data = (await response.json().catch(() => null)) as CasinoReply<T> | null;
  if (response.status === 401) throw new ApiError("signed_out");
  if (!response.ok || !data) throw new ApiError("server_error");
  if (!data.ok) throw new Error(data.message);
  if (data.raid) dispatchEvent(new CustomEvent(RAID_EVENT, { detail: data.raid }));
  return data;
}
export const messageOf = (error: unknown) => (error instanceof Error ? error.message : "문제가 생겼어요. 잠시 뒤 다시 시도해 주세요.");
