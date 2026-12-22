import { z } from "zod";

const API = "https://discord.com/api/v10";
const userSchema = z.object({ id: z.string(), username: z.string(), global_name: z.string().nullish() });
const memberSchema = z.object({ roles: z.array(z.string()) });

export interface DiscordUser { id: string; name: string }

/** unavailable은 판단을 미룬다는 뜻이다. 디스코드 장애, 요청 제한, 봇 설정 오류가 여기에 든다. */
export type Membership = "member" | "not_member" | "missing_role" | "unavailable";

async function request(path: string, authorization: string) {
  try {
    return await fetch(`${API}${path}`, { headers: { authorization }, signal: AbortSignal.timeout(5_000), cache: "no-store" });
  } catch {
    return null;
  }
}

/** 로그인한 사람이 누구인지 묻는다. 회원의 토큰은 여기서 한 번만 쓰고 저장하지 않는다. */
export async function fetchDiscordUser(accessToken: string): Promise<DiscordUser | null> {
  const response = await request("/users/@me", `Bearer ${accessToken}`);
  if (!response?.ok) return null;
  const parsed = userSchema.safeParse(await response.json().catch(() => null));
  return parsed.success ? { id: parsed.data.id, name: parsed.data.global_name || parsed.data.username } : null;
}

export interface GuildAccess { botToken: string; guildId: string; roleIds: readonly string[] }

/** 디스코드가 "이 서버에 없는 사람"이라고 답할 때의 오류 번호. */
const UNKNOWN_MEMBER = 10007;

/** 봇에게 조직 서버의 회원인지, 지정한 역할이 있는지 묻는다. */
export async function fetchMembership(discordId: string, { botToken, guildId, roleIds }: GuildAccess): Promise<Membership> {
  const response = await request(`/guilds/${guildId}/members/${discordId}`, `Bot ${botToken}`);
  if (!response) return "unavailable";
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 404 && (body as { code?: unknown } | null)?.code === UNKNOWN_MEMBER) return "not_member";
    // 토큰이 틀렸거나 봇이 서버에 없을 때 모든 회원을 내보내지 않도록 판단을 미룬다.
    console.error(`디스코드 봇이 회원을 확인하지 못했습니다 (HTTP ${response.status}). 봇 토큰, 서버 ID, 봇의 서버 참여를 확인하세요.`);
    return "unavailable";
  }
  const parsed = memberSchema.safeParse(body);
  if (!parsed.success) return "unavailable";
  // 디스코드에서 @everyone 역할의 ID는 서버 ID와 같고, 회원의 역할 목록에는 나오지 않는다.
  const allowed = roleIds.includes(guildId) || parsed.data.roles.some((r) => roleIds.includes(r));
  return allowed ? "member" : "missing_role";
}
