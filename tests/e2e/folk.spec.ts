import type { Page } from "@playwright/test";
import { RESIDENTS } from "../../src/modules/folk/catalog";
import { ZONES } from "../../src/world/map";
import { enterPlaza, expect, test, withoutWebGL } from "./support/login";

/** 지도로 지역에 가서 주민에게 말을 건다. 도착한 자리에서 보이지 않는 주민은 그쪽으로 걸어가서 만난다. */
async function meet(page: Page, zone: string, name: string) {
  await page.getByRole("button", { name: "지도", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: new RegExp(`^${zone}`) }).click();
  const tag = page.getByLabel("주민", { exact: true }).getByRole("button", { name: new RegExp(name) });
  const away = RESIDENTS.find((r) => r.name === name)!.path[0]![0] - ZONES.find((z) => z.title === zone)!.arrive[0];
  const key = Math.abs(away) > 8 ? (away > 0 ? "ArrowRight" : "ArrowLeft") : null;
  if (key) await page.keyboard.down(key);
  await expect(tag).toBeVisible({ timeout: 15_000 });
  if (key) await page.keyboard.up(key);
  // 거니는 주민은 이름표가 움직이므로 멈추기를 기다리지 않고 누른다.
  await tag.dispatchEvent("click");
}

test.beforeEach(async ({ context }) => {
  const entry = await context.newPage();
  await withoutWebGL(entry);
  await enterPlaza(entry);
  await entry.close();
});

test("주민과 이야기하고 친해지며, 걸어가면 대화가 끝난다", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('[data-status="ready"]')).toBeVisible({ timeout: 30_000 });
  await page.getByLabel("주민", { exact: true }).getByRole("button", { name: /가람/ }).click();
  const talk = page.getByRole("dialog", { name: "가람과 나누는 대화" });
  await expect(talk.getByText("친밀도 +1")).toBeVisible();
  await expect(talk.getByText("1 / 4")).toBeVisible();
  await talk.getByRole("button", { name: "이야기하기" }).click();
  await expect(talk.getByText(/지도를 누르면/)).toBeVisible({ timeout: 10_000 });
  // 가진 포인트가 없으면 선물할 수 없다.
  await talk.getByRole("button", { name: "선물하기" }).click();
  await talk.getByRole("button", { name: /들꽃/ }).click();
  await expect(talk.getByText("포인트가 모자라요.")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(talk).toBeHidden();

  await page.getByLabel("주민", { exact: true }).getByRole("button", { name: /가람/ }).click();
  await expect(talk.getByText("1 / 4")).toBeVisible();
  await page.keyboard.down("ArrowDown");
  await expect(talk).toBeHidden({ timeout: 20_000 });
  await page.keyboard.up("ArrowDown");
});

test("주민의 부탁을 들어 물건을 전하면 포인트를 받는다", async ({ page, isMobile }) => {
  test.skip(isMobile, "좁은 화면에서는 주민이 화면 밖에 있을 수 있다");
  await page.goto("/");
  await expect(page.locator('[data-status="ready"]')).toBeVisible({ timeout: 30_000 });
  const errand = page.getByText(/^심부름 \d/);
  const visit = async (pattern: RegExp) => {
    await expect(errand).toHaveText(pattern);
    const [, zone, name] = (await errand.textContent())!.match(pattern)!;
    await meet(page, zone!, name!);
  };
  await visit(/^심부름 0 \/ 3, (.+)의 (.+?)[이가] 찾아요$/);
  await page.getByRole("button", { name: "부탁 들어주기" }).click();
  await expect(page.getByRole("button", { name: "부탁 들어주기" })).toBeHidden();
  await page.keyboard.press("Escape");
  await visit(/^심부름 0 \/ 3, (.+?)의 (.+?)에게 .+ 전하기$/);
  await page.getByRole("button", { name: "물건 전하기" }).click();
  await expect(page.getByText(/20포인트를 받았어요/)).toBeVisible();
  await expect(page.getByRole("link", { name: "20 포인트" })).toBeVisible({ timeout: 15_000 });
  await expect(errand).toHaveText(/^심부름 1 \/ 3/);
});

test("도착한 자리에서 보이지 않는 주민도 걸어가면 만난다", async ({ page, isMobile }) => {
  test.skip(isMobile, "좁은 화면에서는 주민이 화면 밖에 있을 수 있다");
  await page.goto("/");
  await expect(page.locator('[data-status="ready"]')).toBeVisible({ timeout: 30_000 });
  for (const [zone, name] of [["놀이마당", "순덕"], ["광장", "소리"]] as const) {
    await meet(page, zone, name);
    await expect(page.getByRole("dialog", { name: new RegExp(`^${name}`) })).toBeVisible({ timeout: 15_000 });
    await page.keyboard.press("Escape");
  }
});
