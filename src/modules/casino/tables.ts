import { randomInt } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import type { Db } from "@/db";
import { casinoTables, casinoTransfers, duelResults, users } from "@/db/schema";
import { queryRows } from "@/db/rows";
import { getEquippedItems } from "@/modules/profile/profile";
import { CasinoError, closeRound, getRounds, openRound } from "./bank";
import { BUY_IN, findTable, TABLES, type TableConfig } from "./config";
import { act, advance, chipsOn, emptyTable, leave, needsWork, noEffects, pick, sit, viewTable, type Action, type TableState, type TableView } from "./table";

const roll = (max: number) => randomInt(max);
const SEEN_EVERY = 15_000;
export type TableRequest = { kind: "look" } | { kind: "sit" } | { kind: "leave" } | { kind: "act"; step: number; action: Action } | { kind: "pick"; cards: [number, number] };

const configOf = (id: string): TableConfig => { const config = findTable(id); if (!config) throw new CasinoError("없는 탁자예요."); return config; };

async function load(db: Db, id: string): Promise<TableState> {
  const [row] = await db.select({ state: casinoTables.state }).from(casinoTables).where(eq(casinoTables.id, id));
  return (row?.state as TableState | undefined) ?? emptyTable();
}

/**
 * 탁자를 잠그고 밀린 진행을 마친 뒤 change를 적용해 저장한다. 일어난 사람의 칩은 같은 트랜잭션에서 포인트로 돌려준다.
 * 언제나 탁자를 먼저, 포인트 계정을 나중에(회원 id 순서로) 잠가 서로 기다리는 일이 없게 한다.
 */
async function update(db: Db, config: TableConfig, now: number, change?: (tx: Db, state: TableState, context: Parameters<typeof advance>[1]) => Promise<void>): Promise<TableState> {
  return db.transaction(async (tx) => {
    await tx.insert(casinoTables).values({ id: config.id, state: emptyTable() }).onConflictDoNothing();
    const [row] = await tx.select().from(casinoTables).where(eq(casinoTables.id, config.id)).for("update");
    const state = row!.state as TableState, effects = noEffects(), context = { config, now, roll, effects };
    advance(state, context);
    await change?.(tx, state, context);
    advance(state, context);
    await tx.update(casinoTables).set({ state, chips: config.real ? chipsOn(state) : 0, updatedAt: new Date(now) }).where(eq(casinoTables.id, config.id));
    const rounds = new Map((effects.out.length ? await getRounds(tx, effects.out.flatMap((o) => o.round ?? [])) : []).map((r) => [r.id, r]));
    for (const { round, stack } of [...effects.out].sort((a, b) => (a.id < b.id ? -1 : 1))) if (round) await closeRound(tx, rounds.get(round)!, stack, { table: config.id }, new Date(now));
    if (effects.transfers.length) await tx.insert(casinoTransfers).values(effects.transfers.map((t) => ({ tableId: config.id, fromUser: t.from, toUser: t.to, amount: t.amount, createdAt: new Date(now) })));
    return state;
  });
}

export async function playTable(db: Db, user: { id: string; nickname: string }, tableId: string, request: TableRequest, now = Date.now()): Promise<TableView> {
  const config = configOf(tableId);
  if (request.kind === "look") {
    const state = await load(db, tableId), mine = state.seats.find((x) => x?.id === user.id);
    // 볼 일만 있으면 잠그지 않는다. 앉아 있는 사람은 가끔 아직 있다고 알린다.
    if (!needsWork(state, config, now) && !(mine && now - mine.seen > SEEN_EVERY)) return viewTable(state, config, user.id, now);
  }
  const look = request.kind === "sit" ? await getEquippedItems(db, user.id) : [];
  const state = await update(db, config, now, async (tx, s, context) => {
    const mine = s.seats.find((x) => x?.id === user.id);
    if (mine) mine.seen = now;
    if (request.kind === "leave") leave(s, context, user.id);
    if (request.kind === "sit" && !mine) {
      const full = () => new CasinoError("빈자리가 없어요. 구경하다가 자리가 나면 앉아 주세요.");
      if (!s.seats.some((x) => !x || x.bot)) throw full();
      const round = await openRound(tx, user.id, config.game, config.real ? BUY_IN : 0, { table: config.id }, new Date(now));
      if (!sit(s, { id: user.id, name: user.nickname, look, bot: false, seen: now, round: round.id }, now)) throw full();
    }
    if (request.kind === "pick") {
      if (!mine) throw new CasinoError("먼저 자리에 앉아 주세요.");
      mine.missed = 0;
      try { pick(s, context, user.id, request.cards); } catch { throw new CasinoError("패를 고르는 시간이 지났어요."); }
    }
    if (request.kind === "act") {
      if (!mine || s.step !== request.step) throw new CasinoError("그사이 차례가 지났어요.");
      mine.missed = 0;
      try { act(s, context, user.id, request.action); } catch { throw new CasinoError("지금은 할 수 없는 선택이에요."); }
    }
  });
  return viewTable(state, config, user.id, now);
}

/** 밀린 진행이 있는 탁자를 모두 정리한다. 아무도 보지 않는 탁자에 칩이 묶여 있지 않게 한다. */
export async function sweepTables(db: Db, now = Date.now()) {
  const rows = await db.select().from(casinoTables);
  for (const row of rows) { const config = findTable(row.id); if (config && needsWork(row.state as TableState, config, now)) await update(db, config, now); }
}

export interface TableSummary { id: string; people: string[]; playing: boolean; mine: boolean }
export async function getTables(db: Db, userId: string, now = Date.now()): Promise<TableSummary[]> {
  await sweepTables(db, now);
  const rows = new Map((await db.select().from(casinoTables)).map((r) => [r.id, r.state as TableState]));
  return TABLES.map(({ id }) => {
    const state = rows.get(id) ?? emptyTable(), people = state.seats.filter((x) => x && !x.bot);
    return { id, people: people.map((x) => x!.name), playing: !!state.hand, mine: people.some((x) => x!.id === userId) };
  });
}

export const FLOW_LEAST = 300;
/** 탁자와 1대1 대결에서 두 사람 사이에 한쪽으로 많이 옮겨 간 포인트. 부정행위라는 뜻은 아니다. */
export interface Flow { fromId: string; toId: string; from: string; to: string; amount: number; hands: number }
export const getFlows = (db: Db, since: Date, least = FLOW_LEAST): Promise<Flow[]> =>
  queryRows<Flow>(db, sql`
    with pairs as (
      select least(from_user, to_user) as a, greatest(from_user, to_user) as b, sum(case when from_user < to_user then amount else -amount end) as net, count(*) as hands
      from (
        select from_user, to_user, amount from ${casinoTransfers} where created_at >= ${since.toISOString()}::timestamptz
        union all
        select case when winner_id = first_id then second_id else first_id end, winner_id, stake from ${duelResults} where stake > 0 and winner_id is not null and ended_at >= ${since.toISOString()}::timestamptz
      ) moved group by 1, 2
    )
    select f.id as "fromId", t.id as "toId", f.nickname as "from", t.nickname as "to", abs(p.net)::int as amount, p.hands::int as hands
    from pairs p join ${users} f on f.id = case when p.net > 0 then p.a else p.b end join ${users} t on t.id = case when p.net > 0 then p.b else p.a end
    where abs(p.net) >= ${least} and f.nickname is not null and t.nickname is not null order by abs(p.net) desc limit 30`);
