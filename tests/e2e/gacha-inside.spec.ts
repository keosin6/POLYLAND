import { enterPlaza, expect, test, withoutWebGL } from "./support/login";
import { grant } from "./support/points";

test("뽑기방의 기계에서 뽑고 바로 입은 뒤, 나가면 광장의 뽑기 앞에 선다", async ({ page, context }) => {
  const entry = await context.newPage();
  await withoutWebGL(entry);
  await grant(await enterPlaza(entry), 400);
  await entry.close();
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.goto("/gacha");
  await page.getByRole("link", { name: "뽑기방 안으로 들어가기" }).click();
  const room = page.locator('[data-room="gacha"][data-status="ready"]');
  await expect(room).toBeVisible({ timeout: 30_000 });
  // 이름표는 화면에 들어온 기계에만 보인다. 가운데 기계는 들어서면 바로 보인다.
  await page.getByLabel("전시").getByRole("button", { name: "의상 상자" }).click();
  const card = page.getByRole("dialog", { name: "의상 상자" });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await card.getByRole("button", { name: "300포인트로 뽑기" }).click();
  const opening = page.getByRole("dialog", { name: "뽑기", exact: true });
  await expect(opening.getByText("나왔어요!")).toBeVisible();
  await opening.getByRole("button", { name: "지금 입기" }).click();
  await expect(opening.getByText("입었어요")).toBeVisible();
  await opening.getByRole("button", { name: "닫기" }).click();
  // 갈아입어도 방에 그대로 있고, 센 것과 남은 포인트가 바로 바뀐다.
  await expect(room).toBeVisible();
  await expect(card.getByText("125개 가운데 1개를 모았어요")).toBeVisible();
  await expect(card.getByTestId("balance")).toHaveText("100포인트");
  await page.getByRole("link", { name: "나가기", exact: true }).click();
  await expect(page.locator('[data-status="ready"]:not([data-room])')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByLabel("둘러볼 곳").getByRole("link", { name: "뽑기" })).toHaveAttribute("data-near", "true");
  expect(errors).toEqual([]);
});
