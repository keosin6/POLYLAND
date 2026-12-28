import postgres from "postgres";
import { DATABASE_URL } from "./support/env";
import { enterPlaza, expect, test, withoutWebGL } from "./support/login";

test.beforeEach(({ page }) => withoutWebGL(page));

test("처음 온 사람에게 안내가 뜨고, 마치면 사라지며, 안내 화면에서 다시 볼 수 있다", async ({ page }) => {
  await enterPlaza(page);
  const coach = page.getByRole("region", { name: "처음 안내" });
  await expect(coach).toContainText("가람");
  for (const title of ["간판과 주민", "지도", "출석 포인트", "꾸미고"]) {
    await coach.getByRole("button", { name: "다음" }).click();
    await expect(coach.getByRole("heading")).toContainText(title);
    await expect(coach.getByRole("button").last()).toBeInViewport({ ratio: 1 });
  }
  await coach.getByRole("button", { name: "둘러보기" }).click();
  await expect(coach).toHaveCount(0);
  await expect.poll(async () => { await page.reload(); return coach.count(); }).toBe(0);

  await page.getByRole("link", { name: "처음 안내" }).click();
  await expect(page.getByRole("heading", { name: /먼저 해 볼 것 0 \/ 4/ })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await page.getByRole("button", { name: "광장에서 안내 다시 보기" }).click();
  await expect(page).toHaveURL(/:\d+\/$/);
  await expect(coach).toBeVisible();
  await coach.getByRole("button", { name: "그만 보기" }).click();
  await expect(coach).toHaveCount(0);
});

test("건의를 보내면 운영실에 뜨고, 답장하면 보낸 사람의 광장에 알린다", async ({ page, browser }, info) => {
  const sql = postgres(DATABASE_URL, { max: 1 }), body = `상점에 정렬이 있으면 좋겠어요 ${info.project.name} ${Date.now() % 1e6}`;
  const other = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": "10.9.8.5" } });
  try {
    await enterPlaza(page);
    await page.getByRole("link", { name: "건의함" }).click();
    await page.getByText("바라는 점", { exact: true }).click();
    await page.getByLabel("내용").fill(body);
    await page.getByRole("button", { name: "보내기" }).click();
    await expect(page.getByRole("status")).toContainText("잘 받았어요");
    await expect(page.getByLabel("내용")).toHaveValue("");
    const mine = page.getByRole("region", { name: "내가 보낸 건의" });
    await expect(mine).toContainText(body);
    await expect(mine).toContainText("답장을 기다리고 있어요");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);

    const staff = await other.newPage();
    await withoutWebGL(staff);
    const id = await enterPlaza(staff);
    await sql`update users set role = 'moderator' where id = (select user_id from accounts where account_id = ${id})`;
    await staff.goto("/");
    await staff.getByRole("link", { name: /^새 건의 \d+개$/ }).click();
    const letter = staff.getByRole("listitem").filter({ hasText: body });
    await letter.getByRole("button", { name: /에게 답장하기$/ }).click();
    await letter.getByRole("textbox").fill("좋은 생각이에요.\n다음에 넣을게요.");
    await letter.getByRole("button", { name: "보내기" }).click();
    await expect(letter.getByRole("button", { name: "답장 고치기" })).toBeVisible();
    expect(await staff.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);

    await page.goto("/");
    await page.getByRole("link", { name: "답장이 왔어요" }).click();
    await expect(mine).toContainText("다음에 넣을게요.");
    await expect.poll(async () => { await page.goto("/"); return page.getByRole("link", { name: "답장이 왔어요" }).count(); }).toBe(0);
    // 다른 조직원은 운영실에 들어갈 수 없다.
    await page.goto("/admin?tab=suggestions");
    await expect(page).toHaveURL(/:\d+\/$/);
  } finally {
    await other.close();
    await sql.end();
  }
});
