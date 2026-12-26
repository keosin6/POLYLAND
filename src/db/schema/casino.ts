import { sql } from "drizzle-orm";
import { bigint, check, index, integer, jsonb, pgTable, text, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { at, users } from "./identity";

/**
 * 도박장에서 건 한 번. 혼자 하는 놀이는 한 판이 한 행이고, 섯다와 포커는 자리에 앉아서 일어날 때까지가 한 행이다.
 * 1대1 대결에 건 포인트도 여기에 함께 남겨, 하루 손실 상한을 도박장과 합쳐서 센다.
 * bet은 낸 포인트, payout은 돌려받은 포인트다. 연습으로 하면 둘 다 0이다. payout이 비어 있으면 아직 진행 중이다.
 */
export const casinoRounds = pgTable(
  "casino_rounds",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "restrict" }),
    game: text().notNull(),
    bet: integer().notNull(),
    payout: integer(),
    state: jsonb(),
    startedAt: at("started_at").notNull().defaultNow(),
    endedAt: at("ended_at"),
  },
  (t) => [
    uniqueIndex("casino_rounds_one_active").on(t.userId, t.game).where(sql`${t.payout} is null`),
    index("casino_rounds_history").on(t.userId, t.startedAt.desc()),
    check("casino_rounds_amounts", sql`${t.bet} >= 0 and (${t.payout} is null or ${t.payout} >= 0)`),
    check("casino_rounds_ended", sql`(${t.payout} is null) = (${t.endedAt} is null)`),
    check("casino_rounds_game", sql`${t.game} in ('crash', 'blackjack', 'seotda', 'poker', 'slots', 'roulette', 'dice', 'race', 'plinko', 'hilo', 'chests', 'duel')`),
  ],
);

/** 섯다와 포커의 탁자. chips는 탁자 위에 있는 진짜 포인트의 합이다. 연습 탁자는 늘 0이다. */
export const casinoTables = pgTable(
  "casino_tables",
  {
    id: text().primaryKey(),
    state: jsonb().notNull(),
    chips: integer().notNull().default(0),
    updatedAt: at("updated_at").notNull().defaultNow(),
  },
  (t) => [check("casino_tables_chips_not_negative", sql`${t.chips} >= 0`)],
);

/** 포인트를 건 탁자에서 판마다 누가 누구에게 얼마를 잃었는지. 짜고 넘겨주는 일을 찾는 데 쓴다. */
export const casinoTransfers = pgTable(
  "casino_transfers",
  {
    id: bigint({ mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    tableId: text("table_id").notNull().references(() => casinoTables.id, { onDelete: "restrict" }),
    fromUser: uuid("from_user").notNull().references(() => users.id, { onDelete: "restrict" }),
    toUser: uuid("to_user").notNull().references(() => users.id, { onDelete: "restrict" }),
    amount: integer().notNull(),
    createdAt: at("created_at").notNull().defaultNow(),
  },
  (t) => [index("casino_transfers_recent").on(t.createdAt), check("casino_transfers_positive", sql`${t.amount} > 0 and ${t.fromUser} <> ${t.toUser}`)],
);

/**
 * 경찰 출동. 포인트를 건 판이 끝날 때 가끔 생긴다. called는 아직 도망치기 전이고, running은 화살표를 누르는 중이다.
 * 한 사람에게 끝나지 않은 출동은 하나뿐이고, 그동안 새 판을 시작할 수 없다.
 */
export const casinoRaids = pgTable(
  "casino_raids",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "restrict" }),
    roundId: uuid("round_id").notNull().unique().references(() => casinoRounds.id, { onDelete: "restrict" }),
    keys: text().array().notNull(),
    status: text({ enum: ["called", "running", "escaped", "caught"] }).notNull().default("called"),
    fine: integer().notNull().default(0),
    createdAt: at("created_at").notNull().defaultNow(),
    startedAt: at("started_at"),
    endedAt: at("ended_at"),
  },
  (t) => [
    uniqueIndex("casino_raids_one_active").on(t.userId).where(sql`${t.endedAt} is null`),
    index("casino_raids_recent").on(t.userId, t.createdAt.desc()),
    check("casino_raids_status", sql`${t.status} in ('called', 'running', 'escaped', 'caught') and (${t.status} in ('escaped', 'caught')) = (${t.endedAt} is not null)`),
    check("casino_raids_fine", sql`${t.fine} >= 0 and (${t.fine} = 0 or ${t.status} = 'caught')`),
  ],
);
