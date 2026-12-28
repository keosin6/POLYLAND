import { sql } from "drizzle-orm";
import { check, index, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { at, users } from "./identity";

/** 회원이 보낸 건의와 운영실의 답장. 적은 사람과 운영자만 볼 수 있고, 탈퇴하면 지운다. */
export const suggestions = pgTable(
  "suggestions",
  {
    /** 화면이 만드는 값이라, 같은 요청이 다시 와도 한 번만 남는다. */
    id: uuid().primaryKey(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "restrict" }),
    kind: text().$type<"bug" | "idea" | "other">().notNull(),
    body: text().notNull(),
    createdAt: at("created_at").notNull().defaultNow(),
    reply: text(),
    repliedBy: uuid("replied_by").references(() => users.id, { onDelete: "restrict" }),
    repliedAt: at("replied_at"),
    /** 보낸 사람이 답장을 본 때. 답장을 고치면 다시 비운다. */
    readAt: at("read_at"),
  },
  (t) => [
    index("suggestions_mine").on(t.userId, t.createdAt.desc()),
    index("suggestions_waiting").on(t.createdAt).where(sql`${t.reply} is null`),
    check("suggestions_kind", sql`${t.kind} in ('bug', 'idea', 'other')`),
    check("suggestions_reply_complete", sql`(${t.reply} is null) = (${t.repliedAt} is null) and (${t.reply} is null) = (${t.repliedBy} is null)`),
  ],
);
