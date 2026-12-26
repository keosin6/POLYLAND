import { z } from "zod";
import { isGift, type GiftId } from "@/modules/folk/catalog";
import { FolkError, visitResident, type FolkResult } from "@/modules/folk/folk";
import { InsufficientPointsError } from "@/modules/points/ledger";
import { RunError } from "@/modules/runs/runs";
import { respond } from "../runs/respond";

export type FolkReply = ({ ok: true } & FolkResult) | { ok: false; message: string };
const resident = z.string().max(40);
const input = z.discriminatedUnion("kind", [
  z.object({ kind: z.enum(["greet", "accept", "deliver"]), resident }),
  z.object({ kind: z.literal("gift"), resident, gift: z.custom<GiftId>((v) => typeof v === "string" && isGift(v)) }),
]);

/** 주민과 인사하고, 심부름을 맡고 전하고, 선물한다. */
export const POST = (request: Request) =>
  respond(request, async (db, userId, body): Promise<FolkReply> => {
    const parsed = input.safeParse(body);
    if (!parsed.success) throw new RunError("illegal_input");
    try {
      return { ok: true, ...(await visitResident(db, userId, parsed.data)) };
    } catch (error) {
      if (error instanceof InsufficientPointsError) return { ok: false, message: "포인트가 모자라요." };
      if (error instanceof FolkError) return { ok: false, message: error.message };
      throw error;
    }
  });
