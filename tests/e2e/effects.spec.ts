import { enterPlaza, expect, test, withoutWebGL } from "./support/login";

test.beforeEach(({ page }) => withoutWebGL(page));

const layer = "body > [popover]";
const drawn = () => { const c = document.querySelector<HTMLCanvasElement>("body > [popover] > canvas"); return !!c && c.width > 0 && new Uint32Array(c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data.buffer).some(Boolean); };

test("효과는 조작을 가로막지 않고, 끝나면 사라진다", async ({ page }) => {
  await enterPlaza(page);
  await page.goto("/arcade/tic-tac-toe");
  await page.getByRole("button", { name: "시작하기" }).click();
  const blank = page.getByRole("group").getByRole("button", { name: /빈칸/ });
  await blank.first().click();
  await expect.poll(() => page.evaluate(drawn)).toBe(true);
  // 효과가 화면 맨 위에 떠 있어도 그 아래 칸이 눌린다.
  const left = await blank.count();
  await blank.first().click();
  await expect.poll(() => blank.count()).toBeLessThan(left);
  await expect(page.locator(layer)).toHaveAttribute("aria-hidden", "true");
  await expect(page.locator(layer)).toBeHidden({ timeout: 10_000 });
});

test("동작 줄이기를 켜면 글만 보이고 점은 그리지 않는다", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await enterPlaza(page);
  await page.goto("/arcade/whack-a-mole");
  await page.getByRole("button", { name: "시작하기" }).click();
  await expect(page.locator(`${layer} [data-word="시작!"]`)).toBeVisible();
  expect(await page.evaluate(drawn)).toBe(false);
  await expect(page.locator(layer)).toBeHidden({ timeout: 10_000 });
});
