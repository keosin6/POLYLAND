import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { accounts, sessions, users, verifications } from "@/db/schema";
import { authEnv } from "@/lib/env";
import { fetchDiscordUser, fetchMembership, type Membership } from "./discord";

const DAY = 86_400;

function create() {
  const env = authEnv();
  const db = getDb();
  return betterAuth({
    appName: "폴리랜드",
    baseURL: env.APP_URL,
    secret: env.AUTH_SECRET,
    database: drizzleAdapter(db, { provider: "pg", transaction: true, schema: { user: users, session: sessions, account: accounts, verification: verifications } }),
    advanced: { database: { generateId: "uuid" }, cookiePrefix: "polyland" },
    telemetry: { enabled: false },
    // 로그인한 때부터 30일. 서버 컴포넌트는 쿠키를 갱신할 수 없으므로 연장하지 않는다.
    session: { expiresIn: 30 * DAY, disableSessionRefresh: true },
    account: { encryptOAuthTokens: true, accountLinking: { enabled: false } },
    onAPIError: { errorURL: "/login" },
    rateLimit: { enabled: process.env.NODE_ENV === "production", window: 60, max: 60, customRules: { "/sign-in/social": { window: 60, max: 10 } } },
    socialProviders: {
      discord: {
        clientId: env.DISCORD_CLIENT_ID,
        clientSecret: env.DISCORD_CLIENT_SECRET,
        // 이메일은 요청하지 않는다. 필요 없는 개인정보는 받지 않는다.
        disableDefaultScope: true,
        scope: ["identify", "guilds.members.read"],
        overrideUserInfoOnSignIn: true,
        async getUserInfo({ accessToken }) {
          if (!accessToken) return null;
          const user = await fetchDiscordUser(accessToken);
          if (!user) return null;
          const membership = await fetchMembership(accessToken, env.DISCORD_GUILD_ID, env.DISCORD_ROLE_IDS);
          return {
            user: { name: user.name, email: `${user.id}@discord.invalid`, emailVerified: false },
            data: { id: user.id, membership } as never,
          };
        },
      },
    },
    user: {
      // 가입과 재로그인 직전에 실행된다. 여기서 거부하면 계정도 세션도 만들어지지 않는다.
      async validateUserInfo({ user, source }) {
        if (source.oauth?.providerId !== "discord") return { error: "not_allowed" };
        const membership = source.oauth.profile?.membership as Membership | undefined;
        if (membership !== "member") return { error: membership ?? "unavailable" };
        if (source.action === "sign-in" && user.id) {
          const [row] = await db.select({ status: users.status }).from(users).where(eq(users.id, user.id));
          if (!row || row.status === "suspended" || row.status === "deleted") return { error: "suspended" };
        }
      },
    },
    databaseHooks: {
      session: {
        create: {
          async after(session) {
            await db.update(users).set({ membershipVerifiedAt: new Date(), membershipAttemptedAt: null }).where(eq(users.id, session.userId));
          },
        },
      },
    },
  });
}

let instance: ReturnType<typeof create> | undefined;
export const getAuth = () => (instance ??= create());

/** 저장된 토큰으로 조직원인지 다시 묻는다. 만료된 토큰은 자동으로 갱신된다. */
export async function checkStoredMembership(userId: string): Promise<Membership> {
  const env = authEnv();
  const [account] = await getDb().select({ id: accounts.id }).from(accounts).where(and(eq(accounts.userId, userId), eq(accounts.providerId, "discord")));
  if (!account) return "unauthorized";
  try {
    const { accessToken } = await getAuth().api.getAccessToken({ body: { accountId: account.id, userId } });
    return await fetchMembership(accessToken, env.DISCORD_GUILD_ID, env.DISCORD_ROLE_IDS);
  } catch (error) {
    console.error("디스코드 토큰을 갱신하지 못했습니다", error);
    return "unavailable";
  }
}
