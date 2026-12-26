import type { Db } from "@/db";
import type { User } from "@/modules/auth/session";
import { CasinoError, getCasinoDay } from "@/modules/casino/bank";
import { callRaid, type RaidView } from "@/modules/casino/raids";
import { getBalance } from "@/modules/points/ledger";
import { respond } from "../runs/respond";

export type CasinoReply<T> = { ok: true; view: T; balance: number; /** 오늘 더 걸 수 있는 포인트 */ left: number; /** 이 판이 끝나며 출동한 경찰 */ raid?: RaidView | null } | { ok: false; message: string };

/** 도박장 API의 공통 응답. 거절 이유는 그대로 보여 줄 수 있는 문장이다. */
export const reply = <T>(request: Request, handle: (db: Db, user: User, body: unknown) => Promise<T>, withMoney = true, /** 포인트를 걸고 끝난 판이면 그 번호. 경찰이 출동할 수 있다. */ ended: (view: T) => string | null = () => null) =>
  respond(request, async (db, userId, body, user): Promise<CasinoReply<T>> => {
    try {
      const view = await handle(db, user, body);
      if (!withMoney) return { ok: true, view, balance: 0, left: 0 };
      const round = ended(view), raid = round ? await callRaid(db, userId, round) : null;
      const [balance, day] = await Promise.all([getBalance(db, userId), getCasinoDay(db, userId)]);
      return { ok: true, view, balance, left: day.left, raid };
    } catch (error) {
      if (error instanceof CasinoError) return { ok: false, message: error.message };
      throw error;
    }
  });
export const badInput = () => new CasinoError("요청을 확인하지 못했어요. 화면을 새로 고쳐 주세요.");
