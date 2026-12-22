import type { Page } from "@playwright/test";
import { enterPlaza, expect, test, withoutWebGL } from "./support/login";

const SECTIONS = [["오락실", "/arcade"], ["의상실", "/avatar"], ["명예의 전당", "/hall"], ["도감 서고", "/collection"], ["상점", "/shop"]] as const;

function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  return errors;
}

const signX = async (page: Page) => (await page.getByLabel("광장 건물").getByRole("link", { name: "명예의 전당" }).boundingBox())!.x;

// 입장은 3D를 끈 창에서 마치고, 각 테스트는 같은 로그인으로 새 창에서 시작한다.
test.beforeEach(async ({ context }) => {
  const entry = await context.newPage();
  await withoutWebGL(entry);
  await enterPlaza(entry);
  await entry.close();
});

test("광장이 그려지고 캐릭터가 걸으면 화면이 따라간다", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/");
  await expect(page.locator('[data-status="ready"]')).toBeVisible({ timeout: 30_000 });
  const before = await signX(page);
  await page.keyboard.down("ArrowRight");
  await expect.poll(() => signX(page), { timeout: 20_000 }).toBeLessThan(before - 15);
  await page.keyboard.up("ArrowRight");
  expect(errors).toEqual([]);
});

test("간판을 누르면 건물로 들어간다", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('[data-status="ready"]')).toBeVisible({ timeout: 30_000 });
  await page.getByLabel("광장 건물").getByRole("link", { name: "명예의 전당" }).click();
  await expect(page).toHaveURL(/\/hall$/);
});

test("바닥을 눌러 오락실 문 앞까지 걸어가 Enter로 들어간다", async ({ page, isMobile }) => {
  test.skip(isMobile, "좁은 화면에서는 오락실이 처음에 보이지 않는다");
  await page.goto("/");
  await expect(page.locator('[data-status="ready"]')).toBeVisible({ timeout: 30_000 });
  const sign = page.getByLabel("광장 건물").getByRole("link", { name: "오락실" });
  const box = (await sign.boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, page.viewportSize()!.height * 0.63);
  await expect(sign).toHaveAttribute("data-near", "true", { timeout: 40_000 });
  await page.keyboard.press("Enter");
  // 3D를 소프트웨어로 그리는 동안에는 화면이 바뀌는 데에도 시간이 걸린다.
  await expect(page).toHaveURL(/\/arcade$/, { timeout: 15_000 });
});

test("WebGL이 없어도 메뉴로 이동할 수 있다", async ({ page }) => {
  await withoutWebGL(page);
  await page.goto("/");
  await expect(page.locator('[data-status="failed"]')).toBeVisible();
  await page.getByLabel("주 메뉴").getByRole("link", { name: "오락실" }).click();
  await expect(page).toHaveURL(/\/arcade$/);
});

for (const [title, path] of SECTIONS) {
  test(`${title} 화면이 열리고 가로로 넘치지 않는다`, async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    await expect(page.getByLabel("주 메뉴").locator('[aria-current="page"]')).toHaveAttribute("href", path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });
}
