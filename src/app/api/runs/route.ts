import { z } from "zod";
import { RunError, startRun } from "@/modules/runs/runs";
import { respond } from "./respond";

const input = z.object({ gameId: z.string().max(40), mode: z.string().max(40) });

export const POST = (request: Request) =>
  respond(request, (db, userId, body) => {
    const parsed = input.safeParse(body);
    if (!parsed.success) throw new RunError("illegal_input");
    return startRun(db, userId, parsed.data.gameId, parsed.data.mode);
  });
