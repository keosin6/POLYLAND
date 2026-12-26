import type { Page, TestInfo } from "@playwright/test";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../../src/db/schema";
import { applyPoints } from "../../src/modules/points/ledger";
import { DATABASE_URL } from "./support/env";
import { enterPlaza, expect, test, withoutWebGL } from "./support/login";

async function withUser<T>(discordId: string, run: (sql: postgres.Sql, userId: string) => Promise<T>) {
  const sql = postgres(DATABASE_URL, { max: 1 });
  try { return await run(sql, (await sql`select user_id from accounts where account_id = ${discordId}`)[0]!.user_id as string); } finally { await sql.end(); }
}
const grant = (discordId: string, amount: number) => withUser(discordId, (sql, userId) => applyPoints(drizzle(sql, { schema }), { userId, amount, reason: "admin_adjust", idempotencyKey: `admin:e2e-${discordId}` }));
/** 확률을 기다리지 않고 경찰을 부른다. */
const callPolice = (discordId: string) => withUser(discordId, async (sql, userId) => {
  const [round] = await sql`insert into casino_rounds (user_id, game, bet, payout, ended_at) values (${userId}, 'slots', 0, 0, now()) returning id`;
  await sql`insert into casino_raids (user_id, round_id, keys) values (${userId}, ${round!.id}, ${["up", "right", "down", "left", "left", "up", "down", "right"]})`;
});
const shot = (page: Page, info: TestInfo, name: string) => page.screenshot({ path: info.outputPath(`${name}.png`) });

test.beforeEach(({ page }) => withoutWebGL(page));

test("슬롯머신에 포인트를 걸고, 나머지 놀이는 연습으로 해 본다", async ({ page }, info) => {
  await grant(await enterPlaza(page), 200);
  const over = page.getByRole("status").filter({ hasText: /땄어요|본전|돌려받았어요|빗나갔어요/ });
  for (const [id, title, go] of [["roulette", "룰렛", "구슬 굴리기"], ["dice", "홀짝 주사위", "굴리기"], ["race", "동물 경주", "출발"], ["plinko", "구슬 떨구기", "떨구기"]] as const) {
    await page.goto("/casino");
    await page.getByRole("link", { name: new RegExp(title) }).click();
    await page.getByRole("button", { name: `연습으로 ${go}` }).click();
    await expect(page.getByText("두근두근")).toBeVisible();
    if (id === "race" || id === "plinko") { await page.waitForTimeout(1500); await shot(page, info, `${id}-moving`); }
    await expect(over).toContainText("연습 판이에요", { timeout: 10_000 });
    await shot(page, info, id);
  }
  await page.goto("/casino/slots");
  await page.getByText("50", { exact: true }).click();
  await page.getByRole("button", { name: "50포인트 걸고 돌리기" }).click();
  await expect(page.getByTestId("balance")).toHaveText("150포인트");
  await expect(over).toBeVisible({ timeout: 10_000 });
  await shot(page, info, "slots");
  await page.goto("/shop/history");
  await expect(page.getByText("슬롯머신 걸기")).toBeVisible();
});

test("하이로우와 보물 상자를 새로 고쳐도 이어서 한다", async ({ page }, info) => {
  await enterPlaza(page);
  await page.goto("/casino/chests");
  await page.getByText("3개", { exact: true }).click();
  await page.getByRole("button", { name: "연습으로 시작" }).click();
  await expect(page.getByRole("button", { name: "받고 끝내기" })).toBeDisabled();
  await page.getByRole("button", { name: "7번 상자", exact: true }).click();
  await expect(page.getByRole("button", { name: /^7번 상자, / })).toBeVisible();
  const take = page.getByRole("button", { name: "받고 끝내기" });
  if (await take.isVisible()) { await page.reload(); await expect(page.getByRole("button", { name: "7번 상자, 보물" })).toBeVisible(); await take.click(); }
  await expect(page.getByRole("status")).toContainText(/배에 받았어요|함정이에요/);
  await expect(page.getByRole("button", { name: /함정/ })).toHaveCount(3);
  await shot(page, info, "chests");
  await page.goto("/casino/hilo");
  await page.getByRole("button", { name: "연습으로 시작" }).click();
  await page.getByRole("button", { name: /^같거나 (높다|낮다) \(/ }).first().click();
  await expect(page.getByRole("status")).toContainText(/지금|틀렸어요/);
  await shot(page, info, "hilo");
});

test("경찰이 출동하면 화살표를 눌러 도망친다", async ({ page }, info) => {
  const id = await enterPlaza(page);
  await grant(id, 1000);
  await callPolice(id);
  await page.goto("/casino/dice");
  const raid = page.getByRole("dialog", { name: "경찰이 출동했다!" });
  await expect(raid).toContainText("잡히면 벌금 200포인트");
  // 도망치기 전에는 닫을 수 없다.
  await page.keyboard.press("Escape");
  await expect(raid).toBeVisible();
  await page.waitForTimeout(400);
  await shot(page, info, "raid-called");
  await page.getByRole("button", { name: "도망치기!" }).click();
  const keys = page.getByRole("list", { name: "누를 화살표" }).getByRole("listitem"), pad = page.getByRole("group", { name: "화살표" });
  await expect(keys).toHaveCount(8);
  const names = await keys.evaluateAll((all) => all.map((li) => li.getAttribute("data-key")!));
  for (const [i, name] of names.entries()) {
    if (i === 4) await shot(page, info, "raid-running");
    if (i % 2) await page.keyboard.press(`Arrow${name[0]!.toUpperCase()}${name.slice(1)}`);
    else await pad.getByRole("button", { name: { up: "위", down: "아래", left: "왼쪽", right: "오른쪽" }[name]! }).click();
  }
  await expect(page.getByRole("dialog", { name: "무사히 따돌렸어요" })).toBeVisible();
  await page.getByRole("button", { name: "돌아가기" }).click();
  await expect(page.getByTestId("balance")).toHaveText("1,000포인트");
});

test("늦으면 잡혀서 벌금을 내고, 연습으로 다시 도망쳐 볼 수 있다", async ({ page }, info) => {
  const id = await enterPlaza(page);
  await grant(id, 1000);
  await callPolice(id);
  await page.goto("/casino/dice");
  await page.getByRole("button", { name: "도망치기!" }).click();
  await expect(page.getByRole("dialog", { name: "잡혔어요!" })).toContainText("벌금 200포인트", { timeout: 10_000 });
  await page.waitForTimeout(300);
  await shot(page, info, "raid-caught");
  await page.getByRole("button", { name: "풀려나기" }).click();
  await expect(page.getByTestId("balance")).toHaveText("800포인트");
  await page.goto("/shop/history");
  await expect(page.getByText("경찰 출동 벌금")).toBeVisible();
  await page.goto("/casino");
  await page.getByRole("button", { name: "도망치기 연습" }).click();
  await page.getByRole("button", { name: "도망치기!" }).click();
  await expect(page.getByRole("list", { name: "누를 화살표" }).getByRole("listitem")).toHaveCount(8);
  await expect(page.getByRole("dialog", { name: "잡혔어요!" })).toContainText("벌금은 없어요", { timeout: 10_000 });
  await page.getByRole("button", { name: "풀려나기" }).click();
  await page.screenshot({ path: info.outputPath("lobby.png"), fullPage: true });
  await expect(page.getByTestId("balance")).toHaveText("800포인트");
});
