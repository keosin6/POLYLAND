import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../../src/db/schema";
import { finishRun, startRun } from "../../src/modules/runs/runs";
import { DATABASE_URL } from "./support/env";
import { enterPlaza, expect, test, withoutWebGL } from "./support/login";

test.beforeEach(({ page }) => withoutWebGL(page));

/** 화면 밖에서 반응속도 한 판을 끝낸다. 화면에서 하는 길은 compete.spec.ts에서 확인한다. */
async function recordRun(discordId: string) {
  const sql = postgres(DATABASE_URL, { max: 1 });
  try {
    const db = drizzle(sql, { schema });
    const [account] = await sql`select user_id from accounts where account_id = ${discordId}`;
    const { runId } = await startRun(db, account!.user_id, "reaction", "default", new Date(Date.now() - 60_000));
    await finishRun(db, account!.user_id, runId, { events: Array.from({ length: 5 }, () => ({ tick: 0, input: 290 })), endTick: 0 });
  } finally {
    await sql.end();
  }
}

test("업적으로 받은 칭호를 달면 프로필과 전당에 보인다", async ({ page }) => {
  const id = await enterPlaza(page);
  const nickname = `순찰${id.slice(-8)}`;
  await page.goto("/collection?tab=achievements");
  const first = page.getByRole("listitem").filter({ hasText: "첫 발자국" });
  await expect(first).toContainText("10포인트");
  // 숨은 업적은 이름도 조건도 문서에 담지 않는다.
  await expect(page.getByText("숨은 업적", { exact: true })).toBeVisible();
  expect(await page.content()).not.toContain("바람처럼");
  await recordRun(id);
  await page.reload();
  await expect(first).toContainText("에 달성");

  await page.goto("/avatar");
  await page.getByRole("button", { name: "칭호", exact: true }).click();
  await page.getByRole("button", { name: "새내기 순찰대원" }).click();
  await page.getByRole("button", { name: "저장하기" }).click();
  await expect(page.getByText("저장했어요")).toBeVisible();

  await page.goto(`/u/${encodeURIComponent(nickname)}`);
  await expect(page.getByText("새내기 순찰대원")).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: "잠이 깼다" })).toBeVisible();
  await page.goto("/hall?game=achievements");
  await expect(page.getByRole("listitem").filter({ hasText: nickname })).toContainText(/새내기 순찰대원.*2개/);
});

test("도감은 가진 아이템과 얻는 방법을 구분해 보여 준다", async ({ page }) => {
  await enterPlaza(page);
  await page.goto("/collection");
  await expect(page.getByText(/^\d+개 가운데 \d+개를 모았어요$/)).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: "밀짚모자" })).toContainText("상점에서 280포인트");
  await expect(page.getByRole("listitem").filter({ hasText: "시계탑 꼭대기" })).toContainText("업적 '시계탑지기' 보상");
  await expect(page.locator('[data-owned="true"]').first()).toContainText("에 얻음");
});

for (const path of ["/collection?tab=achievements", "/hall?game=achievements"]) {
  test(`${path} 화면은 가로로 넘치지 않는다`, async ({ page }) => {
    await enterPlaza(page);
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
}
