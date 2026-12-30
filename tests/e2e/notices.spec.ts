import postgres from "postgres";
import { DATABASE_URL } from "./support/env";
import { enterPlaza, expect, test, withoutWebGL } from "./support/login";

test.beforeEach(({ page }) => withoutWebGL(page));

test("운영실에서 올린 공지와 보낸 포인트가 회원의 광장에 뜨고, 보고 나면 알림이 사라진다", async ({ page, browser }, info) => {
  const sql = postgres(DATABASE_URL, { max: 1 }), title = `시험 공지 ${info.project.name} ${Date.now() % 1e6}`;
  const other = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": "10.9.8.6" } });
  try {
    const id = await enterPlaza(page);
    await sql`update users set role = 'admin' where id = (select user_id from accounts where account_id = ${id})`;
    const memberPage = await other.newPage();
    await withoutWebGL(memberPage);
    const memberId = await enterPlaza(memberPage), nickname = `순찰${memberId.slice(-8)}`;

    await page.goto("/admin?tab=notices");
    await page.getByRole("button", { name: "새 공지 쓰기" }).click();
    await page.getByLabel(/^제목/).fill(title);
    await page.getByLabel("내용").fill("첫 줄이에요.\n둘째 줄이에요.");
    await page.getByRole("button", { name: "올리기" }).click();
    await expect(page.getByRole("listitem").filter({ hasText: title })).toBeVisible();

    await page.goto(`/admin?tab=members&q=${encodeURIComponent(nickname)}`);
    await page.getByRole("link", { name: nickname }).click();
    await page.getByRole("button", { name: `${nickname}에게 포인트 보내기` }).click();
    await page.getByLabel(/^보낼 포인트/).fill("250");
    await page.getByLabel("함께 보낼 말").fill("시험을 도와줘서 고마워요");
    await page.getByRole("button", { name: "보내기", exact: true }).click();
    await expect(page.getByText("250포인트를 보냈어요.")).toBeVisible();

    await memberPage.goto("/");
    await expect(memberPage.getByRole("link", { name: "250포인트가 왔어요" })).toBeVisible();
    // 긴 알림이 내 정보를 화면 밖으로 밀지 않는다.
    const box = await memberPage.getByRole("button", { name: "나가기" }).boundingBox();
    expect(box!.x + box!.width).toBeLessThanOrEqual(memberPage.viewportSize()!.width);
    await memberPage.getByRole("link", { name: "250포인트가 왔어요" }).click();
    await expect(memberPage.getByRole("heading", { name: title })).toBeVisible();
    await expect(memberPage.getByText("시험을 도와줘서 고마워요")).toBeVisible();
    expect(await memberPage.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    await expect.poll(async () => {
      await memberPage.goto("/");
      return memberPage.getByRole("link", { name: "250포인트가 왔어요" }).count();
    }).toBe(0);
    await memberPage.goto("/shop/history");
    await expect(memberPage.getByText("운영실에서 받음: 시험을 도와줘서 고마워요")).toBeVisible();

    await page.goto("/admin?tab=notices");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    await page.getByRole("button", { name: `${title} 내리기` }).click();
    await page.getByLabel(`${title} 내리기 사유`).fill("시험 끝");
    await page.getByRole("button", { name: "내리기", exact: true }).click();
    await expect(page.getByRole("listitem").filter({ hasText: title })).toHaveCount(0);
  } finally {
    await other.close();
    await sql.end();
  }
});

test("관리자만 광장에서 포인트 뿌리기를 보고, 저마다 받을 포인트를 미리 확인한다", async ({ page }) => {
  const sql = postgres(DATABASE_URL, { max: 1 });
  try {
    const id = await enterPlaza(page), opener = page.getByRole("button", { name: "포인트 뿌리기" });
    await expect(opener).toHaveCount(0);
    await sql`update users set role = 'admin' where id = (select user_id from accounts where account_id = ${id})`;
    await page.goto("/");
    await opener.click();
    const panel = page.getByRole("dialog", { name: "모두에게 포인트 뿌리기" });
    await panel.getByLabel(/^포인트/).fill("500000");
    await expect(panel.getByRole("button", { name: /^\d+명에게 500,000포인트씩 보내기$/ })).toBeEnabled();
    await panel.getByLabel("나누는 방법").selectOption("split");
    await expect(panel.getByRole("button", { name: /500,000포인트씩/ })).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    await panel.getByRole("button", { name: "그만두기" }).click();
    await expect(panel).toHaveCount(0);
  } finally {
    await sql.end();
  }
});
