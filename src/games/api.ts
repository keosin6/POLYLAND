import type { RunErrorCode, RunResult, StartedRun, TurnReply } from "@/modules/runs/runs";
import type { ReplayLog } from "./sdk/types";

type ApiErrorCode = RunErrorCode | "signed_out" | "bad_origin" | "too_large" | "server_error" | "network";

const MESSAGES: Record<ApiErrorCode, string> = {
  unknown_game: "지금은 할 수 없는 게임이에요.",
  closed: "점검 중인 게임이에요. 다른 게임을 먼저 즐겨 주세요.",
  too_many: "새 판을 너무 빨리 열고 있어요. 1분 뒤에 다시 시작해 주세요.",
  not_found: "판을 찾지 못했어요. 새 판을 시작해 주세요.",
  ended: "이미 닫힌 판이에요. 다른 창에서 새 판을 열었거나 시간이 오래 지났어요.",
  illegal_input: "서버와 판의 상태가 달라졌어요. 새 판을 시작해 주세요.",
  signed_out: "로그인이 풀렸어요. 다시 들어와 주세요.",
  bad_origin: "주소가 달라 요청을 처리하지 못했어요. 폴리랜드 주소로 다시 접속해 주세요.",
  too_large: "판이 너무 길어 기록하지 못했어요.",
  server_error: "서버에서 문제가 생겼어요. 잠시 뒤 다시 시도해 주세요.",
  network: "서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.",
};

export class ApiError extends Error {
  constructor(readonly code: ApiErrorCode) {
    super(MESSAGES[code]);
  }
  /** 같은 요청을 다시 보내면 성공할 수 있는 오류. */
  get retryable() {
    return this.code === "network" || this.code === "server_error";
  }
}

async function post<T>(path: string, body: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/runs${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  } catch {
    throw new ApiError("network");
  }
  const data = await response.json().catch(() => null);
  if (response.ok && data) return data as T;
  const code = (data as { error?: string } | null)?.error;
  throw new ApiError(code && Object.hasOwn(MESSAGES, code) ? (code as ApiErrorCode) : "server_error");
}

export const startRun = (gameId: string, mode: string) => post<StartedRun>("", { gameId, mode });
export const sendInput = (runId: string, input: unknown) => post<TurnReply>(`/${runId}/input`, { input });
export const syncRun = (runId: string) => post<TurnReply>(`/${runId}/sync`, {});
export const finishRun = (runId: string, log: ReplayLog) => post<RunResult>(`/${runId}/finish`, log);
