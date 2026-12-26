import { z } from "zod";

const API = "https://discord.com/api/v10";
const userSchema = z.object({ id: z.string(), username: z.string(), global_name: z.string().nullish() });
const memberSchema = z.object({ roles: z.array(z.string()), nick: z.string().nullish().catch(null), user: userSchema.nullish().catch(null) });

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

/** 조직 서버에서 확인한 결과. name은 서버 별명, 표시 이름, 사용자명 순서로 고른 이름이고, 읽지 못했으면 null이다. */
export interface GuildMember { membership: Membership; name: string | null }

export interface GuildAccess { botToken: string; guildId: string; roleIds: readonly string[] }

/** 디스코드가 "이 서버에 없는 사람"이라고 답할 때의 오류 번호. */
const UNKNOWN_MEMBER = 10007;
/** 봇이 볼 수 없는 서버일 때의 오류 번호. */
const UNKNOWN_GUILD = 10004;

/** 운영자가 로그만 보고 고칠 수 있게 원인을 나눠 적는다. */
function explain(status: number, code: unknown) {
  if (status === 401) return "봇 토큰이 틀렸습니다. DISCORD_BOT_TOKEN을 확인하세요.";
  if (status === 404 && code === UNKNOWN_GUILD) return "봇이 조직 서버에 없거나 서버 ID가 틀렸습니다. 봇을 다시 초대하거나 DISCORD_GUILD_ID를 확인하세요.";
  if (status === 403) return "봇이 서버 정보를 볼 권한이 없습니다. 서버에서 봇의 권한을 확인하세요.";
  if (status === 429) return "디스코드의 요청 제한에 걸렸습니다. 잠시 뒤 풀립니다.";
  return "디스코드 장애이거나 예상하지 못한 응답입니다. 계속되면 디스코드 상태를 확인하세요.";
}

/** 토큰이 틀렸거나 봇이 서버에 없을 때 모든 회원을 내보내지 않도록 판단을 미룬다. 토큰과 회원 ID는 적지 않는다. */
function undecided(status: number | null, code?: unknown): GuildMember {
  const facts = status === null ? "응답 없음" : `HTTP ${status}, code ${typeof code === "number" ? code : "없음"}`;
  console.error(`디스코드에서 조직원을 확인하지 못했습니다 (${facts}). ${explain(status ?? 0, code)}`);
  return { membership: "unavailable", name: null };
}

/** 봇에게 조직 서버의 회원인지, 지정한 역할이 있는지, 서버 별명이 무엇인지 묻는다. */
export async function fetchGuildMember(discordId: string, { botToken, guildId, roleIds }: GuildAccess): Promise<GuildMember> {
  const response = await request(`/guilds/${guildId}/members/${discordId}`, `Bot ${botToken}`);
  if (!response) return undecided(null);
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const code = (body as { code?: unknown } | null)?.code;
    return response.status === 404 && code === UNKNOWN_MEMBER ? { membership: "not_member", name: null } : undecided(response.status, code);
  }
  const parsed = memberSchema.safeParse(body);
  if (!parsed.success) return undecided(response.status);
  // 디스코드에서 @everyone 역할의 ID는 서버 ID와 같고, 회원의 역할 목록에는 나오지 않는다.
  const allowed = roleIds.includes(guildId) || parsed.data.roles.some((r) => roleIds.includes(r));
  const { nick, user } = parsed.data;
  return { membership: allowed ? "member" : "missing_role", name: nick || user?.global_name || user?.username || null };
}
