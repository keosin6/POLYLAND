// E2E 서버에만 미리 불러오는 가짜 디스코드. 앱 코드에는 우회로를 두지 않는다.
// 인증 코드가 곧 사용자다. 예: "member.300000000000000001.<이름 JSON의 base64url>"
const people = new Map();
const realFetch = globalThis.fetch;
const { DISCORD_GUILD_ID, DISCORD_ROLE_IDS, DISCORD_BOT_TOKEN } = process.env;

globalThis.fetch = async (input, init) => {
  const url = new URL(input instanceof Request ? input.url : input);
  if (url.hostname !== "discord.com") return realFetch(input, init);
  const authorization = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined)).get("authorization") ?? "";

  if (url.pathname === "/api/oauth2/token") {
    const body = new URLSearchParams(String(init?.body ?? (input instanceof Request ? await input.text() : "")));
    return Response.json({ access_token: body.get("code"), refresh_token: `refresh.${body.get("code")}`, token_type: "Bearer", expires_in: 604800, scope: "identify" });
  }
  if (url.pathname === "/api/v10/users/@me") {
    const [kind, id, names] = authorization.replace("Bearer ", "").split(".");
    if (!people.has(id)) people.set(id, { checks: 0 });
    const person = Object.assign(people.get(id), { kind, ...JSON.parse(Buffer.from(names, "base64url").toString()) });
    return Response.json({ id, username: `user${id}`, global_name: person.globalName ?? null });
  }
  const id = url.pathname.match(/^\/api\/v10\/guilds\/(\d+)\/members\/(\d+)$/);
  if (id?.[1] === DISCORD_GUILD_ID) {
    if (authorization !== `Bot ${DISCORD_BOT_TOKEN}`) return Response.json({ code: 0 }, { status: 401 });
    const person = people.get(id[2]);
    if (!person || person.kind === "outsider") return Response.json({ code: 10007 }, { status: 404 });
    person.checks += 1;
    // 봇이 조직 서버에서 빠진 상황. evicted는 처음 한 번은 확인이 된다.
    if (person.kind === "botless" || (person.kind === "evicted" && person.checks > 1)) return Response.json({ message: "Unknown Guild", code: 10004 }, { status: 404 });
    // 로그인한 뒤 서버 별명을 바꾼 상황. 두 번째 확인부터 새 별명이 보인다.
    if (person.renamed && person.checks > 1) person.nick = person.renamed;
    const hasRole = person.kind === "member" || person.checks === 1 && (person.kind === "leaver" || person.kind === "evicted");
    return Response.json({ roles: hasRole ? [DISCORD_ROLE_IDS] : [], nick: person.nick ?? null, user: { id: id[2], username: `user${id[2]}`, global_name: person.globalName ?? null } });
  }
  return new Response(null, { status: 404 });
};
