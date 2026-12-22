import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchDiscordUser, fetchMembership } from "./discord";
import { hasRole } from "./session";

const GUILD = "100000000000000001", ROLE = "200000000000000002";
const respond = (status: number, body: unknown = {}) => vi.stubGlobal("fetch", vi.fn(async () => Response.json(body, { status })));
const check = (roles = [ROLE]) => fetchMembership("token", GUILD, roles);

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

  it.each([[404, "not_member"], [401, "unauthorized"], [403, "unauthorized"], [429, "unavailable"], [500, "unavailable"]])("응답 %i는 %s", async (status, expected) => {
    respond(status);
    expect(await check()).toBe(expected);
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
