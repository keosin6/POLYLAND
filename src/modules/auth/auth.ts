import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { accounts, rateLimits, sessions, users, verifications } from "@/db/schema";
import { authEnv } from "@/lib/env";
import { syncNickname } from "@/modules/profile/profile";
import { fetchDiscordUser, fetchGuildMember, type GuildAccess, type Membership } from "./discord";

const DAY = 86_400;

function guildAccess(): GuildAccess {
  const env = authEnv();
  return { botToken: env.DISCORD_BOT_TOKEN, guildId: env.DISCORD_GUILD_ID, roleIds: env.DISCORD_ROLE_IDS };
}

function create() {
  const env = authEnv();
  const db = getDb();
  return betterAuth({
    appName: "폴리랜드",
    baseURL: env.APP_URL,
    secret: env.AUTH_SECRET,
    database: drizzleAdapter(db, { provider: "pg", transaction: true, schema: { user: users, session: sessions, account: accounts, verification: verifications, rateLimit: rateLimits } }),
    advanced: { database: { generateId: "uuid" }, cookiePrefix: "polyland" },
    telemetry: { enabled: false },
    // 로그인한 때부터 30일. 서버 컴포넌트는 쿠키를 갱신할 수 없으므로 연장하지 않는다.
    session: { expiresIn: 30 * DAY, disableSessionRefresh: true },
    // 재로그인 때도 토큰을 저장하지 않는다. 가입 때는 아래 account.create 훅이 지운다.
    account: { updateAccountOnSignIn: false, accountLinking: { enabled: false } },
    onAPIError: { errorURL: "/login" },
    rateLimit: { enabled: process.env.NODE_ENV === "production", storage: "database", window: 60, max: 60, customRules: { "/sign-in/social": { window: 60, max: 10 } } },
    socialProviders: {
      discord: {
        clientId: env.DISCORD_CLIENT_ID,
        clientSecret: env.DISCORD_CLIENT_SECRET,
        // 본인 확인만 요청한다. 역할은 봇이 확인하고 이메일은 받지 않는다.
        disableDefaultScope: true,
        scope: ["identify"],
        overrideUserInfoOnSignIn: true,
        async getUserInfo({ accessToken }) {
          if (!accessToken) return null;
          const user = await fetchDiscordUser(accessToken);
          if (!user) return null;
          const { membership, name } = await fetchGuildMember(user.id, guildAccess());
          return {
            // 조직 서버의 별명을 먼저 쓴다. 닉네임은 이 이름을 다듬어 만든다.
            user: { name: name ?? user.name, email: `${user.id}@discord.invalid`, emailVerified: false },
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
          await refreshNickname(user.id, user.name ?? "");
        }
      },
    },
    databaseHooks: {
      account: {
        create: {
          async before(account) {
            return { data: { ...account, accessToken: null, refreshToken: null, idToken: null, accessTokenExpiresAt: null, refreshTokenExpiresAt: null } };
          },
        },
      },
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

/** 이름을 바꾸지 못해도 입장은 된다. 기존 닉네임이 남고 다음에 다시 시도한다. */
async function refreshNickname(userId: string, name: string) {
  await syncNickname(getDb(), userId, name).catch((error: Error) => console.error(`닉네임을 갱신하지 못했습니다 (${(error.cause as { code?: string } | undefined)?.code ?? error.name})`));
}

/** 이미 가입한 회원이 아직 조직원인지 봇에게 다시 묻는다. 그사이 바뀐 서버 별명도 닉네임에 반영한다. */
export async function checkCurrentMembership(userId: string): Promise<Membership> {
  const [account] = await getDb().select({ discordId: accounts.accountId }).from(accounts).where(and(eq(accounts.userId, userId), eq(accounts.providerId, "discord")));
  if (!account) return "not_member";
  const { membership, name } = await fetchGuildMember(account.discordId, guildAccess());
  if (membership === "member" && name) await refreshNickname(userId, name);
  return membership;
}
