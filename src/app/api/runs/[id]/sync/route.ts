import { z } from "zod";
import { RunError, syncRun } from "@/modules/runs/runs";
import { respond } from "../../respond";

export const POST = async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;
  return respond(request, (db, userId) => {
    if (!z.uuid().safeParse(id).success) throw new RunError("not_found");
    return syncRun(db, userId, id);
  });
};
