import { sql } from "drizzle-orm";
import { bigint, check, index, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { at, users } from "./identity";

/** 모두가 함께 보는 채팅. 이레가 지나거나 탈퇴하면 지운다. */
export const chatMessages = pgTable(
  "chat_messages",
  {
    id: bigint({ mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    /** 화면이 만드는 값이라, 같은 요청이 다시 와도 한 번만 남는다. */
    requestId: uuid("request_id").notNull().unique(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "restrict" }),
    body: text().notNull(),
    createdAt: at("created_at").notNull().defaultNow(),
    /** 운영자가 가린 때. 가린 글은 회원에게 보내지 않는다. */
    hiddenAt: at("hidden_at"),
  },
  (t) => [
    index("chat_messages_author").on(t.userId, t.createdAt.desc()),
    index("chat_messages_hidden").on(t.hiddenAt).where(sql`${t.hiddenAt} is not null`),
    check("chat_messages_body", sql`char_length(${t.body}) between 1 and 120`),
  ],
);
