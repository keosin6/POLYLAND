import { drizzle } from "drizzle-orm/postgres-js";
import { connect } from "@/db/connect";
import * as schema from "@/db/schema";
import { serverEnv } from "@/lib/env";
import { auditPoints } from "@/modules/points/audit";

// 매일 한 번 실행한다. 어긋난 것이 있으면 종료 코드 1로 끝나 예약 작업이 실패로 표시된다.
const client = connect(serverEnv().DATABASE_URL, { max: 1 });
try {
  const { problems, issued, spent, held } = await auditPoints(drizzle(client, { schema }));
  const n = (v: number) => v.toLocaleString("ko-KR");
  console.log(`지급 ${n(issued)}, 사용 ${n(spent)}, 회원 보유 ${n(held)} 포인트`);
  for (const p of problems) console.error(`어긋남: ${p.check} (${p.subject}) 예상 ${n(p.expected)}, 실제 ${n(p.actual)}`);
  if (problems.length) process.exitCode = 1;
  else console.log("원장, 잔액, 게임 보상, 구매 내역이 모두 맞습니다.");
} finally {
  await client.end();
}
