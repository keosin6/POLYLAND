import { enterPlaza, expect, test, withoutWebGL } from "./support/login";
import { grant } from "./support/points";

test("상점 안에서 입어 보고 돌아본 뒤 사서 입고, 나가면 광장의 상점 앞에 선다", async ({ page, context }) => {
  const entry = await context.newPage();
  await withoutWebGL(entry);
  await grant(await enterPlaza(entry), 900);
  await entry.close();
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.goto("/shop");
  await page.getByRole("link", { name: "상점 안으로 들어가기" }).click();
  const room = page.locator('[data-room="shop"][data-status="ready"]');
  await expect(room).toBeVisible({ timeout: 30_000 });
  // 가운데 계산대는 들어서면 바로 보인다.
  await page.getByLabel("전시").getByRole("button", { name: "오늘의 진열대" }).click();
  const card = page.getByRole("dialog", { name: "오늘의 진열대" });
  await card.getByRole("button", { name: "별밤 망토" }).click();
  await expect(card.getByText("300포인트가 더 필요해요")).toBeVisible();
  await expect(card.getByRole("button", { name: /로 사기/ })).toHaveCount(0);
  await card.getByRole("button", { name: "족두리" }).click();
  await card.getByRole("button", { name: "돌아보기" }).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  // 사기와 닫기는 물건을 넘겨 보지 않아도 늘 화면 안에 있다.
  await expect(card.getByRole("button", { name: "닫기" })).toBeInViewport({ ratio: 1 });
  await card.getByRole("button", { name: "400포인트로 사기" }).click();
  await expect(card.getByText("샀어요")).toBeVisible();
  await expect(card.getByTestId("balance")).toHaveText("500포인트");
  await card.getByRole("button", { name: "지금 입기" }).click();
  await expect(card.getByText("입었어요")).toBeVisible();
  // 갈아입어도 방을 다시 짓지 않는다.
  await expect(room).toBeVisible();
  await card.getByRole("button", { name: "닫기" }).click();
  await expect(card).toHaveCount(0);
  await page.getByRole("link", { name: "나가기", exact: true }).click();
  await expect(page.locator('[data-status="ready"]:not([data-room])')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByLabel("둘러볼 곳").getByRole("link", { name: "상점" })).toHaveAttribute("data-near", "true");
  await page.goto("/avatar");
  await page.getByRole("button", { name: "모자", exact: true }).click();
  await expect(page.getByRole("button", { name: "족두리" })).toHaveAttribute("aria-pressed", "true");
  expect(errors).toEqual([]);
});
