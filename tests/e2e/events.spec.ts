import postgres from "postgres";
import { DATABASE_URL } from "./support/env";
import { enterPlaza, expect, test, withoutWebGL } from "./support/login";

test("이벤트: 출석해 채운 미션의 선물을 받고, 관리자는 이벤트를 멈췄다가 연다", async ({ page }) => {
  await withoutWebGL(page);
  const sql = postgres(DATABASE_URL, { max: 1 });
  try {
    // 개장일을 오늘로 옮긴다. 이벤트를 켜는 일은 따로 없다.
    const today = new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10);
    await sql`insert into settings (key, value) values ('events', ${sql.json({ opening: today, paused: [] })}) on conflict (key) do update set value = excluded.value`;
    const id = await enterPlaza(page);
    await page.goto("/attendance");
    await page.getByRole("button", { name: /출석하고/ }).click();
    await expect(page.getByText("출석했어요.", { exact: false })).toBeVisible();
    await page.goto("/");
    await page.getByRole("link", { name: /보상 1개 받기/ }).click();
    const opening = page.getByRole("region", { name: "개장 축제" });
    await expect(opening.getByRole("listitem")).toHaveCount(10);
    await opening.getByRole("button", { name: "개장 축제 보상 1개 받기" }).click();
    await expect(opening.getByRole("status")).toHaveText("200포인트를 받았어요. 함께 온 선물: 개장 공신. 의상실에서 바로 쓸 수 있어요.");
    await expect(opening.getByRole("button")).toHaveCount(0);
    await expect(opening.getByRole("listitem").filter({ hasText: "개장 축하 출석하기" })).toContainText("받았어요");
    await expect(page.getByRole("region", { name: "다가오는 이벤트" }).getByText("이웃 사귀기 주간")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    await page.goto("/shop/history");
    await expect(page.getByRole("listitem").filter({ hasText: "이벤트: 개장 축제" })).toContainText("+200");

    await sql`update users set role = 'admin' where id = (select user_id from accounts where account_id = ${id})`;
    await page.goto("/admin?tab=events");
    await page.getByRole("button", { name: "개장 50일 잔치 멈추기" }).click();
    await page.getByLabel("개장 50일 잔치 멈추기 사유").fill("시험 멈춤");
    await page.getByRole("button", { name: "멈추기", exact: true }).click();
    await page.getByRole("button", { name: "개장 50일 잔치 다시 열기" }).click();
    await page.getByLabel("개장 50일 잔치 다시 열기 사유").fill("시험 끝");
    await page.getByRole("button", { name: "다시 열기", exact: true }).click();
    await expect(page.getByRole("button", { name: "개장 50일 잔치 멈추기" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    await page.goto("/admin?tab=log");
    await expect(page.getByRole("listitem").filter({ hasText: "이벤트 멈추기 개장 50일 잔치" }).first()).toContainText("시험 멈춤");
  } finally {
    await sql.end();
  }
});

test("첫 접속 선물: 광장에서 한 번 받고 바로 상자를 열러 간다", async ({ page }) => {
  await withoutWebGL(page);
  await enterPlaza(page);
  await page.getByRole("button", { name: "2,000포인트 받기" }).click();
  await expect(page.getByText("2,000포인트를 받았어요")).toBeVisible();
  await expect(page.getByRole("link", { name: "2,000 포인트" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await page.getByRole("link", { name: "상자 열러 가기" }).click();
  await expect(page.getByRole("region", { name: "머리 상자" }).getByRole("button", { name: "300포인트로 뽑기" })).toBeEnabled();
  await page.goto("/shop/history");
  await expect(page.getByRole("listitem").filter({ hasText: "첫 접속 선물" })).toContainText("+2,000");
  await page.goto("/");
  await expect(page.getByRole("link", { name: "2,000 포인트" })).toBeVisible();
  await expect(page.getByText("첫 접속 선물")).toHaveCount(0);
});
