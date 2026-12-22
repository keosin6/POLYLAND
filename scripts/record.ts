import { eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import { connect } from "@/db/connect";
import * as schema from "@/db/schema";
import { findGame, formatScore } from "@/games/catalog";
import { serverEnv } from "@/lib/env";
import { formatKst } from "@/lib/time";
import { getRecentRuns } from "@/modules/runs/runs";
import { revokeRun } from "@/modules/runs/revoke";

// 기록 관리 도구. 운영 화면에서도 같은 일을 할 수 있다.
const [action, target, ...reason] = process.argv.slice(2);
if (!target || !(action === "list" || (action === "revoke" && reason.length))) {
  console.error("사용법: pnpm record list <닉네임>\n        pnpm record revoke <판 ID> <사유>");
  process.exit(1);
}
const client = connect(serverEnv().DATABASE_URL, { max: 1 });
try {
  const db = drizzle(client, { schema });
  if (action === "list") {
    const [user] = await db.select().from(schema.users).where(eq(sql`lower(${schema.users.nickname})`, target.toLowerCase()));
    if (!user) throw new Error(`닉네임을 찾을 수 없습니다: ${target}`);
    for (const r of await getRecentRuns(db, user.id, 30)) {
      const game = findGame(r.gameId);
      console.log([r.id, formatKst(r.endedAt), game?.title ?? r.gameId, r.mode, game ? formatScore(game, r.score) : r.score].join("  "));
    }
  } else {
    if (!/^[0-9a-f-]{36}$/.test(target)) throw new Error("판 ID의 형식이 맞지 않습니다. pnpm record list로 확인하세요.");
    const { reward, collected, wasBest, lostAchievements } = await revokeRun(db, target, { actorId: null, reason: reason.join(" ") });
    console.log(`기록을 취소했습니다. 보상 ${reward}포인트 가운데 ${collected}포인트를 회수했습니다.${wasBest ? " 최고 기록을 다시 계산했습니다." : ""}`);
    if (lostAchievements.length) console.log(`함께 취소한 업적: ${lostAchievements.join(", ")}`);
  }
} catch (error) {
  console.error((error as Error).message);
  process.exitCode = 1;
} finally {
  await client.end();
}
