import { z } from "zod";

const API = "https://discord.com/api/v10";
const userSchema = z.object({ id: z.string(), username: z.string(), global_name: z.string().nullish() });
const memberSchema = z.object({ roles: z.array(z.string()) });

export interface DiscordUser { id: string; name: string }

/**
 * - unauthorized: 토큰이 취소되었거나 권한이 없다. 다시 로그인해야 한다.
 * - unavailable: 디스코드 장애나 요청 제한. 판단을 미룬다.
 */
export type Membership = "member" | "not_member" | "missing_role" | "unauthorized" | "unavailable";

async function request(path: string, accessToken: string) {
  try {
    return await fetch(`${API}${path}`, {
      headers: { authorization: `Bearer ${accessToken}` },
      signal: AbortSignal.timeout(5_000),
      cache: "no-store",
    });
  } catch {
    return null;
  }
}

export async function fetchDiscordUser(accessToken: string): Promise<DiscordUser | null> {
  const response = await request("/users/@me", accessToken);
  if (!response?.ok) return null;
  const parsed = userSchema.safeParse(await response.json().catch(() => null));
  return parsed.success ? { id: parsed.data.id, name: parsed.data.global_name || parsed.data.username } : null;
}

export async function fetchMembership(accessToken: string, guildId: string, roleIds: readonly string[]): Promise<Membership> {
  const response = await request(`/users/@me/guilds/${guildId}/member`, accessToken);
  if (!response) return "unavailable";
  if (response.status === 404) return "not_member";
  if (response.status === 401 || response.status === 403) return "unauthorized";
  if (!response.ok) return "unavailable";
  const parsed = memberSchema.safeParse(await response.json().catch(() => null));
  if (!parsed.success) return "unavailable";
  // 디스코드에서 @everyone 역할의 ID는 서버 ID와 같고, 회원의 역할 목록에는 나오지 않는다.
  const allowed = roleIds.includes(guildId) || parsed.data.roles.some((r) => roleIds.includes(r));
  return allowed ? "member" : "missing_role";
}
