import type { Page } from "@playwright/test";
import { enterPlaza, expect, test } from "./support/login";

declare global { interface Window { notes: number } }
/** 진짜 소리 대신 낸 음의 수를 센다. */
const countNotes = (page: Page) => page.addInitScript(() => {
  window.notes = 0;
  const make = AudioContext.prototype.createGain;
  AudioContext.prototype.createGain = function () { window.notes++; return make.call(this); };
});
const notes = (page: Page) => page.evaluate(() => window.notes);

test("단추를 누르면 소리가 나고, 끄면 다른 화면에서도 조용하다", async ({ page }) => {
  await countNotes(page);
  await enterPlaza(page);
  await page.goto("/arcade");
  expect(await notes(page)).toBe(0);
  await page.getByRole("button", { name: "소리", exact: true }).click();
  const panel = page.getByRole("dialog", { name: "효과음" });
  await expect.poll(() => notes(page)).toBeGreaterThan(0);
  const slider = panel.getByRole("slider");
  await slider.fill("30");
  await expect(panel.locator("output")).toHaveText("30");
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
