import { z } from "zod";
import { findMatch } from "@/modules/duel/duels";
import { findDuel } from "@/modules/duel/games";
import { DuelError, STAKES } from "@/modules/duel/room";
import { respond } from "../runs/respond";

const input = z.object({ game: z.string().max(20), setup: z.string().max(10), stake: z.literal(STAKES) });
export type MatchReply = { ok: true; id: string } | { ok: false; message: string };

export const POST = (request: Request) =>
  respond(request, async (db, userId, body): Promise<MatchReply> => {
    const { data } = input.safeParse(body), game = findDuel(data?.game ?? "");
    if (!data || !game) return { ok: false, message: "요청을 확인하지 못했어요. 화면을 새로 고쳐 주세요." };
    try {
      return { ok: true, id: await findMatch(db, userId, game.id, data.setup, data.stake) };
    } catch (error) {
      if (error instanceof DuelError) return { ok: false, message: error.message };
      throw error;
    }
  });
