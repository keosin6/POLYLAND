import { enterPlaza, expect, test, withoutWebGL } from "./support/login";

test("광장 화질을 고르면 바로 바뀌고, 다시 들어와도 그대로다", async ({ page, context }, info) => {
  // 그래픽 카드 없이 "높음"까지 그리므로 다른 테스트보다 오래 걸린다.
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  const entry = await context.newPage();
  await withoutWebGL(entry);
  await enterPlaza(entry);
  await entry.close();

  const ready = page.locator('[data-status="ready"]'), panel = page.getByRole("dialog", { name: "광장 화질" });
  await page.goto("/");
  await expect(ready).toBeVisible({ timeout: 30_000 });
  // 시험용 브라우저는 그래픽 카드가 없어 안내가 나오고, 가장 가벼운 화질로 시작한다.
  const notice = page.getByRole("status").filter({ hasText: "그래픽 카드를 쓰지 않고" });
  // 처음 온 사람에게는 처음 안내부터 보이고, 닫으면 나온다.
  await expect(notice).toBeHidden();
  await page.getByRole("region", { name: "처음 안내" }).getByRole("button", { name: "그만 보기" }).click();
  await expect(notice).toBeVisible();
  await page.screenshot({ path: info.outputPath("notice.png") });
  await notice.getByRole("button", { name: "닫기" }).click();
  await page.getByRole("button", { name: "화질" }).click();
  await expect(panel.getByRole("radio", { name: /자동 \(지금은 낮음\)/ })).toBeChecked();
  await page.screenshot({ path: info.outputPath("panel.png") });
  await panel.getByRole("radio", { name: /높음/ }).check({ force: true });
  await panel.getByRole("radio", { name: /보통/ }).check({ force: true });
  await panel.getByRole("button", { name: "닫기" }).click();
  await page.reload();
  await expect(ready).toBeVisible({ timeout: 30_000 });
  await page.getByRole("button", { name: "화질" }).click();
  await expect(panel.getByRole("radio", { name: /보통/ })).toBeChecked();
  expect(errors).toEqual([]);
});
