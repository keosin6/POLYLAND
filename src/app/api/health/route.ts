import { sql } from "drizzle-orm";
import { getDb } from "@/db";

export const dynamic = "force-dynamic";

/** 배포와 모니터링용 상태 확인. 원인은 서버 로그에만 남긴다. */
export async function GET() {
  try {
    await getDb().execute(sql`select 1`);
    return Response.json({ app: "ok", database: "ok" });
  } catch (error) {
    console.error("DB 상태 확인 실패", error);
    return Response.json({ app: "ok", database: "unavailable" }, { status: 503 });
  }
}
