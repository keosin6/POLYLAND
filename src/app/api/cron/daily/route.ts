import { createHash, timingSafeEqual } from "node:crypto";
import { getDb } from "@/db";
import { runDaily } from "@/modules/ops/daily";

export const dynamic = "force-dynamic";

const digest = (text: string) => createHash("sha256").update(text).digest();

/** 예약 작업이 하루 한 번 부른다(vercel.json). CRON_SECRET을 모르면 실행되지 않는다. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const given = request.headers.get("authorization") ?? "";
  if (!secret || secret.length < 16 || !timingSafeEqual(digest(given), digest(`Bearer ${secret}`))) return new Response(null, { status: 401 });
  const problems = await runDaily(getDb());
  return Response.json({ problems });
}
