import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../../src/db/schema";
import { applyPoints } from "../../src/modules/points/ledger";
import { DATABASE_URL } from "./support/env";
import { enterPlaza, expect, test, withoutWebGL } from "./support/login";

async function grant(discordId: string, amount: number) {
  const sql = postgres(DATABASE_URL, { max: 1 });
  try {
    const [account] = await sql`select user_id from accounts where account_id = ${discordId}`;
    await applyPoints(drizzle(sql, { schema }), { userId: account!.user_id, amount, reason: "admin_adjust", idempotencyKey: `admin:e2e-${discordId}` });
  } finally {
    await sql.end();
  }
}

test.beforeEach(({ page }) => withoutWebGL(page));

test("오락실에서 도박장으로 가서 크래시에 포인트를 걸고 결과를 받는다", async ({ page }) => {
  await grant(await enterPlaza(page), 200);
  await page.goto("/arcade");
  await page.getByRole("link", { name: /도박장/ }).click();
  await expect(page.getByTestId("left")).toHaveText("500");
  await page.getByRole("link", { name: /크래시/ }).click();
  await page.getByText("50", { exact: true }).click();
  // 1.1배에 저절로 받게 해 두면 받았든 꺼졌든 1초 안에 끝난다.
  await page.getByRole("checkbox").check();
  await page.getByLabel("자동으로 받을 배수").fill("1.1");
  await page.getByRole("button", { name: "50포인트 걸고 띄우기" }).click();
  await expect(page.getByRole("status")).toContainText(/받았어요|꺼졌어요/, { timeout: 15_000 });
  await expect(page.getByTestId("balance")).toHaveText(/^(205|150)포인트$/);
  await page.goto("/shop/history");
  await expect(page.getByText("크래시 걸기")).toBeVisible();
});

test("블랙잭을 연습으로 끝까지 한다", async ({ page }) => {
  await enterPlaza(page);
  await page.goto("/casino/blackjack");
  // 가진 포인트가 없으면 연습만 고를 수 있다.
  await expect(page.getByRole("radio", { name: "10", exact: true })).toBeDisabled();
  await page.getByRole("button", { name: "연습으로 시작" }).click();
  await expect(page.getByTestId("total")).toBeVisible();
  const stand = page.getByRole("button", { name: "멈추기" });
  if (await stand.isVisible()) {
    // 새로 고쳐도 하던 판이 이어진다.
    const total = await page.getByTestId("total").innerText();
    await page.reload();
    await expect(page.getByTestId("total")).toHaveText(total);
    await stand.click();
  }
  await expect(page.getByRole("status")).toContainText("연습 판이에요");
  await expect(page.getByRole("button", { name: "연습으로 시작" })).toBeVisible();
});

test("두 사람이 같은 탁자에 앉아 포커를 치고, 일어나면 칩이 포인트로 돌아온다", async ({ page, browser }, info) => {
  const table = info.project.name.includes("mobile") ? "poker-2" : "poker-1";
  const context = await browser.newContext({ baseURL: info.project.use.baseURL, extraHTTPHeaders: { "x-forwarded-for": `10.77.${info.workerIndex % 250}.${info.retry + 1}` } });
  const other = await context.newPage();
  await withoutWebGL(other);
  await grant(await enterPlaza(page), 150);
  await grant(await enterPlaza(other), 150);
  for (const p of [page, other]) {
    await p.goto(`/casino/table/${table}`);
    await p.getByRole("button", { name: "100포인트로 앉기" }).click();
    await expect(p.getByTestId("chips")).toBeVisible();
  }
  const call = (p: typeof page) => p.getByRole("button", { name: /^(콜|체크)/ });
  await expect.poll(async () => (await call(page).isVisible()) || (await call(other).isVisible()), { timeout: 15_000 }).toBe(true);
  // 남의 카드는 덮여 있다.
  await expect(page.getByRole("img", { name: "덮인 카드" })).toHaveCount(2);
  const [mine, yours] = (await call(page).isVisible()) ? [page, other] : [other, page];
  await call(mine).click();
  await expect(call(yours)).toBeVisible({ timeout: 10_000 });
  await yours.getByRole("button", { name: "죽고 일어나기" }).click();
  await expect(yours.getByRole("button", { name: "100포인트로 앉기" })).toBeVisible();
  await expect(mine.getByRole("status")).toContainText("획득", { timeout: 10_000 });
  await mine.getByRole("button", { name: "일어나기" }).click();
  await yours.goto("/casino");
  await expect(yours.getByTestId("balance")).toHaveText("148포인트");
  await mine.goto("/casino");
  await expect(mine.getByTestId("balance")).toHaveText("152포인트");
  await context.close();
});

test("혼자서도 섯다 연습 탁자에서 컴퓨터와 한 판을 한다", async ({ page }) => {
  await enterPlaza(page);
  await page.goto("/casino/table/seotda-free");
  await page.getByRole("button", { name: "연습으로 앉기" }).click();
  await expect(page.getByText("컴퓨터", { exact: true }).first()).toBeVisible({ timeout: 10_000 });
  await expect(page.getByRole("button", { name: /^(콜|체크)/ })).toBeVisible({ timeout: 25_000 });
  await page.getByRole("button", { name: /^(콜|체크)/ }).click();
  await expect(page.getByRole("status")).toContainText(/획득|비겼어요/, { timeout: 25_000 });
});
