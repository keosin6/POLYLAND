import type { users } from "@/db/schema";

export type User = typeof users.$inferSelect;
export type Role = User["role"];

export const ROLE_RANK: Record<Role, number> = { member: 0, moderator: 1, admin: 2 };
export const hasRole = (user: Pick<User, "role">, required: Role) => ROLE_RANK[user.role] >= ROLE_RANK[required];
