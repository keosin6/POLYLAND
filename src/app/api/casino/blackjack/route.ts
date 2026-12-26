import { z } from "zod";
import { BLACKJACK_MOVES } from "@/modules/casino/blackjack";
import { BETS } from "@/modules/casino/config";
import { moveBlackjack, startBlackjack } from "@/modules/casino/solo";
import { badInput, reply } from "../reply";

const input = z.discriminatedUnion("do", [
  z.object({ do: z.literal("start"), bet: z.literal(BETS) }),
  z.object({ do: z.literal("move"), id: z.uuid(), move: z.enum(BLACKJACK_MOVES), count: z.int() }),
]);

export const POST = (request: Request) =>
  reply(request, (db, user, body) => {
    const { data } = input.safeParse(body);
    if (!data) throw badInput();
    return data.do === "start" ? startBlackjack(db, user.id, data.bet) : moveBlackjack(db, user.id, data.id, data.move, data.count);
  }, true, (view) => (view.outcome && view.bet ? view.id : null));
