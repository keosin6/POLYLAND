import type { Page } from "@playwright/test";
import { grant } from "./support/grant";
import { enterPlaza, expect, test, withoutWebGL } from "./support/login";

test.beforeEach(({ page }) => withoutWebGL(page));
const status = (page: Page) => page.getByRole("status");
const leave = async (page: Page) => { page.once("dialog", (d) => d.accept()); await page.getByRole("button", { name: "기권" }).click(); };

test("AI와 다섯 놀이를 한 수씩 둔다", async ({ page }, info) => {
  test.setTimeout(100_000);
  await enterPlaza(page);
  await page.goto("/arcade");
  await page.getByLabel("주 메뉴").getByRole("link", { name: "대결장" }).click();
  await page.getByRole("link", { name: "대결 목록으로 보기" }).click();
  await expect(page).toHaveURL(/\/duel$/);
  // 광장과 대결장 안은 3D를 끄고 열어서 오류를 남긴다. 그 뒤부터 센다.
  const problems: string[] = [];
  page.on("console", (m) => { if (m.type() === "error") problems.push(m.text()); });
  page.on("pageerror", (e) => problems.push(e.message));
  await expect(page.getByRole("listitem", { name: "장기" })).toBeVisible();
  await page.screenshot({ path: info.outputPath("lobby.png"), fullPage: true });
  for (const [game, first, second, label] of [["chess", /^e2 백 폰/, /^e4 빈칸/, "e4 백 폰"], ["janggi", /^5줄 7행 초의 졸/, /^5줄 6행/, "5줄 6행 초의 졸"], ["omok", /^8행 8열/, null, "8행 8열 흑돌"], ["othello", /둘 수 있음$/, null, "흑돌"]] as const) {
    await page.goto(`/duel/ai/${game}`);
    await page.getByRole("button", { name: "쉬움" }).click();
    await page.getByRole("button", { name: "내가 먼저" }).click();
    await page.getByRole("button", { name: "시작" }).click();
    await expect(status(page)).toHaveText("내 차례예요");
    await page.getByRole("button", { name: first }).first().click();
    if (second) await page.getByRole("button", { name: second }).click();
    await expect(page.getByRole("button", { name: label }).first()).toBeVisible();
    // 말이 있든 없든 모든 칸의 크기가 같아야 한다.
    const sizes = await page.getByRole("group", { name: /판$/ }).getByRole("button").evaluateAll((all) => all.map((b) => b.getBoundingClientRect().height));
    expect(Math.max(...sizes) - Math.min(...sizes)).toBeLessThan(1);
    await expect(status(page)).toHaveText("AI가 생각하고 있어요");
    await expect(status(page)).toHaveText("내 차례예요", { timeout: 15_000 });
    await page.screenshot({ path: info.outputPath(`${game}.png`), fullPage: true });
    await page.getByRole("button", { name: "한 수 무르기" }).click();
    if (game === "chess") await expect(page.getByRole("button", { name: "e2 백 폰" })).toBeVisible();
    await page.getByRole("button", { name: "기권" }).click();
    await expect(status(page)).toContainText("졌어요. 기권");
  }
  await page.goto("/duel/ai/alkkagi");
  await page.getByRole("button", { name: "내가 먼저" }).click();
  await page.getByRole("button", { name: "시작" }).click();
  await flickStone(page);
  await expect(status(page)).toHaveText("AI가 생각하고 있어요");
  await expect(status(page)).toHaveText("내 차례예요", { timeout: 15_000 });
  await page.screenshot({ path: info.outputPath("alkkagi.png"), fullPage: true });
  expect(problems).toEqual([]);
});

test("알까기판이 뜰 때 화면 갱신 시각이 시작보다 앞서도 돌이 놓인다", async ({ page }) => {
  await enterPlaza(page);
  await page.goto("/duel/ai/alkkagi");
  await page.getByRole("button", { name: "내가 먼저" }).click();
  // 드물게 생기는 순서를 늘 일어나게 만든다.
  await page.evaluate(() => { const raf = window.requestAnimationFrame.bind(window); let first = true; window.requestAnimationFrame = (f) => raf((t) => { f(first ? t - 200 : t); first = false; }); });
  await page.getByRole("button", { name: "시작" }).click();
  await expect(page.getByRole("button", { name: "흑 3번 돌" })).toBeVisible();
});

async function flickStone(page: Page) {
  const box = (await page.getByRole("button", { name: "흑 3번 돌" }).boundingBox())!, x = box.x + box.width / 2, y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 40, { steps: 4 });
  await page.mouse.up();
}

test("두 사람이 짝지어 체스를 두고 한 판 더 하며, 다른 사람은 구경한다", async ({ page: mine, browser }, info) => {
  test.skip(info.project.name !== "desktop", "세 화면을 띄우므로 데스크톱에서만 한다");
  test.setTimeout(100_000);
  await enterPlaza(mine);
  const contexts = [await browser.newContext(), await browser.newContext()], [yours, guest] = await Promise.all(contexts.map((c) => c.newPage())) as [Page, Page];
  for (const page of [yours, guest]) { await withoutWebGL(page); await enterPlaza(page); }
  await mine.goto("/duel");
  await mine.getByRole("button", { name: "체스 상대 찾기" }).click();
  await expect(status(mine)).toHaveText("상대가 오면 바로 시작해요");
  // 광장은 기다리는 사람을 한 명만 알린다. 함께 도는 다른 시험의 사람이 먼저일 수 있다.
  const call = guest.getByRole("link", { name: /체스 상대를 기다려요/ });
  await expect(async () => { await guest.goto("/"); await expect(call).toBeVisible({ timeout: 1500 }); }).toPass({ timeout: 40_000 });
  await call.click();
  await expect(guest.getByRole("button", { name: "상대하기" })).toBeVisible();
  await yours.goto("/duel");
  await yours.getByRole("button", { name: "체스 바로 두기" }).click();
  await expect(yours).toHaveURL(mine.url());
  await expect(status(mine)).toContainText("차례예요", { timeout: 10_000 });
  await expect(status(mine)).not.toContainText("상대가 오면");
  // 새로 고쳐도 판의 칸이 여덟 줄로 놓인다. 서버가 그린 style 속성은 CSP가 막기 때문에 따로 살린다.
  await yours.reload();
  const top = (cell: number) => yours.locator(`[data-cell="${cell}"]`).evaluate((el) => Math.round(el.getBoundingClientRect().top));
  await expect.poll(async () => (await top(0)) === (await top(7)) && (await top(0)) !== (await top(8))).toBe(true);
  // 바보 메이트로 끝낸다.
  const white = (await status(mine).textContent()) === "내 차례예요" ? mine : yours, black = white === mine ? yours : mine;
  for (const [page, from, to] of [[white, "f2", "f3"], [black, "e7", "e5"], [white, "g2", "g4"], [black, "d8", "h4"]] as const) {
    await expect(status(page)).toHaveText("내 차례예요", { timeout: 10_000 });
    await page.getByRole("button", { name: new RegExp(`^${from} `) }).click();
    await page.getByRole("button", { name: new RegExp(`^${to} `) }).click();
  }
  await expect(status(black)).toHaveText("이겼어요! 체크메이트");
  await expect(status(white)).toHaveText("졌어요. 체크메이트", { timeout: 10_000 });
  await expect(status(guest)).toContainText("님이 이겼어요. 체크메이트", { timeout: 10_000 });
  await expect(guest.getByRole("button", { name: "한 판 더" })).toHaveCount(0);
  await black.screenshot({ path: info.outputPath("mate.png"), fullPage: true });
  await black.getByRole("button", { name: "한 판 더" }).click();
  await expect(white.getByText("상대가 한 판 더 하자고 해요.")).toBeVisible({ timeout: 10_000 });
  await white.getByRole("button", { name: "한 판 더" }).click();
  // 순서가 바뀌어 이번에는 흑이던 사람이 먼저 둔다.
  await expect(status(black)).toHaveText("내 차례예요", { timeout: 10_000 });
  await leave(black);
  await expect(status(white)).toHaveText("이겼어요! 기권", { timeout: 10_000 });
  await white.getByRole("button", { name: "나가기" }).click();
  await black.getByRole("button", { name: "나가기" }).click();
  await expect(black.getByText("내 전적 1승 0무 1패")).toBeVisible();
  for (const c of contexts) await c.close();
});

test("포인트를 걸고 오목을 두고, 이긴 사람이 모두 받는다", async ({ page: mine, browser }, info) => {
  test.setTimeout(90_000);
  // 데스크톱과 모바일이 같은 DB를 함께 써서, 서로 짝이 되지 않게 다른 포인트를 건다.
  const stake = info.project.name === "desktop" ? 30 : 50;
  const context = await browser.newContext(), yours = await context.newPage();
  await withoutWebGL(yours);
  await grant(await enterPlaza(mine), 100);
  await grant(await enterPlaza(yours), 100);
  await mine.goto("/duel");
  await expect(mine.getByText("보유 100포인트")).toBeVisible();
  await mine.getByRole("button", { name: String(stake), exact: true }).click();
  await expect(mine.getByText(`이긴 사람이 ${stake * 2}포인트를 받아요`, { exact: false })).toBeVisible();
  await mine.screenshot({ path: info.outputPath("stakes.png"), fullPage: true });
  await mine.getByRole("button", { name: "오목 상대 찾기" }).click();
  await expect(status(mine)).toHaveText("상대가 오면 바로 시작해요");
  await yours.goto("/duel");
  await yours.getByRole("link", { name: new RegExp(`오목, ${stake}포인트`) }).click();
  await yours.getByRole("button", { name: `${stake}포인트 걸고 상대하기` }).click();
  await expect(status(yours)).toContainText("차례예요");
  await expect(status(mine)).toContainText("차례예요", { timeout: 10_000 });
  await mine.screenshot({ path: info.outputPath("staked.png"), fullPage: true });
  mine.once("dialog", (d) => { expect(d.message()).toContain(`건 ${stake}포인트도 잃어요`); void d.accept(); });
  await mine.getByRole("button", { name: "기권" }).click();
  await expect(status(mine)).toHaveText(`졌어요. 기권, -${stake}포인트`);
  await expect(status(yours)).toHaveText(`이겼어요! 기권, +${stake}포인트`, { timeout: 10_000 });
  for (const [page, balance] of [[mine, 100 - stake], [yours, 100 + stake]] as const) {
    await page.getByRole("button", { name: "나가기" }).click();
    await expect(page.getByText(`보유 ${balance}포인트`)).toBeVisible();
  }
  await context.close();
});
