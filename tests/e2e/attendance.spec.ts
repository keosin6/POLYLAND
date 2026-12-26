import { enterPlaza, expect, test, withoutWebGL } from "./support/login";

test("광장에서 출석하러 가 포인트를 받고, 다시 받을 수는 없다", async ({ page }) => {
  await withoutWebGL(page);
  await enterPlaza(page);
  await page.getByRole("link", { name: "오늘 20포인트 받기" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "출석" })).toBeVisible();
  await page.getByRole("button", { name: "출석하고 20포인트 받기" }).click();
  await expect(page.getByText("출석했어요. 20포인트를 받았어요.")).toBeVisible();
  await expect(page.getByRole("button", { name: /출석하고/ })).toHaveCount(0);
  await expect(page.locator('[aria-current="date"]')).toContainText("출석");
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await page.getByRole("link", { name: "포인트 내역" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: "출석 보상" })).toContainText("+20");
  await page.goto("/");
  await expect(page.getByRole("link", { name: "1일째 완료" })).toBeVisible();
});
