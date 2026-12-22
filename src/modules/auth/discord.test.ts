import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchDiscordUser, fetchMembership } from "./discord";
import { hasRole } from "./session";

const GUILD = "100000000000000001", ROLE = "200000000000000002";
const respond = (status: number, body: unknown = {}) => vi.stubGlobal("fetch", vi.fn(async () => Response.json(body, { status })));
const check = (roles = [ROLE]) => fetchMembership("300000000000000003", { botToken: "bot", guildId: GUILD, roleIds: roles });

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

  it.each([["봇이 서버에 없음", 404, 10004], ["토큰 오류", 401, 0], ["권한 없음", 403, 50001], ["요청 제한", 429, 0], ["장애", 500, 0]])("%s: 회원을 내보내지 않고 판단을 미룬다", async (_, status, code) => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    respond(status, { code });
    expect(await check()).toBe("unavailable");
    expect(log).toHaveBeenCalledOnce();
    log.mockRestore();
  });

  it("예상과 다른 응답이나 통신 실패를 조직원으로 보지 않는다", async () => {
    respond(200, { hello: 1 });
    expect(await check()).toBe("unavailable");
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("network"); }));
    expect(await check()).toBe("unavailable");
    expect(await fetchDiscordUser("token")).toBeNull();
  });
});

it("역할은 높은 쪽이 낮은 쪽 권한을 포함한다", () => {
  expect(hasRole({ role: "admin" }, "moderator")).toBe(true);
  expect(hasRole({ role: "member" }, "moderator")).toBe(false);
});
