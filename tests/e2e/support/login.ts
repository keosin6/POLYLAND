import { expect, test as base, type Page } from "@playwright/test";
import { randomInt } from "node:crypto";

/** leaver는 두 번째 확인부터 역할이 없고, evicted는 두 번째 확인부터 봇이 서버에 없다. botless는 처음부터 봇이 없다. */
export type Kind = "member" | "roleless" | "outsider" | "leaver" | "evicted" | "botless";
/** 디스코드에서 쓰는 이름. nick은 조직 서버의 별명이고, renamed는 로그인한 뒤에 바꾼 별명이다. */
export interface Names { nick?: string; globalName?: string; renamed?: string }
export const newDiscordId = () => `3${randomInt(1e8, 1e9)}${randomInt(1e7, 1e8)}`;

/** 로그인 버튼부터 콜백까지 실제 흐름을 탄다. 디스코드 허용 화면만 대신 눌러 준다. */
export async function login(page: Page, kind: Kind = "member", id = newDiscordId(), names: Names = { nick: `순찰${id.slice(-8)}` }) {
  await page.route("https://discord.com/**", (route) => {
    const url = new URL(route.request().url());
    const back = new URL(url.searchParams.get("redirect_uri")!);
    back.searchParams.set("code", `${kind}.${id}.${Buffer.from(JSON.stringify(names)).toString("base64url")}`);
    back.searchParams.set("state", url.searchParams.get("state")!);
    return route.fulfill({ status: 302, headers: { location: back.href } });
  });
  await page.goto("/login");
  await page.getByRole("button", { name: "디스코드로 들어가기" }).click();
  return id;
}

export async function enterPlaza(page: Page, kind: Kind = "member", names?: Names) {
  const id = await login(page, kind, undefined, names);
  await expect(page).toHaveURL(/\/welcome$/);
  await page.getByRole("button", { name: "광장으로 들어가기" }).click();
  await expect(page).toHaveURL(/:\d+\/$/);
  return id;
}

/**
 * 이 화면에서 3D를 끈다. 테스트 환경은 3D를 소프트웨어로 그려 느리므로 광장 자체를 확인할 때만 켠다.
 * 앱이 WebGL 없는 브라우저에서 동작하는 것도 함께 확인된다.
 */
export async function withoutWebGL(page: Page) {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      return type.startsWith("webgl") ? null : (original as (...args: unknown[]) => unknown).call(this, type, ...rest);
    } as typeof original;
  });
}

/** 테스트마다 다른 IP로 접속한 것처럼 만들어 빈도 제한이 서로 섞이지 않게 한다. */
export const test = base.extend({
  extraHTTPHeaders: async ({}, provide) => provide({ "x-forwarded-for": `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}` }),
});
export { expect };
