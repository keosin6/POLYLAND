import type { Page } from "@playwright/test";
import { enterPlaza, expect, test } from "./support/login";

declare global { interface Window { notes: number } }
/** 진짜 소리 대신 낸 음의 수를 센다. */
const countNotes = (page: Page) => page.addInitScript(() => {
  window.notes = 0;
  const make = AudioContext.prototype.createGain;
  AudioContext.prototype.createGain = function () { window.notes++; return make.call(this); };
});
/** 배경음악을 꺼 두고 효과음만 살핀다. */
const noMusic = (page: Page) => page.addInitScript(() => localStorage.setItem("polyland:music", "off:40"));
const notes = (page: Page) => page.evaluate(() => window.notes);

test("단추를 누르면 소리가 나고, 끄면 다른 화면에서도 조용하다", async ({ page }) => {
  await countNotes(page);
  await noMusic(page);
  await enterPlaza(page);
  await page.goto("/arcade");
  expect(await notes(page)).toBe(0);
  await page.getByRole("button", { name: "소리", exact: true }).click();
  const panel = page.getByRole("dialog", { name: "소리" });
  await expect.poll(() => notes(page)).toBeGreaterThan(0);
  const slider = panel.getByRole("slider", { name: "효과음 크기" });
  await slider.fill("30");
  await expect(panel.locator("output").first()).toHaveText("30");
  await panel.getByLabel("효과음 켜기").uncheck();
  await expect(slider).toBeDisabled();
  await panel.getByRole("button", { name: "닫기" }).click();
  await expect(page.getByRole("button", { name: "소리, 꺼져 있음" })).toBeVisible();
  await page.goto("/guide");
  await page.getByRole("button", { name: "소리, 꺼져 있음" }).click();
  await expect(panel.getByLabel("효과음 켜기")).not.toBeChecked();
  expect(await notes(page)).toBe(0);
  await panel.getByLabel("효과음 켜기").check();
  await expect(slider).toHaveValue("30");
  await expect.poll(() => notes(page)).toBeGreaterThan(0);
});

for (const [where, path] of [["광장", "/"], ["건물 안", "/shop/inside"]] as const) test(`${where}에서도 소리 창의 막대와 단추를 눌러 바꿀 수 있다`, async ({ page }) => {
  await noMusic(page);
  await enterPlaza(page);
  if (path !== "/") await page.goto(path);
  await expect(page.locator('[data-status="ready"]').first()).toBeVisible({ timeout: 30_000 });
  await page.getByRole("button", { name: "소리", exact: true }).click();
  const panel = page.getByRole("dialog", { name: "소리" }), slider = panel.getByRole("slider", { name: "효과음 크기" }), box = (await slider.boundingBox())!;
  await slider.click({ position: { x: box.width * 0.2, y: box.height / 2 } });
  await expect.poll(async () => Number(await slider.inputValue())).toBeLessThan(35);
  await panel.getByLabel("효과음 켜기").click();
  await expect(slider).toBeDisabled();
  await panel.getByRole("button", { name: "닫기" }).click();
  await expect(panel).toHaveCount(0);
  await expect(page.getByRole("button", { name: "소리, 꺼져 있음" })).toBeVisible();
});

test("처음 누르면 음악이 흐르고, 화면을 옮겨도 이어지며, 끄면 멈춘다", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("polyland:sound", "off:50"));
  await countNotes(page);
  await enterPlaza(page);
  await page.goto("/guide");
  await page.waitForTimeout(700);
  expect(await notes(page)).toBe(0);
  await page.getByRole("heading", { level: 1 }).click();
  await expect.poll(() => notes(page)).toBeGreaterThan(10);
  await page.getByRole("button", { name: "소리", exact: true }).click();
  const panel = page.getByRole("dialog", { name: "소리" });
  await panel.getByLabel("배경음악 켜기").uncheck();
  await page.waitForTimeout(600);
  const quiet = await notes(page);
  await page.waitForTimeout(1500);
  expect(await notes(page)).toBe(quiet);
  await panel.getByLabel("배경음악 켜기").check();
  await expect.poll(() => notes(page)).toBeGreaterThan(quiet);
});
