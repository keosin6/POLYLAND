import type { Db } from "@/db";
import { getDb } from "@/db";
import { authEnv } from "@/lib/env";
import { getCurrentUser, type User } from "@/modules/auth/session";
import { RunError, type RunErrorCode } from "@/modules/runs/runs";

const MAX_BODY = 1_500_000;
const STATUS: Record<RunErrorCode, number> = { unknown_game: 404, closed: 403, too_many: 429, not_found: 404, ended: 409, illegal_input: 400 };
const fail = (error: string, status: number) => Response.json({ error }, { status });

/** 게임과 광장 API의 공통 관문: 출처, 로그인, 본문 크기를 확인하고 오류를 응답으로 바꾼다. */
export async function respond(request: Request, handle: (db: Db, userId: string, body: unknown, user: User) => Promise<unknown>): Promise<Response> {
  const user = await getCurrentUser();
  if (!user || user.status !== "active") return fail("signed_out", 401);
  if (request.headers.get("origin") !== new URL(authEnv().APP_URL).origin) return fail("bad_origin", 403);
  if (Number(request.headers.get("content-length") ?? Infinity) > MAX_BODY) return fail("too_large", 413);
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail("illegal_input", 400);
  }
  try {
    return Response.json(await handle(getDb(), user.id, body, user));
  } catch (error) {
    if (error instanceof RunError) return fail(error.code, STATUS[error.code]);
    console.error("요청을 처리하지 못했습니다", error);
    return fail("server_error", 500);
  }
}
