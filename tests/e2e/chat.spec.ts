import postgres from "postgres";
import { DATABASE_URL } from "./support/env";
import { enterPlaza, expect, test, withoutWebGL } from "./support/login";

test("둘이 이야기를 나누고, 운영자가 가린 글은 상대 화면에서도 사라진다", async ({ page, browser }, info) => {
  const sql = postgres(DATABASE_URL, { max: 1 }), stamp = `${info.project.name}${Date.now() % 1e6}`;
  const context = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": "10.9.7.6" } }), friend = await context.newPage();
  try {
    await withoutWebGL(page);
    await withoutWebGL(friend);
    await enterPlaza(page);
    await enterPlaza(friend);
    const name = (await friend.locator('strong a[href^="/u/"]').textContent())!;
    await sql`update users set role = 'moderator' where nickname = ${name}`;
    for (const p of [page, friend]) await p.getByRole("button", { name: /^채팅/ }).click();
    const box = page.getByRole("region", { name: "채팅" }), log = page.getByRole("log", { name: "대화" });

    await box.getByLabel("보낼 말").fill(`<b>순찰</b> ${stamp}`);
    await box.getByLabel("보낼 말").press("Enter");
    await expect(log.getByText(`<b>순찰</b> ${stamp}`, { exact: true })).toBeVisible();
    await expect(box.getByLabel("보낼 말")).toHaveValue("");
    await expect(box.getByRole("button", { name: "보내기" })).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    await expect(log.getByRole("button")).toHaveCount(0);

    const theirs = friend.getByRole("log", { name: "대화" }).getByText(`<b>순찰</b> ${stamp}`, { exact: true });
    await expect(theirs).toBeVisible({ timeout: 15_000 });
    // 다른 화면으로 옮겨도 대화가 이어지고, 다시 열 수 있다.
    await box.getByRole("button", { name: "접기" }).click();
    await expect(box).toHaveCount(0);
    await page.getByRole("button", { name: /^채팅/ }).click();
    await expect(log.getByText(`<b>순찰</b> ${stamp}`, { exact: true })).toBeVisible();

    await friend.getByRole("button", { name: new RegExp(`글 가리기: .*${stamp}`) }).click();
    await expect(theirs).toHaveCount(0);
    await expect(log.getByText(stamp)).toHaveCount(0, { timeout: 15_000 });
  } finally {
    await sql.end();
    await context.close();
  }
});

test("광장에서 T로 채팅을 열고, 적는 동안에는 걷지 않으며, 말풍선이 뜬다", async ({ page, isMobile }) => {
  test.skip(isMobile, "키보드로 여는 것은 데스크톱에서만 확인한다");
  await enterPlaza(page);
  await expect(page.locator('[data-status="ready"]').first()).toBeVisible({ timeout: 30_000 });
  await page.keyboard.press("t");
  const field = page.getByLabel("보낼 말");
  await expect(field).toBeFocused();
  await expect(field).toHaveValue("");
  await field.pressSequentially("wasd 순찰");
  await expect(field).toHaveValue("wasd 순찰");
  await field.press("Enter");
  // 말풍선의 글은 ::after에 그려서 자리표의 크기가 0이다.
  await expect(page.locator('[data-say="wasd 순찰"]')).toHaveCount(1);
  await field.press("Escape");
  await expect(field).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^채팅/ })).toBeFocused();
});
