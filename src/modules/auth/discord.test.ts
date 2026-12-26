import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchDiscordUser, fetchGuildMember } from "./discord";
import { hasRole } from "./session";

const GUILD = "100000000000000001", ROLE = "200000000000000002";
const respond = (status: number, body: unknown = {}) => vi.stubGlobal("fetch", vi.fn(async () => Response.json(body, { status })));
const MEMBER = "300000000000000003", TOKEN = "secret-bot-token";
const ask = (roles = [ROLE]) => fetchGuildMember(MEMBER, { botToken: TOKEN, guildId: GUILD, roleIds: roles });
const check = async (roles?: string[]) => (await ask(roles)).membership;

afterEach(() => vi.unstubAllGlobals());

describe("디스코드 조직원 확인", () => {
  it("지정한 역할이 있어야 조직원이다", async () => {
    respond(200, { roles: ["1", ROLE] });
    expect(await check()).toBe("member");
    respond(200, { roles: ["1"] });
    expect(await check()).toBe("missing_role");
  });

  it("역할에 서버 ID를 넣으면 서버 회원 모두를 받는다", async () => {
    respond(200, { roles: [] });
    expect(await check([GUILD])).toBe("member");
  });

  it("서버에 없는 사람만 조직원이 아니라고 판단한다", async () => {
    respond(404, { code: 10007 });
    expect(await check()).toBe("not_member");
  });

  it("서버 별명, 표시 이름, 사용자명 순서로 이름을 읽는다", async () => {
    const user = { id: MEMBER, username: "night", global_name: "커신" };
    respond(200, { roles: [ROLE], nick: "현성", user });
    expect(await ask()).toEqual({ membership: "member", name: "현성" });
    for (const nick of [null, undefined, "", 7]) {
      respond(200, { roles: [ROLE], nick, user });
      expect(await ask()).toEqual({ membership: "member", name: "커신" });
    }
    respond(200, { roles: [ROLE], nick: null, user: { ...user, global_name: null } });
    expect(await ask()).toEqual({ membership: "member", name: "night" });
    respond(200, { roles: [ROLE] });
    expect(await ask()).toEqual({ membership: "member", name: null });
  });

  it("표시 이름이 없으면 사용자명을 쓴다", async () => {
    respond(200, { id: MEMBER, username: "night", global_name: "밤순찰" });
    expect(await fetchDiscordUser("token")).toEqual({ id: MEMBER, name: "밤순찰" });
    respond(200, { id: MEMBER, username: "night", global_name: null });
    expect(await fetchDiscordUser("token")).toEqual({ id: MEMBER, name: "night" });
  });

  it.each([["봇이 조직 서버에 없거나", 404, 10004], ["봇 토큰이 틀렸습니다", 401, 0], ["볼 권한이 없습니다", 403, 50001], ["요청 제한", 429, 0], ["디스코드 장애", 500, 0], ["디스코드 장애", 404, 0]])("%s (HTTP %i): 회원을 내보내지 않고 판단을 미루며 원인을 남긴다", async (reason, status, code) => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    respond(status, { code });
    expect(await check()).toBe("unavailable");
    expect(log).toHaveBeenCalledOnce();
    const line = String(log.mock.calls[0]);
    expect(line).toContain(reason);
    expect(line).toContain(`HTTP ${status}, code ${code}`);
    expect(line).not.toContain(TOKEN);
    expect(line).not.toContain(MEMBER);
    log.mockRestore();
  });

  it("예상과 다른 응답이나 통신 실패를 조직원으로 보지 않는다", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    respond(200, { hello: 1 });
    expect(await check()).toBe("unavailable");
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("network"); }));
    expect(await check()).toBe("unavailable");
    expect(await fetchDiscordUser("token")).toBeNull();
    log.mockRestore();
  });
});

it("역할은 높은 쪽이 낮은 쪽 권한을 포함한다", () => {
  expect(hasRole({ role: "admin" }, "moderator")).toBe(true);
  expect(hasRole({ role: "member" }, "moderator")).toBe(false);
});
