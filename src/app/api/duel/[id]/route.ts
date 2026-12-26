import { z } from "zod";
import { playDuel, type DuelNews } from "@/modules/duel/duels";
import { DuelError } from "@/modules/duel/room";
import { respond } from "../../runs/respond";

const step = z.int(), setup = z.string().max(10);
const input = z.discriminatedUnion("kind", [
  z.object({ kind: z.enum(["look", "leave", "resign", "draw"]), step }),
  z.object({ kind: z.literal("sit"), setup, step }), z.object({ kind: z.literal("again"), setup, step }),
  // 수의 모양은 놀이마다 달라서 규칙이 accept로 확인한다.
  z.object({ kind: z.literal("move"), moves: z.int(), move: z.record(z.string().max(10), z.int()), step }),
]);
export type DuelReply = { ok: true; news: DuelNews } | { ok: false; message: string };

export const POST = async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;
  return respond(request, async (db, userId, body): Promise<DuelReply> => {
    const { data } = input.safeParse(body);
    if (!data || !z.uuid().safeParse(id).success) return { ok: false, message: "요청을 확인하지 못했어요. 화면을 새로 고쳐 주세요." };
    try {
      return { ok: true, news: await playDuel(db, userId, id, data) };
    } catch (error) {
      if (error instanceof DuelError) return { ok: false, message: error.message };
      throw error;
    }
  });
};
