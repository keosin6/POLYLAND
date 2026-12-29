import { enterPlaza, expect, test, withoutWebGL } from "./support/login";

test.beforeEach(async ({ context }) => {
  const entry = await context.newPage();
  await withoutWebGL(entry);
  await enterPlaza(entry);
  await entry.close();
});

test("의상실 안에서 갈아입고 색을 바꿔 저장하면, 나가서도 그 모습이고 광장의 의상실 앞에 선다", async ({ page }) => {
  const errors: string[] = [], shared: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("request", (r) => { if (r.url().includes("/api/plaza")) shared.push(r.url()); });
  await page.goto("/avatar");
  await page.getByRole("link", { name: "의상실 안으로 들어가기" }).click();
  const room = page.locator('[data-room="wardrobe"][data-status="ready"]');
  await expect(room).toBeVisible({ timeout: 30_000 });
  await page.getByLabel("전시").getByRole("button", { name: "거울" }).click();
  const mirror = page.getByRole("dialog", { name: "거울" });
  await expect(mirror.getByRole("button", { name: "저장하기" })).toBeDisabled();
  // 머리색을 바꾸고 모자를 벗는다.
  await mirror.getByRole("button", { name: "색", exact: true }).click();
  await mirror.getByRole("spinbutton").first().fill("200");
  await expect(mirror.getByText("아직 저장하지 않았어요.")).toBeVisible();
  await mirror.getByRole("button", { name: "모자", exact: true }).click();
  await mirror.getByRole("button", { name: "벗기" }).click();
  await mirror.getByRole("button", { name: "돌아보기" }).click();
  for (const name of ["저장하기", "닫기"]) await expect(mirror.getByRole("button", { name })).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  // 카드를 닫아도 저장하지 않은 것을 알려 준다.
  await mirror.getByRole("button", { name: "닫기" }).click();
  await expect(page.getByText("갈아입은 모습을 아직 저장하지 않았어요.")).toBeVisible();
  await page.getByRole("button", { name: "저장하기" }).click();
  await expect(page.getByText("갈아입은 모습을 아직 저장하지 않았어요.")).toHaveCount(0);
  // 갈아입어도 방을 다시 짓지 않고, 나만의 방이라 위치를 서버에 보내지 않는다.
  await expect(room).toBeVisible();
  expect(shared).toEqual([]);
  await page.getByRole("link", { name: "나가기", exact: true }).click();
  await expect(page.locator('[data-status="ready"]:not([data-room])')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByLabel("둘러볼 곳").getByRole("link", { name: "의상실" })).toHaveAttribute("data-near", "true");
  await page.goto("/avatar");
  await expect(page.getByRole("spinbutton").first()).toHaveValue("200");
  await page.getByRole("button", { name: "모자", exact: true }).click();
  await expect(page.getByRole("button", { name: "벗기" })).toHaveAttribute("aria-pressed", "true");
  expect(errors).toEqual([]);
});

test("3D를 그릴 수 없으면 의상실 목록을 안내한다", async ({ page }) => {
  await withoutWebGL(page);
  await page.goto("/avatar/inside");
  await page.getByRole("link", { name: "의상실 목록으로 보기" }).click();
  await expect(page).toHaveURL(/\/avatar$/);
});
