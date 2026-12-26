import { z } from "zod";
import { RAID_KEYS, RAID_LENGTH, RAID_SLIPS } from "@/modules/casino/raid";
import { finishRaid, startRaid } from "@/modules/casino/raids";
import { badInput, reply } from "../reply";

const input = z.discriminatedUnion("do", [
  z.object({ do: z.literal("start"), id: z.uuid() }),
  z.object({ do: z.literal("finish"), id: z.uuid(), pressed: z.array(z.enum(RAID_KEYS)).max(RAID_LENGTH + RAID_SLIPS + 1) }),
]);

export const POST = (request: Request) =>
  reply(request, (db, user, body) => {
    const { data } = input.safeParse(body);
    if (!data) throw badInput();
    return data.do === "start" ? startRaid(db, user.id, data.id) : finishRaid(db, user.id, data.id, data.pressed);
  });
