import { z } from "zod";
import { BETS } from "@/modules/casino/config";
import { MAX_MULTIPLIER } from "@/modules/casino/crash";
import { startCrash, takeCrash, watchCrash } from "@/modules/casino/solo";
import { badInput, reply } from "../reply";

/** 결과를 기다리는 요청은 길어야 30초쯤 걸린다. */
export const maxDuration = 60;

const input = z.discriminatedUnion("do", [
  z.object({ do: z.literal("start"), bet: z.literal(BETS), auto: z.number().min(1.1).max(MAX_MULTIPLIER).multipleOf(0.01).nullable() }),
  z.object({ do: z.literal("take"), id: z.uuid() }),
  z.object({ do: z.literal("watch"), id: z.uuid() }),
]);

export const POST = (request: Request) =>
  reply(request, (db, user, body) => {
    const { data } = input.safeParse(body);
    if (!data) throw badInput();
    if (data.do === "start") return startCrash(db, user.id, data.bet, data.auto);
    return data.do === "take" ? takeCrash(db, user.id, data.id) : watchCrash(db, user.id, data.id);
  }, true, (view) => (view.done && view.bet ? view.id : null));
