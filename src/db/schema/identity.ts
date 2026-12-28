import { sql } from "drizzle-orm";
import { bigint, boolean, check, index, integer, jsonb, pgEnum, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

export const at = (name: string) => timestamp(name, { withTimezone: true });

export const userRole = pgEnum("user_role", ["member", "moderator", "admin"]);
export const userStatus = pgEnum("user_status", ["pending", "active", "suspended", "deleted"]);

// users, sessions, accounts, verifications의 기본 열은 Better Auth의 핵심 스키마 모양을 따른다.
export const users = pgTable(
  "users",
  {
    id: uuid().primaryKey().defaultRandom(),
    name: text().notNull(),
    email: text().notNull().unique(),
    emailVerified: boolean("email_verified").notNull().default(false),
    image: text(),
    /** 폴리랜드 안에서 표시되는 이름. 첫 입장 때 디스코드 이름(name)을 다듬어 정하고, 그 전에는 비어 있다. */
    nickname: text(),
    /** 직접 정한 머리색 "#rrggbb". null이면 머리 모양의 원래 색을 쓴다. */
    hairColor: text("hair_color"),
    /** 입은 옷에 직접 정한 주 색상과 부 색상. null이면 그 옷의 원래 색을 쓴다. */
    outfitMain: text("outfit_main"),
    outfitSub: text("outfit_sub"),
    role: userRole().notNull().default("member"),
    /** pending은 조직원 확인은 끝났지만 첫 입장을 아직 마치지 않은 상태. */
    status: userStatus().notNull().default("pending"),
    /** 디스코드에서 조직원임을 마지막으로 확인한 시각과 확인을 시도한 시각. */
    membershipVerifiedAt: at("membership_verified_at"),
    membershipAttemptedAt: at("membership_attempted_at"),
    /** 광장의 처음 안내를 마쳤거나 닫은 때. 비어 있으면 안내를 보인다. */
    guidedAt: at("guided_at"),
    createdAt: at("created_at").notNull().defaultNow(),
    updatedAt: at("updated_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("users_nickname_ci").on(sql`lower(${t.nickname})`),
    check("users_nickname_length", sql`char_length(${t.nickname}) between 2 and 12`),
    check("users_hair_color", sql`${t.hairColor} ~ '^#[0-9a-f]{6}$'`),
    check("users_outfit_colors", sql`${t.outfitMain} ~ '^#[0-9a-f]{6}$' and ${t.outfitSub} ~ '^#[0-9a-f]{6}$'`),
    check("users_active_has_nickname", sql`${t.status} <> 'active' or ${t.nickname} is not null`),
  ],
);

export const sessions = pgTable(
  "sessions",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    token: text().notNull().unique(),
    expiresAt: at("expires_at").notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    createdAt: at("created_at").notNull().defaultNow(),
    updatedAt: at("updated_at").notNull().defaultNow(),
  },
  (t) => [index("sessions_user").on(t.userId)],
);

export const accounts = pgTable(
  "accounts",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    providerId: text("provider_id").notNull(),
    accountId: text("account_id").notNull(),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: at("access_token_expires_at"),
    refreshTokenExpiresAt: at("refresh_token_expires_at"),
    scope: text(),
    password: text(),
    createdAt: at("created_at").notNull().defaultNow(),
    updatedAt: at("updated_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("accounts_provider_account").on(t.providerId, t.accountId), index("accounts_user").on(t.userId)],
);

export const verifications = pgTable(
  "verifications",
  {
    id: uuid().primaryKey().defaultRandom(),
    identifier: text().notNull(),
    value: text().notNull(),
    expiresAt: at("expires_at").notNull(),
    createdAt: at("created_at").notNull().defaultNow(),
    updatedAt: at("updated_at").notNull().defaultNow(),
  },
  (t) => [index("verifications_identifier").on(t.identifier)],
);

/** 로그인 시도 횟수. 서버가 여러 대로 나뉘어도 함께 센다. */
export const rateLimits = pgTable("rate_limits", {
  id: uuid().primaryKey().defaultRandom(),
  key: text().notNull().unique(),
  count: integer().notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});

/** 운영자 조치 기록. 포인트 조정, 기록 취소, 계정 정지 등. */
export const auditLogs = pgTable(
  "audit_logs",
  {
    id: bigint({ mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    actorId: uuid("actor_id").references(() => users.id, { onDelete: "restrict" }),
    action: text().notNull(),
    targetType: text("target_type").notNull(),
    targetId: text("target_id").notNull(),
    detail: jsonb().notNull().default({}),
    createdAt: at("created_at").notNull().defaultNow(),
  },
  (t) => [index("audit_logs_target").on(t.targetType, t.targetId)],
);
