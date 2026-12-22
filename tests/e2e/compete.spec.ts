import { enterPlaza, expect, test, withoutWebGL } from "./support/login";

test.beforeEach(({ page }) => withoutWebGL(page));

/** 등불이 켜지면 0.2초 뒤에 누르는 사람을 흉내 내 반응속도 한 판을 끝낸다. */
async function playReaction(page: import("@playwright/test").Page) {
  await page.goto("/arcade/reaction");
  await page.getByRole("button", { name: "시작하기" }).click();
  await page.locator("[data-stage]").evaluate((el: HTMLElement) => {
    const press = () => el.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0 }));
    const react = () => {
      if (el.dataset.stage === "lit") setTimeout(press, 200);
      if (["idle", "early", "shown"].includes(el.dataset.stage!)) setTimeout(press, 50);
    };
    new MutationObserver(react).observe(el, { attributes: true, attributeFilter: ["data-stage"] });
    react();
  });
  await expect(page.getByText("첫 기록을 남겼어요")).toBeVisible({ timeout: 40_000 });
}

test("기록을 남기면 미션, 랭킹, 프로필에 나타나고 다른 조직원도 볼 수 있다", async ({ page, browser }) => {
  const nickname = `순찰${(await enterPlaza(page)).slice(-8)}`;
  await page.goto("/hall?game=reaction");
  await expect(page.getByText("내 기록이 없어요").or(page.getByText("아직 기록이 없어요"))).toBeVisible();
  await playReaction(page);

  await page.goto("/missions");
  await expect(page.getByRole("listitem").filter({ hasText: "기록 세 번 남기기" })).toContainText("1 / 3");
  await expect(page.getByRole("listitem").filter({ hasText: "나흘 동안 기록 남기기" })).toContainText("1 / 4");

  await page.goto("/hall");
  await page.getByRole("link", { name: "이번 주" }).click();
  await expect(page).toHaveURL(/period=week/);
  await page.getByRole("link", { name: "반응속도 테스트" }).click();
  await expect(page).toHaveURL(/game=reaction&period=week/);
  await expect(page.getByText(/^나는 \d+명 가운데 \d+위예요/)).toBeVisible();
  await page.getByRole("link", { name: nickname }).click();
  await expect(page.getByRole("heading", { level: 1, name: nickname })).toBeVisible();
  await expect(page.getByRole("link", { name: "의상실에서 갈아입기" })).toBeVisible();

  const context = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": "10.9.8.7" } });
  try {
    const other = await context.newPage();
    await withoutWebGL(other);
    const path = new URL(page.url()).pathname;
    await other.goto(path);
    await expect(other).toHaveURL(/\/login$/);
    await enterPlaza(other);
    await other.goto(path);
    await expect(other.getByRole("listitem").filter({ hasText: "반응속도 테스트" })).toContainText(/\d+ms\d+위/);
    await expect(other.getByRole("link", { name: "의상실에서 갈아입기" })).toHaveCount(0);
  } finally {
    await context.close();
  }
});

test("없는 회원의 프로필은 404다", async ({ page }) => {
  await enterPlaza(page);
  expect((await page.goto("/u/없는사람"))!.status()).toBe(404);
});

for (const path of ["/missions", "/hall?game=minesweeper&mode=hard&period=month"]) {
  test(`${path} 화면은 가로로 넘치지 않는다`, async ({ page }) => {
    await enterPlaza(page);
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
}
