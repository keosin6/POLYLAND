import { authEnv } from "@/lib/env";

// 봇 설정이 맞는지 확인한다. 비밀 값은 출력하지 않는다.
async function main() {
  const { DISCORD_BOT_TOKEN, DISCORD_GUILD_ID, DISCORD_ROLE_IDS } = authEnv();
  const response = await fetch(`https://discord.com/api/v10/guilds/${DISCORD_GUILD_ID}`, {
    headers: { authorization: `Bot ${DISCORD_BOT_TOKEN}` },
    signal: AbortSignal.timeout(10_000),
  });
  if (response.status === 401) throw new Error("봇 토큰이 틀렸습니다. DISCORD_BOT_TOKEN을 확인하세요.");
  if (response.status === 403 || response.status === 404) throw new Error("봇이 이 서버에 없습니다. 봇 초대와 DISCORD_GUILD_ID를 확인하세요.");
  if (!response.ok) throw new Error(`디스코드가 HTTP ${response.status}로 답했습니다. 잠시 뒤 다시 실행하세요.`);

  const guild = (await response.json()) as { name: string; roles: { id: string; name: string }[] };
  console.log(`서버: ${guild.name}`);
  for (const id of DISCORD_ROLE_IDS) {
    const role = guild.roles.find((r) => r.id === id);
    if (!role) throw new Error(`서버에 없는 역할입니다: ${id}. DISCORD_ROLE_IDS를 확인하세요.`);
    console.log(id === DISCORD_GUILD_ID ? "입장 가능: 서버 회원 전체" : `입장 가능: ${role.name}`);
  }
  console.log("봇 설정이 맞습니다.");
}

main().catch((error: Error) => {
  console.error(error.message);
  process.exitCode = 1;
});
