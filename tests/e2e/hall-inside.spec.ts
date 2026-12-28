import { enterPlaza, expect, test, withoutWebGL } from "./support/login";

test.beforeEach(async ({ context }) => {
  const entry = await context.newPage();
  await withoutWebGL(entry);
  await enterPlaza(entry);
  await entry.close();
});

test("전당 안에서 받침대의 순위를 보고, 나가면 광장의 전당 문 앞에 선다", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.goto("/hall");
  await page.getByRole("link", { name: "전당 안으로 들어가기" }).click();
  await expect(page.locator('[data-room="hall"][data-status="ready"]')).toBeVisible({ timeout: 30_000 });
  await page.getByLabel("전시").getByRole("button", { name: "종합 순위" }).click();
  const board = page.getByRole("dialog", { name: "종합 순위" });
  await expect(board.getByRole("link", { name: "전체 순위" })).toHaveAttribute("href", "/hall");
  await board.getByRole("button", { name: "닫기" }).click();
  await expect(board).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await page.getByRole("link", { name: "나가기", exact: true }).click();
  await expect(page.locator('[data-status="ready"]:not([data-room])')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByLabel("둘러볼 곳").getByRole("link", { name: "명예의 전당" })).toHaveAttribute("data-near", "true");
  expect(errors).toEqual([]);
});

test("3D를 그릴 수 없으면 순위표를 안내한다", async ({ page }) => {
  await withoutWebGL(page);
  await page.goto("/hall/inside");
  await page.getByRole("link", { name: "순위표로 보기" }).click();
  await expect(page).toHaveURL(/\/hall$/);
});
