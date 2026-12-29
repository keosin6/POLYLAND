import { chatInput, syncChat } from "@/modules/chat/chat";
import { RunError } from "@/modules/runs/runs";
import { respond } from "../runs/respond";

/** 채팅을 보내거나, 가리거나, 새 글을 받는다. */
export const POST = (request: Request) =>
  respond(request, (db, _userId, body, user) => {
    const parsed = chatInput.safeParse(body);
    if (!parsed.success) throw new RunError("illegal_input");
    return syncChat(db, user, parsed.data);
  });
