import { z } from "zod";
import { BETS } from "@/modules/casino/config";
import { isQuick } from "@/modules/casino/quick";
import { moveStep, playQuick, startStep, type QuickView, type StepView } from "@/modules/casino/solo";
import { isStep, TRAPS } from "@/modules/casino/steps";
import { badInput, reply } from "../reply";

const quick = z.object({ bet: z.literal(BETS), pick: z.string().max(10) });
const steps = z.discriminatedUnion("do", [
  z.object({ do: z.literal("start"), bet: z.literal(BETS), traps: z.literal(TRAPS) }),
  z.object({ do: z.literal("move"), id: z.uuid(), count: z.int(), move: z.union([z.enum(["up", "down", "take"]), z.int()]) }),
]);

/** 슬롯머신, 룰렛처럼 바로 끝나는 놀이와 하이로우, 보물 상자처럼 한 걸음씩 가는 놀이 */
export async function POST(request: Request, { params }: { params: Promise<{ game: string }> }) {
  const { game } = await params;
  return reply<QuickView | StepView>(request, (db, user, body) => {
    if (isQuick(game)) {
      const { data } = quick.safeParse(body);
      if (data) return playQuick(db, user.id, game, data.bet, data.pick);
    } else if (isStep(game)) {
      const { data } = steps.safeParse(body);
      if (data) return data.do === "start" ? startStep(db, user.id, game, data.bet, data.traps) : moveStep(db, user.id, game, data.id, data.move, data.count);
    }
    throw badInput();
  }, true, (view) => (view.bet && ("detail" in view || view.over) ? view.id : null));
}
