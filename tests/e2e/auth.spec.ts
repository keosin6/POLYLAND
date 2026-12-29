import { serverEnv } from "./support/env";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import * as schema from "@/db/schema";
import { restoreUser, suspendUser } from "@/modules/auth/lifecycle";
import { DATABASE_URL } from "./support/env";
import { enterPlaza, expect, login, newDiscordId, test, withoutWebGL } from "./support/login";

test.beforeEach(({ page }) => withoutWebGL(page));

test("로그인하지 않으면 어떤 화면도 볼 수 없다", async ({ request }) => {
  for (const path of ["/", "/arcade", "/avatar", "/avatar/inside", "/hall", "/collection", "/shop", "/welcome"]) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status(), path).toBe(307);
    expect(response.headers().location, path).toBe("/login");
  }
});

test("첫 입장: 디스코드 이름이 닉네임이 되고, 겹치면 숫자가 붙고, 새로고침해도 로그인이 유지된다", async ({ page, browser }) => {
  const cspErrors: string[] = [];
  page.on("console", (m) => { if (/content security policy/i.test(m.text())) cspErrors.push(m.text()); });
  const other = await browser.newPage({ baseURL: "http://127.0.0.1:3100" });
  await withoutWebGL(other);
  const name = `밤산책${newDiscordId().slice(-6)}`;
  await enterPlaza(other, "member", { nick: name });
  await other.close();

  await login(page, "member", undefined, { nick: `🌙 ${name}!`, globalName: "표시이름" });
  await expect(page).toHaveURL(/\/welcome$/);
  await expect(page.getByText(`${name}2`, { exact: true })).toBeVisible();
  await expect(page.getByLabel(/닉네임/)).toHaveCount(0);
  await page.getByText("마을 외투").click();
  // 브라우저가 닉네임을 끼워 보내도 무시한다.
  await page.locator("form").evaluate((form) => {
    const input = Object.assign(document.createElement("input"), { type: "hidden", name: "nickname", value: "끼워넣은이름" });
    form.append(input);
  });
  await page.getByRole("button", { name: "광장으로 들어가기" }).click();
  // 첫 입장 화면의 이름표에도 닉네임이 보이므로 광장에 도착했는지 먼저 확인한다.
  await expect(page).toHaveURL(/:\d+\/$/);
  await expect(page.getByText(`${name}2`, { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText(`${name}2`, { exact: true })).toBeVisible();
  await expect(page.getByText("0 포인트")).toBeVisible();
  expect(cspErrors).toEqual([]);
});

test("폭이 좁은 휴대폰에서도 첫 입장 화면이 넘치지 않고 들어갈 수 있다", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await login(page);
  await expect(page).toHaveURL(/\/welcome$/);
  await expect(page.getByRole("button", { name: "광장으로 들어가기" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.getByRole("button", { name: "광장으로 들어가기" }).click();
  await expect(page).toHaveURL(/:\d+\/$/);
  await page.goto("/yut");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("별명이 없으면 표시 이름을, 그것도 없으면 사용자명을 쓴다", async ({ page }) => {
  const shown = `표시${newDiscordId().slice(-7)}`;
  await login(page, "member", undefined, { globalName: shown });
  await expect(page.getByText(shown, { exact: true })).toBeVisible();
  await page.context().clearCookies();
  const id = await login(page, "member", undefined, {});
  // 사용자명 "user" + 19자리 ID를 앞 12자로 줄인 것
  await expect(page.getByText(`user${id}`.slice(0, 12))).toBeVisible();
});

test("다시 로그인하면 같은 계정이고, 디스코드 이름을 바꿨을 때만 닉네임이 바뀐다", async ({ page }) => {
  const id = await enterPlaza(page), nickname = `순찰${id.slice(-8)}`, renamed = `새벽${id.slice(-8)}`;
  const sql = postgres(DATABASE_URL, { max: 1 });
  const account = async () => (await sql`select u.id, u.nickname, u.role, (select array_agg(item_id order by item_id) from user_items where user_id = u.id) as items from users u join accounts a on a.user_id = u.id where a.account_id = ${id}`)[0]!;
  try {
    const before = await account();
    await page.getByRole("button", { name: "나가기" }).click();
    await expect(page).toHaveURL(/\/login$/);
    await page.goto("/arcade");
    await expect(page).toHaveURL(/\/login$/);
    await login(page, "member", id);
    await expect(page.getByText(nickname)).toBeVisible();
    expect(await account()).toEqual(before);

    await page.getByRole("button", { name: "나가기" }).click();
    await expect(page).toHaveURL(/\/login$/);
    await login(page, "member", id, { nick: renamed });
    await expect(page.getByText(renamed)).toBeVisible();
    expect(await account()).toEqual({ ...before, nickname: renamed });
  } finally {
    await sql.end();
  }
});

test("서버 별명을 바꾸면 다시 로그인하지 않아도 한 시간 안에 반영된다", async ({ page }) => {
  const tail = newDiscordId().slice(-6);
  const id = await enterPlaza(page, "member", { nick: `새벽${tail}`, globalName: `노을${tail}`, renamed: `새별명${tail}` });
  await expect(page.getByText(`새벽${tail}`)).toBeVisible();
  const sql = postgres(DATABASE_URL, { max: 1 });
  await sql`update users set membership_verified_at = now() - interval '2 hours' where id = (select user_id from accounts where account_id = ${id})`;
  await sql.end();
  await page.reload();
  await expect(page.getByText(`새별명${tail}`)).toBeVisible();
});

test("봇이 서버에 없으면 새 로그인만 막히고, 이미 들어온 회원은 그대로 쓴다", async ({ page }) => {
  const id = await enterPlaza(page, "evicted");
  const sql = postgres(DATABASE_URL, { max: 1 });
  await sql`update users set membership_verified_at = now() - interval '2 hours' where id = (select user_id from accounts where account_id = ${id})`;
  await page.reload();
  await expect(page.getByText(`순찰${id.slice(-8)}`)).toBeVisible();
  const [row] = await sql`select membership_attempted_at is not null as asked from users where id = (select user_id from accounts where account_id = ${id})`;
  await sql.end();
  expect(row!.asked).toBe(true);

  await page.getByRole("button", { name: "나가기" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await login(page, "botless");
  const alert = page.getByText("계속되면 운영진에게 알려 주세요");
  await expect(alert).toBeVisible();
  expect(await alert.textContent()).not.toMatch(/봇|토큰/);
});

test("조직원이 아니면 계정이 만들어지지 않는다", async ({ page }) => {
  const outsider = await login(page, "outsider");
  await expect(page.getByText("조직 디스코드 서버에서 회원님을 찾지 못했어요")).toBeVisible();
  const roleless = await login(page, "roleless");
  await expect(page.getByText("조직원 역할이 아직 없어요")).toBeVisible();
  const sql = postgres(DATABASE_URL, { max: 1 });
  const rows = await sql`select 1 from accounts where account_id in ${sql([outsider, roleless])}`;
  await sql.end();
  expect(rows).toHaveLength(0);
});

test("정지하면 즉시 쫓겨나고, 복구해야 다시 들어올 수 있다", async ({ page }) => {
  const id = await enterPlaza(page);
  const sql = postgres(DATABASE_URL, { max: 1 });
  try {
    const db = drizzle(sql, { schema });
    const [stored] = await sql`select a.access_token, a.refresh_token, u.id, u.email, u.membership_verified_at from accounts a join users u on u.id = a.user_id where a.account_id = ${id}`;
    expect(stored).toMatchObject({ access_token: null, refresh_token: null });
    expect(stored!.email).toMatch(/@discord\.invalid$/);
    expect(stored!.membership_verified_at).not.toBeNull();

    await suspendUser(db, stored!.id, { actorId: null, reason: "테스트" });
    await page.reload();
    await expect(page).toHaveURL(/\/login$/);
    await login(page, "member", id);
    await expect(page.getByText("이용이 정지된 계정이에요")).toBeVisible();

    await restoreUser(db, stored!.id, { actorId: null, reason: "테스트" });
    await login(page, "member", id);
    await expect(page.getByText(`순찰${id.slice(-8)}`)).toBeVisible();
    const [again] = await sql`select access_token, refresh_token from accounts where account_id = ${id}`;
    expect(again).toMatchObject({ access_token: null, refresh_token: null });
  } finally {
    await sql.end();
  }
});

test("시간이 지나면 봇이 다시 확인해, 역할을 잃은 사람만 내보낸다", async ({ page, browser }) => {
  const sql = postgres(DATABASE_URL, { max: 1 });
  const other = await browser.newPage({ baseURL: "http://127.0.0.1:3100" });
  await withoutWebGL(other);
  try {
    const [stayer, leaver] = [await enterPlaza(page), await enterPlaza(other, "leaver")];
    await sql`update users set membership_verified_at = now() - interval '2 hours' where id in (select user_id from accounts where account_id in ${sql([stayer, leaver])})`;
    await page.reload();
    await expect(page.getByText(`순찰${stayer.slice(-8)}`)).toBeVisible();
    await other.reload();
    await expect(other).toHaveURL(/\/login$/);
    const [row] = await sql`select membership_verified_at > now() - interval '1 minute' as fresh from users where id = (select user_id from accounts where account_id = ${stayer})`;
    expect(row!.fresh).toBe(true);
  } finally {
    await other.close();
    await sql.end();
  }
});

test("쓰지 않는 인증 경로는 닫혀 있고, 로그인 시도는 1분에 10번까지다", async ({ request }) => {
  for (const path of ["get-access-token", "update-user", "sign-up/email", "link-social", "list-sessions"]) {
    expect((await request.post(`/api/auth/${path}`, { data: {} })).status(), path).toBe(404);
  }
  const statuses: number[] = [];
  for (let i = 0; i < 12; i++) {
    statuses.push((await request.post("/api/auth/sign-in/social", { data: { provider: "discord", callbackURL: "/", disableRedirect: true } })).status());
  }
  expect(statuses.filter((s) => s === 429)).toHaveLength(2);
  expect((await request.post("/api/auth/sign-in/social", { data: { provider: "discord", callbackURL: "https://evil.example" }, headers: { "x-forwarded-for": "10.9.9.9" } })).status()).toBe(403);
});

test("매일 점검은 비밀 값을 아는 예약 작업만 실행할 수 있다", async ({ request }) => {
  expect((await request.get("/api/cron/daily")).status()).toBe(401);
  expect((await request.get("/api/cron/daily", { headers: { authorization: "Bearer wrong" } })).status()).toBe(401);
  const ok = await request.get("/api/cron/daily", { headers: { authorization: `Bearer ${serverEnv.CRON_SECRET}` } });
  expect(await ok.json()).toEqual({ problems: expect.any(Number) });
});
