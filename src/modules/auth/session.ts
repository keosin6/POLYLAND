import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { isAuthConfigured } from "@/lib/env";
import { checkCurrentMembership, getAuth } from "./auth";
import { ensureMembership } from "./membership";

export type User = typeof users.$inferSelect;
export type Member = User & { nickname: string; status: "active" };
type Role = User["role"];

const RANK: Record<Role, number> = { member: 0, moderator: 1, admin: 2 };
export const hasRole = (user: Pick<User, "role">, required: Role) => RANK[user.role] >= RANK[required];

/** 입장할 수 있는 로그인 사용자. 정지, 탈퇴, 조직 이탈이면 null. 한 요청에서 한 번만 조회한다. */
export const getCurrentUser = cache(async (): Promise<User | null> => {
  const requestHeaders = await headers();
  if (!isAuthConfigured()) return null;
  const session = await getAuth().api.getSession({ headers: requestHeaders });
  if (!session) return null;
  const db = getDb();
  const [user] = await db.select().from(users).where(eq(users.id, session.user.id));
  if (!user || (user.status !== "active" && user.status !== "pending")) return null;
  return (await ensureMembership(db, user, () => checkCurrentMembership(user.id))) ? user : null;
});

/** 닉네임까지 정한 조직원만 통과시킨다. 모든 화면과 변경 요청의 첫 줄에서 부른다. */
export async function requireUser(): Promise<Member> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.status !== "active" || !user.nickname) redirect("/welcome");
  return user as Member;
}

export async function requireRole(role: Role): Promise<Member> {
  const user = await requireUser();
  if (!hasRole(user, role)) redirect("/");
  return user;
}
