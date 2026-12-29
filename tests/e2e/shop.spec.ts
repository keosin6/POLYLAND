import type { Locator } from "@playwright/test";
import { enterPlaza, expect, test, withoutWebGL } from "./support/login";
import { grant } from "./support/points";

test.beforeEach(({ page }) => withoutWebGL(page));

test("상점에서 입어 보고 사서 입은 뒤, 의상실에서 벗는다", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await grant(await enterPlaza(page), 400);
  await page.goto("/shop?slot=hat");
  await expect(page.getByTestId("balance")).toHaveText("400포인트");
  const stage = page.getByLabel("내 모습");
  await page.getByRole("button", { name: "밀짚모자" }).click();
  await expect(stage.getByRole("heading")).toHaveText("밀짚모자");
  await stage.getByRole("button", { name: "280포인트로 사기" }).click();
  await expect(stage.getByText("샀어요")).toBeVisible();
  await expect(page.getByTestId("balance")).toHaveText("120포인트");
  await expect(page.getByRole("button", { name: "밀짚모자" })).toContainText("보유 중");
  await stage.getByRole("button", { name: "지금 입기" }).click();
  await expect(stage.getByText("입었어요")).toBeVisible();

  await page.getByRole("link", { name: "포인트 내역" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: "밀짚모자 구매" })).toContainText("−280");

  await page.goto("/avatar");
  await page.getByRole("button", { name: "모자", exact: true }).click();
  await expect(page.getByRole("button", { name: "밀짚모자" })).toHaveAttribute("aria-pressed", "true");
  const save = stage.getByRole("button", { name: "저장하기" });
  await expect(save).toBeDisabled();
  await page.getByRole("button", { name: "벗기" }).click();
  await save.click();
  await expect(stage.getByText("저장했어요")).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "모자", exact: true }).click();
  await expect(page.getByRole("button", { name: "벗기" })).toHaveAttribute("aria-pressed", "true");
  expect(errors).toEqual([]);
});

test("포인트가 모자라면 얼마나 부족한지 알려 주고 사기 단추를 보이지 않는다", async ({ page }) => {
  await enterPlaza(page);
  await page.goto("/shop");
  await page.getByRole("button", { name: "의전 예복" }).click();
  await expect(page.getByText("1,600포인트가 더 필요해요")).toBeVisible();
  await expect(page.getByRole("button", { name: /로 사기/ })).toHaveCount(0);
});

test("오늘의 진열대에서 상자 아이템을 골라 사고, 새로 고쳐도 목록이 그대로다", async ({ page }) => {
  await grant(await enterPlaza(page), 5000);
  await page.goto("/shop");
  const shelf = page.getByRole("region", { name: "오늘의 진열대" }), tiles = shelf.getByRole("button"), names = () => tiles.locator("strong").allTextContents();
  await expect(tiles).toHaveCount(6);
  await expect(shelf.getByText("뒤에 바뀌어요")).toBeVisible();
  const before = await names();
  await tiles.first().click();
  const stage = page.getByLabel("내 모습");
  await expect(stage.getByRole("heading")).toHaveText(before[0]!);
  await stage.getByRole("button", { name: "포인트로 사기" }).click();
  await expect(stage.getByText("샀어요")).toBeVisible();
  await page.reload();
  expect(await names()).toEqual(before);
  await expect(tiles.first()).toContainText("보유 중");
  await expect(tiles.nth(1)).not.toContainText("보유 중");
  await page.goto("/avatar");
  await expect(page.getByRole("button", { name: "저장하기" })).toBeVisible();
});

test("머리와 얼굴은 갈래로 나누어 고른다", async ({ page }) => {
  await enterPlaza(page);
  await page.goto("/shop?slot=hair");
  const kinds = page.getByRole("group", { name: "머리 갈래" });
  await kinds.getByRole("button", { name: "단발" }).click();
  await expect(page.getByRole("button", { name: "비침 앞머리 단발" })).toBeVisible();
  await expect(page.getByRole("button", { name: "댄디 컷" })).toHaveCount(0);
  // 별난 머리는 상자에만 있다.
  await expect(kinds.getByRole("button", { name: "별난 머리" })).toHaveCount(0);
  await page.getByRole("button", { name: "얼굴", exact: true }).click();
  await expect(kinds).toHaveCount(0);
  await page.getByRole("group", { name: "얼굴 갈래" }).getByRole("button", { name: "신비한 눈" }).click();
  await expect(page.getByRole("button", { name: "자수정 눈" })).toBeVisible();
  await expect(page.getByRole("button", { name: "강아지 눈매" })).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
});

test("화면을 연 사이 포인트를 써 버렸으면 서버가 구매를 막는다", async ({ page, context }) => {
  await grant(await enterPlaza(page), 300);
  await page.goto("/shop?slot=hat");
  await page.getByRole("button", { name: "밀짚모자" }).click();
  const other = await context.newPage();
  await other.goto("/shop?slot=hat");
  await other.getByRole("button", { name: "방울 털모자" }).click();
  await other.getByRole("button", { name: "280포인트로 사기" }).click();
  await expect(other.getByText("샀어요")).toBeVisible();
  await page.getByRole("button", { name: "280포인트로 사기" }).click();
  await expect(page.getByText("포인트가 260 부족해요")).toBeVisible();
  await expect(page.getByTestId("balance")).toHaveText("20포인트");
});

test("PNG로 그린 파츠도 내려받아 캐릭터에 그린다", async ({ page }) => {
  await enterPlaza(page);
  const sheet = page.waitForResponse("**/parts/accessory.cat.png");
  await page.goto("/shop?slot=pet");
  expect((await sheet).status()).toBe(200);
  const canvas = page.getByRole("button", { name: "마을 고양이" }).locator("canvas");
  // 고양이는 캐릭터의 오른발 옆에 앉는다. 그 자리에 고양이 털색이 있어야 한다.
  await expect.poll(() => canvas.evaluate((c: HTMLCanvasElement) => [...c.getContext("2d")!.getImageData(c.width / 2 + 9 * Number(c.dataset.dot ?? 1), c.height - 12 * Number(c.dataset.dot ?? 1), 1, 1).data])).toEqual([217, 142, 74, 255]);
});

test("뽑기로 나온 아이템을 입고, 내역과 도감에서 확인한다", async ({ page }) => {
  await grant(await enterPlaza(page), 400);
  await page.goto("/");
  await page.getByLabel("주 메뉴").getByRole("link", { name: "뽑기" }).click();
  await page.getByRole("link", { name: "상자 목록으로 보기" }).click();
  const box = page.getByRole("region", { name: "머리 상자", exact: true });
  await expect(box.getByText("521개 가운데 0개를 모았어요")).toBeVisible();
  await box.getByRole("button", { name: "300포인트로 뽑기" }).click();
  const opening = page.getByRole("dialog", { name: "뽑기" });
  await expect(opening.getByText("상자를 여는 중이에요")).toBeVisible();
  await expect(opening.getByText("나왔어요!")).toBeVisible();
  const name = await opening.locator("[role=status] b").innerText();
  await expect(opening.getByRole("button", { name: /또 뽑기/ })).toHaveCount(0);
  await opening.getByRole("button", { name: "지금 입기" }).click();
  await expect(opening.getByText("입었어요")).toBeVisible();
  await opening.getByRole("button", { name: "닫기" }).click();
  await expect(opening).toHaveCount(0);
  await expect(page.getByTestId("balance")).toHaveText("100포인트");
  await expect(box.getByText("521개 가운데 1개를 모았어요")).toBeVisible();
  await expect(box.getByText("200포인트가 더 필요해요")).toBeVisible();
  await box.getByText("지금 나올 확률").click();
  await expect(box.getByRole("listitem").filter({ has: page.getByText(name, { exact: true }) })).toContainText("보유 중");
  await page.goto("/shop/history");
  await expect(page.getByRole("listitem").filter({ hasText: `랜덤 상자: ${name}` })).toContainText("−300");
  await page.goto("/avatar");
  // 갈래 단추와 이름이 같은 머리(땋은 머리)도 있어, 등급이 적힌 아이템 단추로 찾는다.
  await expect(page.getByRole("button", { name: new RegExp(`^${name} (고급|희귀|특급|신화)`) })).toHaveAttribute("aria-pressed", "true");
});

test("뽑기 연출을 건너뛰어도 한 번만 빠지고, 이어서 또 뽑는다", async ({ page }) => {
  await grant(await enterPlaza(page), 650);
  await page.goto("/shop/boxes");
  await expect(page).toHaveURL(/\/gacha$/);
  await page.getByRole("region", { name: "의상 상자" }).getByRole("button", { name: "300포인트로 뽑기" }).click();
  const opening = page.getByRole("dialog", { name: "뽑기" });
  await opening.getByRole("button", { name: "건너뛰기" }).click();
  await expect(opening.getByText("나왔어요!")).toBeVisible();
  const first = await opening.locator("[role=status] b").innerText();
  await opening.getByRole("button", { name: "300포인트로 또 뽑기" }).click();
  await expect(opening.getByText("상자를 여는 중이에요")).toBeVisible();
  await expect(opening.getByText("나왔어요!")).toBeVisible();
  expect(await opening.locator("[role=status] b").innerText()).not.toBe(first);
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("balance")).toHaveText("50포인트");
});

test("머리색을 RGB 값으로 바꿔 저장하면 다시 열어도 그대로다", async ({ page }) => {
  const id = await enterPlaza(page);
  await page.goto("/avatar");
  const save = page.getByRole("button", { name: "저장하기" });
  for (const [label, value] of [["빨강 값", "18"], ["초록 값", "171"], ["파랑 값", "52"]] as const) await page.getByLabel(label).fill(value);
  await expect(page.getByText("#12AB34")).toBeVisible();
  await save.click();
  await expect(page.getByText("저장했어요")).toBeVisible();
  await page.reload();
  await expect(page.getByText("#12AB34")).toBeVisible();
  // 프로필에 그려진 머리카락에도 그 색이 있다.
  await page.goto(`/u/${encodeURIComponent(`순찰${id.slice(-8)}`)}`);
  await expect.poll(() => page.locator("canvas").first().evaluate((c: HTMLCanvasElement) => {
    const d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
    for (let i = 0; i < d.length; i += 4) if (d[i] === 18 && d[i + 1] === 171 && d[i + 2] === 52) return true;
    return false;
  })).toBe(true);
  await page.goto("/avatar");
  await page.getByRole("button", { name: "머리 모양의 원래 색으로" }).click();
  await save.click();
  await expect(page.getByText("저장했어요")).toBeVisible();
});

for (const path of ["/shop/history", "/gacha", "/shop?slot=background", "/avatar"]) {
  test(`${path} 화면은 가로로 넘치지 않는다`, async ({ page }) => {
    await enterPlaza(page);
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
}

test("캐릭터를 돌려 뒷모습을 보고, 옷 색을 바꿔 저장한다", async ({ page }) => {
  await enterPlaza(page);
  await page.goto("/shop");
  const stage = page.getByLabel("내 모습"), picture = () => stage.locator("canvas").evaluate((c: HTMLCanvasElement) => c.toDataURL());
  const front = await picture();
  await stage.getByRole("button", { name: "왼쪽으로 돌리기" }).click();
  await stage.getByRole("button", { name: "왼쪽으로 돌리기" }).click();
  await expect(stage.getByText("뒷모습")).toBeVisible();
  await expect.poll(picture).not.toBe(front);

  await page.goto("/avatar");
  await page.getByRole("button", { name: "옷", exact: true }).click();
  await page.getByRole("button", { name: "주 색상 풀색" }).click();
  await page.getByRole("button", { name: "부 색상", exact: true }).click();
  await page.getByRole("button", { name: "부 색상 분홍" }).click();
  await page.getByRole("button", { name: "저장하기" }).click();
  await expect(page.getByText("저장했어요.")).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "옷", exact: true }).click();
  await expect(page.getByRole("button", { name: "주 색상 풀색" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "옷의 원래 색으로" }).click();
  await expect(page.getByRole("button", { name: "주 색상 풀색" })).toHaveAttribute("aria-pressed", "false");
});

test("상점과 뽑기의 작은 그림도 움직이고, 움직임을 줄인 기기에서는 멈춰 있다", async ({ page }) => {
  await enterPlaza(page);
  const shots = (canvas: Locator) => canvas.evaluate(async (c: HTMLCanvasElement) => {
    const seen = new Set<string>();
    for (let i = 0; i < 12; i++) { seen.add(c.toDataURL()); await new Promise((r) => setTimeout(r, 130)); }
    return seen.size;
  });
  const open = async (path: string, name: string) => {
    await page.goto(path);
    if (path.startsWith("/gacha")) await page.locator("#effect summary").click();
    const canvas = page.locator("li", { has: page.getByText(name, { exact: true }) }).locator("canvas").first();
    await canvas.scrollIntoViewIfNeeded();
    await expect(canvas).toHaveAttribute("data-ready", "true");
    return canvas;
  };
  // 효과가 없는 아이템은 숨만 쉬고, 효과가 있는 아이템은 계속 달라진다.
  expect(await shots(await open("/shop?slot=hat", "요리사 모자"))).toBe(2);
  expect(await shots(await open("/shop?slot=effect", "비눗방울"))).toBeGreaterThan(5);
  expect(await shots(await open("/gacha", "불꽃놀이"))).toBeGreaterThan(5);
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await shots(await open("/shop?slot=effect", "비눗방울"))).toBe(1);
});

test("목록의 그림은 어떤 아이템이든 크기가 같다", async ({ page }) => {
  await enterPlaza(page);
  const sizes = (list: Locator) => list.evaluateAll((all) => [...new Set(all.map((c) => { const { width, height } = c.getBoundingClientRect(); return `${width.toFixed(1)}x${height.toFixed(1)}`; }))]);
  await page.goto("/shop");
  expect(await sizes(page.locator("li canvas"))).toHaveLength(1);
  await page.goto("/gacha");
  const boxes = page.locator("details");
  for (let i = 0; i < (await boxes.count()); i++) await boxes.nth(i).locator("summary").click();
  expect(await sizes(page.locator("details li canvas"))).toHaveLength(1);
  await page.goto("/collection");
  expect(await sizes(page.locator("li canvas"))).toHaveLength(1);
});

for (const device of [1, 1.25, 1.5, 2]) {
  test(`화면 배율 ${device}배에서 도트가 고르게 찍힌다`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: device }), page = await context.newPage();
    await enterPlaza(page);
    await page.goto("/shop?slot=hat");
    for (const canvas of [page.getByLabel("내 모습").locator("canvas"), page.locator("li canvas").first()]) {
      await expect(canvas).toHaveAttribute("data-ready", "true");
      // 캔버스의 한 칸이 화면의 실제 픽셀 정수 개여야 늘어나거나 줄며 흐려지지 않는다.
      const [drawn, shown, dot] = await canvas.evaluate((c: HTMLCanvasElement) => [c.width, c.getBoundingClientRect().width * devicePixelRatio, Number(c.dataset.dot)]);
      expect(Math.abs(drawn! * Math.round(shown! / drawn!) - shown!)).toBeLessThanOrEqual(1);
      expect(Number.isInteger(dot) && dot! > 0).toBe(true);
    }
    await context.close();
  });
}
