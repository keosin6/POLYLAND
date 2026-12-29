import { plazaInput, syncPlaza } from "@/modules/plaza/plaza";
import { RunError } from "@/modules/runs/runs";
import { respond } from "../runs/respond";

/** 내가 걸은 길을 알리고 함께 있는 사람들의 길을 받는다. */
export const POST = (request: Request) =>
  respond(request, (db, _userId, body, user) => {
    const parsed = plazaInput.safeParse(body);
    if (!parsed.success) throw new RunError("illegal_input");
    return syncPlaza(db, { id: user.id, nickname: user.nickname!, role: user.role }, parsed.data);
  });
