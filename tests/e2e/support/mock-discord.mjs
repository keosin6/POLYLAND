// E2E 서버에만 미리 불러오는 가짜 디스코드. 앱 코드에는 우회로를 두지 않는다.
// 인증 코드가 곧 사용자다. 예: "member.300000000000000001"
const leaverChecks = new Map();
const realFetch = globalThis.fetch;
const { DISCORD_GUILD_ID, DISCORD_ROLE_IDS } = process.env;

globalThis.fetch = async (input, init) => {
  const url = new URL(input instanceof Request ? input.url : input);
  if (url.hostname !== "discord.com") return realFetch(input, init);
  const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined));
  if (url.pathname === "/api/oauth2/token") {
    const body = new URLSearchParams(String(init?.body ?? (input instanceof Request ? await input.text() : "")));
    return Response.json({ access_token: body.get("code"), refresh_token: "refresh", token_type: "Bearer", expires_in: 604800, scope: "identify guilds.members.read" });
  }
  const [kind, id] = (headers.get("authorization") ?? "").replace("Bearer ", "").split(".");
  if (url.pathname === "/api/v10/users/@me") return Response.json({ id, username: `user${id}`, global_name: null });
  if (url.pathname === `/api/v10/users/@me/guilds/${DISCORD_GUILD_ID}/member`) {
    if (kind === "outsider") return Response.json({ code: 10004 }, { status: 404 });
    const checks = (leaverChecks.get(id) ?? 0) + 1;
    if (kind === "leaver") leaverChecks.set(id, checks);
    return Response.json({ roles: kind === "member" || (kind === "leaver" && checks === 1) ? [DISCORD_ROLE_IDS] : [] });
  }
  return new Response(null, { status: 404 });
};
