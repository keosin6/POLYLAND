import type { Page } from "@playwright/test";
import { enterPlaza, expect, test, withoutWebGL } from "./support/login";

const SECTIONS = [["오락실", "/arcade"], ["대결장", "/duel"], ["도박장", "/casino"], ["의상실", "/avatar"], ["명예의 전당", "/hall"], ["도감 서고", "/collection"], ["상점", "/shop"]] as const;

function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  return errors;
}

const signX = async (page: Page) => (await page.getByLabel("둘러볼 곳").getByRole("link", { name: "명예의 전당" }).boundingBox())!.x;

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
  await page.getByLabel("둘러볼 곳").getByRole("link", { name: "명예의 전당" }).click();
  await expect(page).toHaveURL(/\/hall\/inside$/);
});

test("바닥을 눌러 오락실 문 앞까지 걸어가 Enter로 들어간다", async ({ page, isMobile }) => {
  test.skip(isMobile, "좁은 화면에서는 오락실이 처음에 보이지 않는다");
  await page.goto("/");
  await expect(page.locator('[data-status="ready"]')).toBeVisible({ timeout: 30_000 });
  const sign = page.getByLabel("둘러볼 곳").getByRole("link", { name: "오락실" });
  const box = (await sign.boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, page.viewportSize()!.height * 0.63);
  await expect(sign).toHaveAttribute("data-near", "true", { timeout: 40_000 });
  await page.keyboard.press("Enter");
  // 3D를 소프트웨어로 그리는 동안에는 화면이 바뀌는 데에도 시간이 걸린다.
  await expect(page).toHaveURL(/\/arcade\/inside$/, { timeout: 15_000 });
});

test("지도에서 고른 지역의 간판으로 게임에 들어가고, 돌아오면 그 자리에서 이어 걷는다", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('[data-status="ready"]')).toBeVisible({ timeout: 30_000 });
  await page.getByRole("button", { name: "지도", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "순찰 훈련장" }).click();
  await expect(page.getByText(/^순찰 훈련장,/)).toBeVisible();
  await page.getByLabel("둘러볼 곳").getByRole("link", { name: "반응속도 테스트" }).click();
  await expect(page).toHaveURL(/\/arcade\/reaction$/, { timeout: 15_000 });
  await page.getByLabel("주 메뉴").getByRole("link", { name: "광장" }).click();
  await expect(page.getByText(/^순찰 훈련장,/)).toBeVisible({ timeout: 30_000 });
});

test("함께 접속한 조직원이 서로 보이고, 나가면 사라진다", async ({ page, browser, isMobile }) => {
  test.skip(isMobile, "두 창을 3D로 그려야 해서 데스크톱에서만 확인한다");
  const nickname = async (p: Page) => (await p.locator('strong a[href^="/u/"]').textContent())!;
  const context = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": "10.250.1.1" } });
  const friend = await context.newPage();
  await enterPlaza(friend);
  await page.goto("/");
  await expect(friend.getByText(await nickname(page), { exact: true })).toBeVisible({ timeout: 40_000 });
  const label = page.getByText(await nickname(friend), { exact: true });
  await expect(label).toBeVisible({ timeout: 40_000 });
  await context.close();
  await expect(label).toHaveCount(0, { timeout: 40_000 });
});

test("WebGL이 없어도 메뉴로 이동할 수 있다", async ({ page }) => {
  await withoutWebGL(page);
  await page.goto("/");
  await expect(page.locator('[data-status="failed"]')).toBeVisible();
  await page.getByLabel("주 메뉴").getByRole("link", { name: "오락실" }).click();
  await expect(page).toHaveURL(/\/arcade\/inside$/);
  await page.getByRole("link", { name: "게임 목록으로 보기" }).click();
  await expect(page).toHaveURL(/\/arcade$/);
});

test("아래 메뉴는 건물 안으로 가고, 어느 방에서든 목록으로 볼 수 있다", async ({ page }) => {
  await page.goto("/attendance");
  const menu = page.getByLabel("주 메뉴");
  await expect(menu.getByRole("link")).toHaveCount(9);
  expect(await menu.getByRole("link").evaluateAll((all) => all.map((a) => a.getAttribute("href")))).toEqual(["/", ...["arcade", "duel", "casino", "avatar", "hall", "collection", "shop", "gacha"].map((id) => `/${id}/inside`)]);
  await menu.getByRole("link", { name: "전당" }).click();
  await expect(page.locator('[data-room="hall"][data-status="ready"]')).toBeVisible({ timeout: 30_000 });
  await page.getByRole("link", { name: "목록", exact: true }).click();
  await expect(page).toHaveURL(/\/hall$/);
});

for (const [title, path] of SECTIONS) {
  test(`${title} 화면이 열리고 가로로 넘치지 않는다`, async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    await expect(page.getByLabel("주 메뉴").locator('[aria-current="page"]')).toHaveAttribute("href", `${path}/inside`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });
}
