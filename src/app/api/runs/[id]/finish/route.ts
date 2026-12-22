import { z } from "zod";
import { finishRun, REPLAY_LIMITS, RunError } from "@/modules/runs/runs";
import { respond } from "../../respond";

const log = z.object({
  events: z.array(z.object({ tick: z.number(), input: z.unknown() })).max(REPLAY_LIMITS.maxEvents),
  endTick: z.number(),
});

export const POST = async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;
  return respond(request, (db, userId, body) => {
    if (!z.uuid().safeParse(id).success) throw new RunError("not_found");
    const parsed = log.safeParse(body);
    if (!parsed.success) throw new RunError("illegal_input");
    return finishRun(db, userId, id, parsed.data);
  });
};
