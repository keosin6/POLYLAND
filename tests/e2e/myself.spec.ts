import { GAME_CATALOG } from "@/games/catalog";
import { enterPlaza, expect, test, withoutWebGL } from "./support/login";

test.beforeEach(({ page }) => withoutWebGL(page));

test("오락실의 모든 게임과 대결, 윷놀이에서 배경을 두른 내 캐릭터가 화면에 보인다", async ({ page }) => {
  test.setTimeout(90_000);
  await enterPlaza(page);
  const wide = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  for (const game of GAME_CATALOG.filter((g) => g.status === "live")) {
    await page.goto(`/arcade/${game.id}`);
    const me = page.getByRole("region", { name: "내 캐릭터" }).locator("canvas[data-ready]");
    await expect(me).toBeInViewport({ ratio: 1 });
    // 배경까지 그려 모서리도 비어 있지 않다.
    expect(await me.evaluate((c: HTMLCanvasElement) => c.getContext("2d")!.getImageData(1, 1, 1, 1).data[3])).toBe(255);
    expect(await wide()).toBeLessThanOrEqual(0);
  }
  await page.goto("/duel/ai/chess");
  await page.getByRole("button", { name: "시작" }).click();
  await expect(page.locator("canvas[data-avatar][data-ready]")).toBeInViewport({ ratio: 1 });
  expect(await wide()).toBeLessThanOrEqual(0);
  await page.goto("/yut/plum");
  await expect(page.locator("canvas[data-avatar][data-ready]").first()).toBeVisible();
  expect(await wide()).toBeLessThanOrEqual(0);
});

test("도박장의 모든 놀이와 탁자에서 배경을 두른 내 캐릭터가 보인다", async ({ page }) => {
  test.setTimeout(90_000);
  await enterPlaza(page);
  const wide = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  for (const game of ["crash", "blackjack", "slots", "roulette", "dice", "race", "plinko", "hilo", "chests"]) {
    await page.goto(`/casino/${game}`);
    await expect(page.getByRole("region", { name: "내 캐릭터" }).locator("canvas[data-ready]")).toBeInViewport({ ratio: 1 });
    expect(await wide()).toBeLessThanOrEqual(0);
  }
  for (const table of ["seotda-free", "seotda3-free", "poker-free"]) {
    await page.goto(`/casino/table/${table}`);
    const watching = page.getByRole("region", { name: "내 캐릭터" });
    await expect(watching.locator("canvas[data-ready]")).toBeVisible();
    // 앉으면 탁자의 내 자리에 선다.
    await page.getByRole("button", { name: "연습으로 앉기" }).click();
    await expect(page.locator("[data-mine][data-place] canvas[data-ready]")).toBeVisible();
    await expect(watching).toHaveCount(0);
    expect(await wide()).toBeLessThanOrEqual(0);
    page.once("dialog", (d) => d.accept());
    await page.getByRole("button", { name: /일어나기$/ }).click();
    await expect(page.getByRole("button", { name: "연습으로 앉기" })).toBeVisible();
  }
});
