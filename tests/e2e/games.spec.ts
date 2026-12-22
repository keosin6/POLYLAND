import postgres from "postgres";
import type { MineState } from "../../src/games/minesweeper/core";
import { DATABASE_URL, serverEnv } from "./support/env";
import { enterPlaza, expect, test, withoutWebGL } from "./support/login";

test.beforeEach(({ page }) => withoutWebGL(page));

test("2048: 두고 끝내면 화면에 보이던 점수가 기록되고 광장에도 나온다", async ({ page }) => {
  await enterPlaza(page);
  await page.goto("/arcade/2048");
  await page.getByRole("button", { name: "시작하기" }).click();
  const giveUp = page.getByRole("button", { name: "여기서 끝내기" });
  await expect(giveUp).toBeDisabled();
  for (let i = 0; i < 40; i++) await page.keyboard.press(["ArrowLeft", "ArrowDown", "ArrowRight", "ArrowDown"][i % 4]!, { delay: 25 });
  const score = await page.getByTestId("score").innerText();
  expect(Number(score.replace(",", ""))).toBeGreaterThan(0);
  await giveUp.click();
  await expect(page.getByText("첫 기록을 남겼어요")).toBeVisible();
  await expect(page.getByLabel("내 기록").getByText(`${score}점`).first()).toBeVisible();

  await page.getByRole("button", { name: "한 판 더" }).click();
  await expect(page.getByTestId("score")).toHaveText("0");
  await page.goto("/");
  await expect(page.getByRole("link", { name: `2048 ${score}점` })).toBeVisible();
});

test("지뢰찾기: 안전한 칸을 모두 열면 시간이 기록되고, 지뢰를 밟으면 남지 않는다", async ({ page }) => {
  const id = await enterPlaza(page);
  const sql = postgres(DATABASE_URL, { max: 1 });
  const minesNow = async () => {
    const [run] = await sql`select evidence from game_runs where status = 'active' and user_id = (select user_id from accounts where account_id = ${id})`;
    return (run!.evidence as { state: MineState }).state.mines!;
  };
  const cell = (i: number) => page.locator(`[data-cell="${i}"]`);
  try {
    await page.goto("/arcade/minesweeper");
    await page.getByRole("button", { name: "시작하기" }).click();
    await cell(0).click({ button: "right" });
    await expect(page.getByTestId("left")).toHaveText("9");
    await cell(0).click();
    await expect(cell(0)).toHaveAttribute("data-c", "#");
    await cell(0).click({ button: "right" });
    await cell(40).click();
    await expect(cell(40)).toHaveAttribute("data-c", "0");
    let mines = await minesNow();
    for (let i = 0; i < 81; i++) {
      if (mines.includes(i) || (await cell(i).getAttribute("data-c")) !== "#") continue;
      await cell(i).click();
      await expect(cell(i)).not.toHaveAttribute("data-c", "#");
    }
    await expect(page.getByText("첫 기록을 남겼어요")).toBeVisible();
    await expect(page.getByLabel("내 기록").getByText(/^\d+\.\d\d초$/).first()).toBeVisible();

    await page.getByRole("button", { name: "한 판 더" }).click();
    await cell(40).click();
    await expect(cell(40)).toHaveAttribute("data-c", "0");
    mines = await minesNow();
    await cell(mines[0]!).click();
    await expect(page.getByText("이번에는 끝까지 못 갔어요")).toBeVisible();
    await expect(cell(mines[0]!)).toHaveAttribute("data-c", "!");
    await expect(page.getByLabel("내 기록").getByRole("listitem")).toHaveCount(1);
  } finally {
    await sql.end();
  }
});

test("반응속도: 미리 누르면 다시 하고, 다섯 번의 평균이 기록된다", async ({ page }) => {
  await enterPlaza(page);
  await page.goto("/arcade/reaction");
  await page.getByRole("button", { name: "시작하기" }).click();
  const stage = page.locator("[data-stage]");
  await stage.click();
  await expect(stage).toHaveAttribute("data-stage", "waiting");
  await stage.click();
  await expect(page.getByText("너무 빨랐어요")).toBeVisible();
  // 불이 켜지면 0.2초 뒤에 누르고, 결과가 보이면 다음 차례로 넘기는 사람을 흉내 낸다.
  await stage.evaluate((el) => {
    const press = () => el.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0 }));
    const react = () => {
      if (el.dataset.stage === "lit") setTimeout(press, 200);
      if (el.dataset.stage === "early" || el.dataset.stage === "shown") setTimeout(press, 50);
    };
    new MutationObserver(react).observe(el, { attributes: true, attributeFilter: ["data-stage"] });
    react();
  });
  await expect(page.getByText("첫 기록을 남겼어요")).toBeVisible({ timeout: 40_000 });
  await expect(page.getByText(/[246]포인트를 받았어요/)).toBeVisible();
  await expect(page.getByLabel("내 기록").getByText(/^[246] \/ 30$/)).toBeVisible();
  await expect(page.getByLabel("차례별 기록").locator('[data-done="true"]')).toHaveCount(5);
});

test("연결이 끊겨 저장하지 못한 기록은 다시 저장할 수 있다", async ({ page }) => {
  await enterPlaza(page);
  await page.goto("/arcade/2048");
  await page.getByRole("button", { name: "시작하기" }).click();
  await expect(page.getByTestId("score")).toBeVisible();
  for (const key of ["ArrowLeft", "ArrowDown", "ArrowRight", "ArrowUp"]) await page.keyboard.press(key, { delay: 30 });
  await page.route("**/finish", (route) => route.abort());
  await page.getByRole("button", { name: "여기서 끝내기" }).click();
  await expect(page.getByText("서버에 연결하지 못했어요")).toBeVisible();
  await page.unroute("**/finish");
  await page.getByRole("button", { name: "기록 다시 저장하기" }).click();
  await expect(page.getByText("첫 기록을 남겼어요")).toBeVisible();
});

test("게임 API는 로그인과 출처를 확인하고 조작된 기록을 거부한다", async ({ page, request }) => {
  const body = { gameId: "2048", mode: "default" }, origin = serverEnv.APP_URL;
  expect((await request.post("/api/runs", { data: body, headers: { origin } })).status()).toBe(401);
  await enterPlaza(page);
  const api = page.request;
  expect((await api.post("/api/runs", { data: body, headers: { origin: "https://evil.example" } })).status()).toBe(403);
  expect((await api.post("/api/runs", { data: { gameId: "tetris", mode: "default" }, headers: { origin } })).status()).toBe(404);

  const { runId } = await (await api.post("/api/runs", { data: body, headers: { origin } })).json();
  const forged = await api.post(`/api/runs/${runId}/finish`, { data: { score: 999999, events: [{ tick: 0, input: "win" }], endTick: 0 }, headers: { origin } });
  expect(await forged.json()).toEqual({ status: "rejected" });
  expect((await page.goto("/arcade/tetris"))!.status()).toBe(404);
});

for (const id of ["2048", "minesweeper", "reaction"]) {
  test(`${id} 화면은 가로로 넘치지 않는다`, async ({ page }) => {
    await enterPlaza(page);
    await page.goto(`/arcade/${id}`);
    if (id === "minesweeper") await page.getByText("고급", { exact: true }).first().click();
    await page.getByRole("button", { name: "시작하기" }).click();
    await expect(page.getByRole("button", { name: "시작하기" })).toBeHidden();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
}
