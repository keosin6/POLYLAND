import { z } from "zod";
import { applyInput, RunError } from "@/modules/runs/runs";
import { respond } from "../../respond";

export const POST = async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;
  return respond(request, (db, userId, body) => {
    if (!z.uuid().safeParse(id).success) throw new RunError("not_found");
    return applyInput(db, userId, id, (body as { input?: unknown } | null)?.input);
  });
};
