import { ApiError } from "@/games/api";
import type { DuelReply } from "@/app/api/duel/[id]/route";
import type { MatchReply } from "@/app/api/duel/route";
import type { DuelNews } from "@/modules/duel/duels";
import type { DuelAction } from "@/modules/duel/room";

async function post<T extends { ok: true } | { ok: false; message: string }>(path: string, body: unknown): Promise<Extract<T, { ok: true }>> {
  let response: Response;
  try { response = await fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }); } catch { throw new ApiError("network"); }
  const data = (await response.json().catch(() => null)) as T | null;
  if (response.status === 401) throw new ApiError("signed_out");
  if (!response.ok || !data) throw new ApiError("server_error");
  if (!data.ok) throw new Error((data as { message: string }).message);
  return data as Extract<T, { ok: true }>;
}
export const findRoom = async (game: string, setup: string, stake: number) => (await post<MatchReply>("/api/duel", { game, setup, stake })).id;
export const askDuel = async (id: string, step: number, action: { kind: "look" } | DuelAction): Promise<DuelNews> => (await post<DuelReply>(`/api/duel/${id}`, { ...action, step })).news;
export const messageOf = (e: unknown) => (e instanceof Error ? e.message : "문제가 생겼어요. 잠시 뒤 다시 시도해 주세요.");
