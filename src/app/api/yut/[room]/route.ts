import { z } from "zod";
import { playRoom, type RoomNews } from "@/modules/yut/rooms";
import { YutError } from "@/modules/yut/room";
import { respond } from "../../runs/respond";

const known = { step: z.int(), roster: z.int() };
const simple = <K extends string>(kind: K) => z.object({ kind: z.literal(kind), ...known });
const input = z.discriminatedUnion("kind", [
  simple("look"), simple("leave"), simple("back"), simple("shuffle"), simple("start"), simple("stop"),
  z.object({ kind: z.literal("throw"), event: z.int(), ...known }),
  z.object({ kind: z.literal("join"), team: z.int().min(0).max(3).nullable(), ...known }),
  z.object({ kind: z.literal("setup"), teams: z.int().min(2).max(4), size: z.union([z.literal(2), z.literal(4)]), ...known }),
  z.object({ kind: z.literal("move"), event: z.int(), piece: z.int().min(0).max(3), roll: z.union([z.literal(-1), z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]), ...known }),
]);
export type YutReply = { ok: true; news: RoomNews } | { ok: false; message: string };

export const POST = async (request: Request, { params }: { params: Promise<{ room: string }> }) => {
  const { room } = await params;
  return respond(request, async (db, _, body, user): Promise<YutReply> => {
    const { data } = input.safeParse(body);
    if (!data) return { ok: false, message: "요청을 확인하지 못했어요. 화면을 새로 고쳐 주세요." };
    try {
      return { ok: true, news: await playRoom(db, user, room, data) };
    } catch (error) {
      if (error instanceof YutError) return { ok: false, message: error.message };
      throw error;
    }
  });
};
