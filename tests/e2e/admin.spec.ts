import postgres from "postgres";
import { DATABASE_URL } from "./support/env";
import { enterPlaza, expect, test, withoutWebGL } from "./support/login";

test.beforeEach(({ page }) => withoutWebGL(page));

test("운영실: 조직원은 못 들어오고, 관리자는 회원을 정지했다가 풀 수 있다", async ({ page, browser }) => {
  const sql = postgres(DATABASE_URL, { max: 1 });
  const other = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": "10.9.8.7" } });
  try {
    const id = await enterPlaza(page);
    await expect(page.getByRole("link", { name: "운영실" })).toHaveCount(0);
    await page.goto("/admin");
    await expect(page).toHaveURL(/:\d+\/$/);

    await sql`update users set role = 'admin' where id = (select user_id from accounts where account_id = ${id})`;
    const memberPage = await other.newPage();
    await withoutWebGL(memberPage);
    const memberId = await enterPlaza(memberPage), nickname = `순찰${memberId.slice(-8)}`;

    await page.goto("/");
    await page.getByRole("link", { name: "운영실" }).click();
    await page.getByRole("link", { name: "회원", exact: true }).click();
    await page.getByLabel("닉네임").fill(nickname);
    await page.getByRole("button", { name: "찾기" }).click();
    await page.getByRole("link", { name: nickname }).click();
    await page.getByRole("button", { name: `${nickname} 정지하기` }).click();
    await page.getByLabel(`${nickname} 정지하기 사유`).fill("시험 정지");
    await page.getByRole("button", { name: "정지하기", exact: true }).click();
    await expect(page.getByText("조직원 · 정지됨", { exact: false })).toBeVisible();
    await memberPage.goto("/arcade");
    await expect(memberPage).toHaveURL(/\/login/);

    await page.getByRole("button", { name: `${nickname} 정지 풀기` }).click();
    await page.getByLabel(`${nickname} 정지 풀기 사유`).fill("시험 끝");
    await page.getByRole("button", { name: "정지 풀기", exact: true }).click();
    await expect(page.getByText("조직원 · 활동 중", { exact: false })).toBeVisible();

    await page.getByRole("link", { name: "운영 기록" }).click();
    await expect(page.getByRole("listitem").filter({ hasText: nickname }).filter({ hasText: "시험 정지" })).toBeVisible();
    for (const tab of ["", "?tab=members", "?tab=games", "?tab=log"]) {
      await page.goto(`/admin${tab}`);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    }
  } finally {
    await other.close();
    await sql.end();
  }
});
