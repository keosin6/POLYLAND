import { enterPlaza, expect, test, withoutWebGL } from "./support/login";

test.beforeEach(async ({ context }) => {
  const entry = await context.newPage();
  await withoutWebGL(entry);
  await enterPlaza(entry);
  await entry.close();
});

test("서고 안에서 전시실을 골라 걸쳐 보고 갈아입은 뒤, 홀을 지나 광장으로 나간다", async ({ page }) => {
  const errors: string[] = [], shared: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("request", (r) => { if (r.url().includes("/api/plaza")) shared.push(r.url()); });
  await page.goto("/collection");
  await page.getByRole("link", { name: "서고 안으로 들어가기" }).click();
  const lobby = page.locator('[data-room="collection"][data-status="ready"]');
  await expect(lobby).toBeVisible({ timeout: 30_000 });
  await page.getByLabel("전시", { exact: true }).getByRole("button", { name: "내 도감" }).click();
  const book = page.getByRole("dialog", { name: "내 도감" });
  await expect(book.getByText(/개를 모았어요/)).toBeVisible();
  await book.getByRole("link", { name: "머리", exact: true }).click();
  await expect(page.locator('[data-room="collection-hair"][data-status="ready"]')).toBeVisible({ timeout: 30_000 });
  await page.getByLabel("전시", { exact: true }).getByRole("button", { name: "1번 진열장" }).click();
  const card = page.getByRole("dialog", { name: "1번 진열장" });
  // 처음 받은 머리가 앞에 걸려 있고, 그 자리에서 갈아입을 수 있다.
  await card.getByRole("button", { name: /보유 중/ }).last().click();
  await expect(card.getByText(/에 얻었어요/)).toBeVisible();
  await card.getByRole("button", { name: "지금 입기" }).click();
  await expect(card.getByText("입었어요")).toBeVisible();
  await card.getByRole("button", { name: "돌아보기" }).click();
  await expect(card.getByRole("button", { name: "닫기" })).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await card.getByRole("button", { name: "닫기" }).click();
  // 갈래마다 방이 따로 있다. 맨 끝 갈래를 골라도 그 단추가 화면 안에 있다.
  await page.getByLabel("갈래").getByRole("link", { name: /별난 머리/ }).click();
  await expect(page.getByRole("heading", { name: "별난 머리 전시실" })).toBeVisible();
  await expect(page.locator('[data-room="collection-hair"][data-status="ready"]')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByLabel("갈래").getByRole("link", { name: /별난 머리/ })).toBeInViewport({ ratio: 1 });
  await page.getByRole("link", { name: "나가기", exact: true }).click();
  await expect(lobby).toBeVisible({ timeout: 30_000 });
  // 나만의 방이라 위치를 서버에 보내지 않는다.
  expect(shared).toEqual([]);
  await page.getByRole("link", { name: "나가기", exact: true }).click();
  await expect(page.locator('[data-status="ready"]:not([data-room])')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByLabel("둘러볼 곳").getByRole("link", { name: "도감 서고" })).toHaveAttribute("data-near", "true");
  expect(errors).toEqual([]);
});

test("없는 전시실은 열리지 않고, 3D를 그릴 수 없으면 도감 목록을 안내한다", async ({ page }) => {
  expect((await page.goto("/collection/inside/title"))!.status()).toBe(404);
  await withoutWebGL(page);
  await page.goto("/collection/inside");
  await page.getByRole("link", { name: "도감 목록으로 보기" }).click();
  await expect(page).toHaveURL(/\/collection$/);
});
