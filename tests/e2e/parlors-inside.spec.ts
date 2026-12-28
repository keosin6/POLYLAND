import type { Page } from "@playwright/test";
import { enterPlaza, expect, test, withoutWebGL } from "./support/login";

test.beforeEach(async ({ context }) => {
  const entry = await context.newPage();
  await withoutWebGL(entry);
  await enterPlaza(entry);
  await entry.close();
});

const watch = (page: Page) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  return errors;
};
const ready = (page: Page, room: string) => expect(page.locator(`[data-room="${room}"][data-status="ready"]`)).toBeVisible({ timeout: 30_000 });
const tag = (page: Page, name: string) => page.getByLabel("전시", { exact: true }).getByRole("button", { name });
const fits = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
async function leave(page: Page, sign: string) {
  await page.getByRole("link", { name: "나가기", exact: true }).click();
  await expect(page.locator('[data-status="ready"]:not([data-room])')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByLabel("둘러볼 곳").getByRole("link", { name: new RegExp(`^${sign}`) })).toHaveAttribute("data-near", "true");
}

test("오락실 안의 기계에서 바로 놀고, 물러나면 그 자리에 그대로 있다", async ({ page }) => {
  const errors = watch(page);
  await page.goto("/arcade");
  await page.getByRole("link", { name: "오락실 안으로 들어가기" }).click();
  await ready(page, "arcade");
  await tag(page, "블록 쌓기").click();
  const card = page.getByRole("dialog", { name: "블록 쌓기", exact: true });
  await expect(card.getByText("내 최고 기록")).toBeVisible();
  await card.getByRole("button", { name: "여기서 하기" }).click();
  const play = page.getByRole("dialog", { name: "블록 쌓기 하기" });
  await expect(play.getByLabel("내 캐릭터")).toBeVisible();
  await play.getByRole("button", { name: "시작하기" }).click();
  await expect(play.getByRole("button", { name: "일시 정지" })).toBeVisible();
  await fits(page);
  await play.getByRole("button", { name: "기계에서 물러나기" }).click();
  await expect(play).toBeHidden();
  await expect(card).toBeVisible();
  await expect(page).toHaveURL(/\/arcade\/inside$/);
  await card.getByRole("button", { name: "닫기" }).click();
  await leave(page, "오락실");
  expect(errors).toEqual([]);
});

test("도박장 안에서 놀이로 갔다가 떠난 자리로 돌아온다", async ({ page }) => {
  const errors = watch(page);
  await page.goto("/casino");
  await page.getByRole("link", { name: "도박장 안으로 들어가기" }).click();
  await ready(page, "casino");
  await tag(page, "룰렛").click();
  const card = page.getByRole("dialog", { name: "룰렛" });
  await expect(card.getByTestId("balance")).toHaveText("0포인트");
  await fits(page);
  await card.getByRole("link", { name: "자리 잡기" }).click();
  await expect(page.getByRole("heading", { name: "룰렛", level: 1 })).toBeVisible();
  await page.getByRole("link", { name: "도박장 안으로 돌아가기" }).click();
  await expect(page).toHaveURL(/\/casino\/inside\?at=roulette$/);
  await ready(page, "casino");
  // 섯다 자리로 돌아오면 세 탁자가 보이고, 탁자에서도 그 자리로 돌아온다.
  await page.goto("/casino/inside?at=seotda");
  await ready(page, "casino");
  await tag(page, "2장 섯다").click();
  const tables = page.getByRole("dialog", { name: "2장 섯다" });
  await expect(tables.getByRole("listitem")).toHaveCount(3);
  await tables.getByRole("link", { name: /연습/ }).click();
  await page.getByRole("link", { name: "도박장 안으로 돌아가기" }).click();
  await expect(page).toHaveURL(/\/casino\/inside\?at=seotda$/);
  await ready(page, "casino");
  await leave(page, "도박장");
  expect(errors).toEqual([]);
});

test("대결장 안에서 AI와 두고 떠난 판 앞으로 돌아온다", async ({ page }) => {
  const errors = watch(page);
  await page.goto("/duel");
  await page.getByRole("link", { name: "대결장 안으로 들어가기" }).click();
  await ready(page, "duel");
  await tag(page, "체스").click();
  const card = page.getByRole("dialog", { name: "체스" });
  await expect(card.getByRole("button", { name: "체스 상대 찾기" })).toBeInViewport({ ratio: 1 });
  await expect(card.getByRole("button", { name: "안 걸기" })).toHaveAttribute("aria-pressed", "true");
  await fits(page);
  await card.getByRole("link", { name: "체스 AI와 하기" }).click();
  await page.getByRole("link", { name: "대결장 안으로 돌아가기" }).click();
  await expect(page).toHaveURL(/\/duel\/inside\?at=chess$/);
  await ready(page, "duel");
  await leave(page, "대결장");
  expect(errors).toEqual([]);
});

test("3D를 그릴 수 없으면 목록을 안내한다", async ({ page }) => {
  await withoutWebGL(page);
  for (const [path, name] of [["arcade", "게임 목록으로 보기"], ["casino", "도박장 목록으로 보기"], ["duel", "대결 목록으로 보기"]] as const) {
    await page.goto(`/${path}/inside`);
    await page.getByRole("link", { name }).click();
    await expect(page).toHaveURL(new RegExp(`/${path}$`));
  }
});
