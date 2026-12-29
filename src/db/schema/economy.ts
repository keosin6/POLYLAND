import { sql } from "drizzle-orm";
import { bigint, check, foreignKey, index, integer, pgEnum, pgTable, primaryKey, text, unique, uuid } from "drizzle-orm/pg-core";
import { AVATAR_SLOTS } from "@/modules/avatar/slots";
import { at, users } from "./identity";

export const pointReason = pgEnum("point_reason", ["game_reward", "mission_reward", "achievement_reward", "purchase", "refund", "admin_adjust", "box", "attendance", "bet", "payout", "fine", "errand", "gift", "event"]);
export const avatarSlot = pgEnum("avatar_slot", AVATAR_SLOTS);
export const itemRarity = pgEnum("item_rarity", ["common", "uncommon", "rare", "epic", "limited", "mythic"]);
export const itemSource = pgEnum("item_source", ["starter", "purchase", "achievement", "event", "admin", "box"]);

/** 현재 잔액. 직접 고치지 말고 modules/points/ledger.ts의 applyPoints만 사용한다. */
export const pointAccounts = pgTable(
  "point_accounts",
  {
    userId: uuid("user_id").primaryKey().references(() => users.id, { onDelete: "restrict" }),
    balance: bigint({ mode: "number" }).notNull().default(0),
    updatedAt: at("updated_at").notNull().defaultNow(),
  },
  (t) => [check("point_accounts_not_negative", sql`${t.balance} >= 0`)],
);

/** 포인트 원장. 추가만 가능하며 UPDATE/DELETE/TRUNCATE는 트리거가 막는다. */
export const pointTransactions = pgTable(
  "point_transactions",
  {
    id: bigint({ mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    userId: uuid("user_id").notNull().references(() => pointAccounts.userId, { onDelete: "restrict" }),
    amount: bigint({ mode: "number" }).notNull(),
    balanceAfter: bigint("balance_after", { mode: "number" }).notNull(),
    reason: pointReason().notNull(),
    /** 같은 사건을 두 번 지급하지 않게 하는 키. 예: "run:<runId>" */
    idempotencyKey: text("idempotency_key").notNull().unique(),
    createdAt: at("created_at").notNull().defaultNow(),
  },
  (t) => [
    index("point_transactions_history").on(t.userId, t.id.desc()),
    check("point_transactions_nonzero", sql`${t.amount} <> 0`),
    check("point_transactions_balance_not_negative", sql`${t.balanceAfter} >= 0`),
  ],
);

export const items = pgTable(
  "items",
  {
    id: text().primaryKey(),
    slot: avatarSlot().notNull(),
    name: text().notNull(),
    description: text().notNull().default(""),
    rarity: itemRarity().notNull().default("common"),
    /** null이면 상점에서 팔지 않는 아이템(업적, 이벤트 보상). */
    price: integer(),
    saleStartsAt: at("sale_starts_at"),
    saleEndsAt: at("sale_ends_at"),
    /** null이면 수량 제한 없음. */
    stockLimit: integer("stock_limit"),
    stockSold: integer("stock_sold").notNull().default(0),
    createdAt: at("created_at").notNull().defaultNow(),
  },
  (t) => [
    unique("items_id_slot").on(t.id, t.slot),
    index("items_shop").on(t.slot).where(sql`${t.price} is not null`),
    check("items_price_positive", sql`${t.price} > 0`),
    check("items_stock", sql`${t.stockSold} >= 0 and (${t.stockLimit} is null or ${t.stockSold} <= ${t.stockLimit})`),
    check("items_sale_period", sql`${t.saleStartsAt} < ${t.saleEndsAt}`),
  ],
);

/** 보유 아이템. 도감 수집률도 여기서 계산한다. */
export const userItems = pgTable(
  "user_items",
  {
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "restrict" }),
    itemId: text("item_id").notNull().references(() => items.id, { onDelete: "restrict" }),
    source: itemSource().notNull(),
    acquiredAt: at("acquired_at").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.itemId] }), index("user_items_item").on(t.itemId)],
);

export const purchases = pgTable(
  "purchases",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "restrict" }),
    itemId: text("item_id").notNull().references(() => items.id, { onDelete: "restrict" }),
    /** 구매 당시 가격. 이후 가격이 바뀌어도 내역은 그대로 남는다. */
    price: integer().notNull(),
    transactionId: bigint("transaction_id", { mode: "number" }).notNull().unique().references(() => pointTransactions.id, { onDelete: "restrict" }),
    createdAt: at("created_at").notNull().defaultNow(),
  },
  (t) => [index("purchases_history").on(t.userId, t.createdAt.desc()), check("purchases_price_positive", sql`${t.price} > 0`)],
);

/** 랜덤 상자를 연 내역. id는 브라우저가 한 번 누를 때마다 새로 만드는 값이라, 같은 요청이 다시 와도 한 번만 열린다. */
export const boxOpens = pgTable(
  "box_opens",
  {
    id: uuid().primaryKey(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "restrict" }),
    boxId: text("box_id").notNull(),
    itemId: text("item_id").notNull().references(() => items.id, { onDelete: "restrict" }),
    price: integer().notNull(),
    transactionId: bigint("transaction_id", { mode: "number" }).notNull().unique().references(() => pointTransactions.id, { onDelete: "restrict" }),
    createdAt: at("created_at").notNull().defaultNow(),
  },
  (t) => [unique("box_opens_no_repeat").on(t.userId, t.itemId), check("box_opens_price_positive", sql`${t.price} > 0`)],
);

/** 칸마다 하나씩 장착. 두 복합 FK가 "보유한 아이템만", "맞는 칸에만"을 보장한다. */
export const avatarEquips = pgTable(
  "avatar_equips",
  {
    userId: uuid("user_id").notNull(),
    slot: avatarSlot().notNull(),
    itemId: text("item_id").notNull(),
    equippedAt: at("equipped_at").notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.slot] }),
    foreignKey({ name: "avatar_equips_owned", columns: [t.userId, t.itemId], foreignColumns: [userItems.userId, userItems.itemId] }).onDelete("cascade"),
    foreignKey({ name: "avatar_equips_slot_match", columns: [t.itemId, t.slot], foreignColumns: [items.id, items.slot] }).onUpdate("cascade"),
  ],
);
