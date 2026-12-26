import type { Page } from "@playwright/test";
import { enterPlaza, expect, test, withoutWebGL } from "./support/login";

const throwIt = (page: Page) => page.getByRole("button", { name: "윷 던지기" });
const moves = (page: Page) => page.getByRole("button", { name: /^(새 말 내기|업은 말|말 옮기기)/ });
/** 내 차례면 던지거나 옮긴다. */
async function act(page: Page) {
  for (const button of [throwIt(page), moves(page).first()]) if (await button.isVisible() && await button.isEnabled()) { await button.click({ timeout: 1500 }).catch(() => {}); return true; }
  return false;
}

test.beforeEach(({ page }) => withoutWebGL(page));

test("혼자 들어가 컴퓨터와 윷놀이를 한다", async ({ page }, info) => {
  test.setTimeout(110_000);
  await enterPlaza(page);
  await page.goto("/arcade");
  await page.getByRole("link", { name: /^윷놀이/ }).click();
  await page.getByRole("link", { name: info.project.name === "mobile" ? /국화마당/ : /매화마당/ }).click();
  await page.getByRole("button", { name: "사람이 적은 편에 들어가기" }).click();
  await page.getByRole("button", { name: "3편" }).click();
  await expect(page.getByRole("listitem", { name: "황팀" })).toBeVisible();
  await page.getByRole("button", { name: "2편" }).click();
  await expect(page.getByRole("listitem", { name: "황팀" })).toHaveCount(0);
  await page.getByRole("button", { name: "윷놀이 시작" }).click();
  // 두 편 모두 말을 하나씩 내거나, 넉넉히 둘 때까지 이어 간다.
  let mine = 0;
  await expect(async () => {
    if (await act(page)) mine++;
    if (mine === 1) await page.screenshot({ path: info.outputPath("throw.png"), fullPage: true });
    if (await moves(page).first().isVisible()) await page.screenshot({ path: info.outputPath("move.png"), fullPage: true });
    expect(mine).toBeGreaterThanOrEqual(6);
  }).toPass({ timeout: 90_000, intervals: [400] });
  await expect(page.getByRole("group", { name: "말판" })).toBeVisible();
  await page.screenshot({ path: info.outputPath("later.png"), fullPage: true });
  // 새로 고쳐도 내 자리와 판이 그대로다.
  await page.reload();
  await expect(page.getByRole("button", { name: "편에서 나가기" })).toBeVisible();
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "판 그만두기" }).click();
  await expect(page.getByRole("button", { name: "윷놀이 시작" })).toBeVisible();
  await page.getByRole("button", { name: "편에서 나가기" }).click();
  await expect(page.getByRole("button", { name: "사람이 적은 편에 들어가기" })).toBeVisible();
});

test("두 사람이 다른 편에서 번갈아 던지고, 구경하는 사람에게도 보인다", async ({ page: mine, browser }, info) => {
  test.skip(info.project.name !== "desktop", "세 화면을 띄우므로 데스크톱에서만 한다");
  test.setTimeout(110_000);
  await enterPlaza(mine);
  const contexts = [await browser.newContext(), await browser.newContext()], [yours, guest] = await Promise.all(contexts.map((c) => c.newPage())) as [Page, Page];
  for (const page of [yours, guest]) { await withoutWebGL(page); await enterPlaza(page); }
  await mine.goto("/yut/big");
  await mine.getByRole("listitem", { name: "홍팀" }).getByRole("button", { name: "들어가기" }).click();
  await expect(mine.getByRole("button", { name: "윷놀이 시작" })).toBeVisible();
  await yours.goto("/yut/big");
  await yours.getByRole("listitem", { name: "청팀" }).getByRole("button", { name: "들어가기" }).click();
  await expect(yours.getByText(/님이 시작하면 함께 해요/)).toBeVisible();
  await guest.goto("/");
  await guest.getByRole("link", { name: "2명이 모였어요" }).click();
  await expect(mine.getByText("사람이 없으면 컴퓨터가 해요")).toHaveCount(0);
  await mine.getByRole("button", { name: "윷놀이 시작" }).click();
  let a = 0, b = 0;
  await expect(async () => {
    if (await act(mine)) a++;
    if (await act(yours)) b++;
    expect(Math.min(a, b)).toBeGreaterThanOrEqual(3);
  }).toPass({ timeout: 80_000, intervals: [300] });
  await expect(guest.getByRole("status")).toContainText(/차례예요|도|개|걸|윷|모/);
  await expect(throwIt(guest)).toHaveCount(0);
  await yours.getByRole("button", { name: "편에서 나가기" }).click();
  await expect(mine.getByText("사람이 없으면 컴퓨터가 해요")).toBeVisible({ timeout: 10_000 });
  mine.once("dialog", (d) => d.accept());
  await mine.getByRole("button", { name: "판 그만두기" }).click();
  await mine.getByRole("button", { name: "편에서 나가기" }).click();
  for (const c of contexts) await c.close();
});
