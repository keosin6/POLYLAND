import { z } from "zod";
import { playTable } from "@/modules/casino/tables";
import { badInput, reply } from "../../reply";

const input = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("look") }), z.object({ kind: z.literal("sit") }), z.object({ kind: z.literal("leave") }),
  z.object({ kind: z.literal("pick"), cards: z.tuple([z.int(), z.int()]).refine(([a, b]) => a !== b) }),
  z.object({ kind: z.literal("act"), step: z.int(), action: z.discriminatedUnion("kind", [z.object({ kind: z.literal("fold") }), z.object({ kind: z.literal("call") }), z.object({ kind: z.literal("raise"), to: z.int() })]) }),
]);

export const POST = async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;
  return reply(request, (db, user, body) => {
    const { data } = input.safeParse(body);
    if (!data) throw badInput();
    return playTable(db, { id: user.id, nickname: user.nickname! }, id, data);
  }, false);
};
