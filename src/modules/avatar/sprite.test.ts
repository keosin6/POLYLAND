import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BACKDROPS } from "./backdrops";
import { boxOdds, boxOf, BOXES, pick } from "./boxes";
import { setLook, setPieces, THEME_SETS } from "./sets";
import { DRAWN_SLOTS, DEFAULT_COLORS, findItem, hairColorOf, isMasked, ITEMS, lookFromItems, STARTER_HAIR, wearItem, withHairColor, withoutMask } from "./catalog";
import { isPlated } from "./plates";
import { EFFECTS, ITEM_EFFECTS, playEffects } from "./effects";
import { GLYPHS } from "./glyphs";
import { parseHex, ramp, skinRamp } from "./shading";
import { BODY_H, BODY_W, composePixels, drawOps, DROP, FACINGS, FRAME_COUNT, FRAME_H, FRAME_W, PAD_TOP, PAD_X } from "./sprite";

const LOOK = ["hair.short-chestnut", "face.calm", "hat.patrol", "shoes.boots", "outfit.patrol"];
const drawn = ITEMS.flatMap((i) => (i.part && "draw" in i.part ? [[i.id, i.part] as const] : []));

describe("아바타 레이어", () => {
  it("넘긴 순서와 상관없이 같은 그림이 된다", () => {
    expect(composePixels(lookFromItems([...LOOK].reverse()))).toEqual(composePixels(lookFromItems(LOOK)));
  });

  it("머리를 감싸는 탈을 쓰면 머리카락과 얼굴과 그 효과가 보이지 않고, 모자는 그대로 보인다", () => {
    const suit = ["glasses.reindeer-head", "outfit.patrol", "shoes.boots"], hidden = ["hair.comet-tail", "face.heart-eyes"], masked = lookFromItems([...hidden, ...suit]);
    expect(composePixels({ ...masked, colors: DEFAULT_COLORS })).toEqual(composePixels({ ...lookFromItems(suit), colors: DEFAULT_COLORS }));
    expect(masked.effects).toEqual(["glasses.reindeer-head"]);
    expect(isMasked(suit)).toBe(true);
    expect(isMasked(withoutMask(suit))).toBe(false);
    expect(composePixels(lookFromItems([...suit, "hat.antler-santa"]))).not.toEqual(composePixels(lookFromItems(suit)));
  });

  it("루돌프 탈은 모자를 쓰면 귀와 뿔이 접혀 얼굴이 모자보다 넓지 않고, 정수리를 덮지 않는 모자로는 접히지 않는다", () => {
    const head = findItem("glasses.reindeer-head")!.part!;
    const across = (hat: string, only: "head" | "hat") => { const parts = [head, findItem(hat)!.part!], z = (n: number) => (only === "hat" ? n === 70 : n < 70), xs = drawOps(parts, DEFAULT_COLORS, "front").filter((o) => z(o.z)).flatMap((o) => o.pixels.map(([x]) => x)); return Math.max(...xs) - Math.min(...xs) + 1; };
    expect(across("hat.patrol", "head")).toBeLessThanOrEqual(across("hat.patrol", "hat"));
    expect(across("hat.halo", "head")).toBeGreaterThan(across("hat.patrol", "head"));
    for (const { part } of ITEMS) if (part?.slot === "hat") for (const facing of FACINGS) for (const { pixels } of drawOps([head, part], DEFAULT_COLORS, facing)) for (const [x, y] of pixels) if (x < -PAD_X || x >= FRAME_W - PAD_X || y + DROP < -PAD_TOP || y + DROP >= FRAME_H - PAD_TOP) throw new Error(`${part.id} ${facing} (${x}, ${y})`);
  });

  it("한 칸에 두 파츠를 겹칠 수 없다", () => {
    expect(() => composePixels(lookFromItems(["hair.bob-ink", "hair.bob-wheat"]))).toThrow("hair");
  });

  it("일부만 그려도 전체 시트의 그 부분과 같다", () => {
    const full = composePixels(lookFromItems(LOOK)), part = composePixels(lookFromItems(LOOK), { facings: 1, frames: 2 });
    const w = FRAME_W * 2 * 4, W = FRAME_W * FRAME_COUNT * 4;
    // 마지막 열의 테두리는 옆 칸과 섞이지 않으므로 줄마다 그대로 같다.
    for (let y = 0; y < FRAME_H; y++) expect(part.subarray(y * w, y * w + w)).toEqual(full.subarray(y * W, y * W + w));
  });

  it("떠 있는 것은 숨 쉴 때 몸과 반대로 움직이고, 빛나는 점은 번갈아 켜진다", () => {
    const part = findItem("hat.halo")!.part!, glow = drawOps([part], DEFAULT_COLORS, "front").filter((o) => o.glow !== undefined);
    expect(new Set(glow.map((o) => o.glow))).toEqual(new Set([0, 1]));
    const data = composePixels(lookFromItems([...LOOK.filter((id) => id !== "hat.patrol"), "hat.halo"])), W = FRAME_W * FRAME_COUNT;
    const lit = (frame: number, op: (typeof glow)[number], dy: number) => { const [x, y, ...rgb] = op.pixels[0]!, i = ((y + PAD_TOP + DROP + dy) * W + frame * FRAME_W + x + PAD_X) * 4; return rgb.every((v, k) => data[i + k] === v); };
    for (const op of glow) { expect(lit(0, op, 0)).toBe(op.glow === 0); expect(lit(1, op, -1)).toBe(op.glow === 1); }
  });

  it("PNG 파츠는 합성 시트와 크기가 같다", () => {
    const sheets = ITEMS.flatMap(({ part }) => (part && "sheet" in part ? [part.sheet] : []));
    expect(sheets.length).toBeGreaterThan(0);
    for (const sheet of sheets) {
      const png = readFileSync(`public${sheet}`);
      expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([BODY_W * FRAME_COUNT, BODY_H * FACINGS.length]);
    }
  });

  it("아이템 ID는 겹치지 않고, 칸이 그림과 맞으며, 모두 그림이 있다", () => {
    expect(new Set(ITEMS.map((i) => i.id)).size).toBe(ITEMS.length);
    for (const item of ITEMS) {
      if (item.slot === "background") expect(BACKDROPS).toHaveProperty([item.id]);
      else if (item.slot === "effect") expect(EFFECTS).toHaveProperty([item.id]);
      else if (item.slot === "title") expect(item.price).toBeNull();
      else expect(item.part?.slot).toBe(item.slot);
    }
  });

  it.each(drawn)("%s는 모든 방향에서 프레임 안에 그려진다", (_, part) => {
    let count = 0;
    for (const facing of FACINGS) for (let frame = 0; frame < (part.moves ? FRAME_COUNT : 1); frame++) for (const { pixels } of drawOps([part], DEFAULT_COLORS, facing, frame)) for (const [x, y] of pixels) {
      count++;
      if (x < -PAD_X || y + DROP < -PAD_TOP || x >= BODY_W + PAD_X || y + DROP >= FRAME_H - PAD_TOP) expect.fail(`${facing} (${x}, ${y})`);
    }
    // 그림판으로 그리는 등 장식은 점으로 찍은 그림이 없다.
    if (isPlated(part.id)) expect(count).toBe(0); else expect(count).toBeGreaterThan(0);
  });
});

describe("살색", () => {
  it("머리나 모자에 가려도 옆얼굴은 그늘색이 아니라 제 살색으로 보인다", () => {
    const skin = skinRamp(DEFAULT_COLORS.skin).map(String), W = FRAME_W * FRAME_COUNT;
    for (const hair of ITEMS.filter((i) => i.slot === "hair")) for (const hat of [[], ["hat.patrol"]]) {
      const data = composePixels(lookFromItems([hair.id, "face.calm", "outfit.patrol", ...hat])), side = FACINGS.indexOf("side") * FRAME_H;
      const seen = [14, 15, 16].map((y) => { const i = ((side + y + PAD_TOP + DROP) * W + 20 + PAD_X) * 4; return skin.indexOf(String([...data.slice(i, i + 3)])); });
      // 앞머리가 덮은 칸은 -1이다. 보이는 살은 밝은 세 단계여야 한다.
      expect(Math.max(...seen), hair.id).toBeGreaterThanOrEqual(0);
      expect(Math.max(...seen), hair.id).toBeLessThanOrEqual(2);
    }
  }, 60_000);
});

describe("움직이는 효과", () => {
  const all = [...Object.keys(EFFECTS), ...Object.keys(ITEM_EFFECTS)];
  it("효과는 모두 목록에 있는 아이템의 것이다", () => { for (const id of all) expect(findItem(id)?.id).toBe(id); });

  it.each(all)("%s는 언제 어느 방향에서나 셀 수 있는 만큼만 제자리에 그린다", (id) => {
    let shown = 0;
    for (const facing of FACINGS) for (let t = 0; t < 12; t += 0.37) {
      let count = 0;
      playEffects([id], { t, facing, emit(shape, color, x, y, z, alpha = 1, size = 1, age = 0) {
        count++;
        if (![x, y, z, alpha, size, age].every(Number.isFinite) || Math.abs(x) > 60 || y < -12 || y > 90 || Math.abs(z) > 45 || size > 90 || size <= 0) expect.fail(`${facing} ${t} ${shape} ${[x, y, z, alpha, size, age]}`);
        if (shape !== "dot" && shape !== "glow" && !(shape in GLYPHS)) expect.fail(shape);
        if (!/^#[0-9a-f]{6}$/i.test(color)) expect.fail(color);
      } });
      expect(count).toBeLessThanOrEqual(600);
      shown += count;
    }
    expect(shown).toBeGreaterThan(0);
  });
});

describe("머리색", () => {
  it("직접 정한 색이 먼저고, 없으면 머리 모양의 원래 색이다", () => {
    expect(hairColorOf(LOOK)).toBe("#7b4634");
    expect(hairColorOf(withHairColor(LOOK, "#12ab34"))).toBe("#12ab34");
    expect(withHairColor(withHairColor(LOOK, "#12ab34"), "#000000").filter((e) => e.startsWith("#"))).toEqual(["#000000"]);
    expect(withHairColor(withHairColor(LOOK, "#12ab34"), null)).toEqual(LOOK);
  });

  it("고른 색이 머리카락에 그대로 쓰인다", () => {
    const [r, g, b] = parseHex("#3264c8"), data = composePixels(lookFromItems(withHairColor(LOOK.filter((i) => i !== "hat.patrol"), "#3264c8")));
    let found = 0;
    for (let i = 0; i < data.length; i += 4) if (data[i] === r && data[i + 1] === g && data[i + 2] === b) found++;
    expect(found).toBeGreaterThan(200);
  });

  it.each(["#000000", "#ffffff", "#ff0000", "#808080"])("%s도 다섯 단계가 밝은 순서로 구분된다", (hex) => {
    const light = ramp(hex).map(([r, g, b]) => r * 0.3 + g * 0.59 + b * 0.11);
    for (let i = 1; i < light.length; i++) expect(light[i - 1]! - light[i]!).toBeGreaterThan(5);
  });

  it("기본 머리는 열두 가지고 모두 원래 색이 있다", () => {
    expect(STARTER_HAIR).toHaveLength(12);
    for (const item of ITEMS) expect(!!item.hairColor).toBe(item.slot === "hair");
  });
});

describe("세트", () => {
  it("한 벌은 여러 칸에 걸치고, 모든 아이템이 상자에서 나온다", () => {
    expect(new Set(THEME_SETS.map((s) => s.id)).size).toBe(THEME_SETS.length);
    for (const set of THEME_SETS) {
      const look = setLook(set);
      expect(new Set(look.map((id) => findItem(id)!.slot)).size, set.name).toBe(look.length);
      expect(look.length, set.name).toBeGreaterThanOrEqual(5);
      for (const id of setPieces(set)) expect(boxOf(id), id).toBeDefined();
    }
  });
});

describe("랜덤 상자", () => {
  it("상자는 부위로만 나뉘어 어느 칸이든 상자가 하나이고, 값이 모두 같다", () => {
    expect(BOXES.flatMap((b) => b.slots).sort()).toEqual(DRAWN_SLOTS.map(([id]) => id).sort());
    expect(new Set(BOXES.map((b) => b.price))).toEqual(new Set([300]));
    for (const box of BOXES) for (const id of box.items) expect(box.slots).toContain(findItem(id)!.slot);
  });

  it("상자의 아이템은 상점에서 팔지 않고, 두 상자에 겹치지 않는다", () => {
    const ids = BOXES.flatMap((b) => b.items);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(findItem(id)).toMatchObject({ price: null });
  });

  it.each(BOXES.map((b) => [b.name, b] as const))("%s의 확률은 언제나 합이 1이고 가진 아이템은 빠진다", (_, box) => {
    const owned = new Set<string>();
    while (owned.size < box.items.length) {
      const odds = boxOdds(box, owned);
      expect(odds.map((o) => o.id)).toEqual(box.items.filter((id) => !owned.has(id)));
      expect(odds.reduce((sum, o) => sum + o.chance, 0)).toBeCloseTo(1, 10);
      for (const roll of [0, 0.5, 0.999999999]) expect(owned.has(pick(odds, roll))).toBe(false);
      owned.add(pick(odds, 0.37));
    }
    expect(boxOdds(box, owned)).toEqual([]);
  });

  it("어느 상자도 다른 상자보다 부실하지 않다", () => {
    for (const box of BOXES) {
      expect(box.items.length, box.name).toBeGreaterThanOrEqual(50);
      expect(box.items.filter((id) => findItem(id)!.rarity === "epic").length, box.name).toBeGreaterThanOrEqual(5);
    }
  });

  it("처음 열 때 등급별 확률은 고급 60, 희귀 30, 특급 10이고, 신화가 든 상자는 신화 3을 더해 나눈다", () => {
    for (const box of BOXES) {
      const sum = (rarity: string) => boxOdds(box, new Set()).filter((o) => findItem(o.id)!.rarity === rarity).reduce((n, o) => n + o.chance, 0);
      expect([sum("uncommon"), sum("rare"), sum("epic"), sum("mythic")].map((n) => Math.round(n * 100)), box.name).toEqual(sum("mythic") ? [58, 29, 10, 3] : [60, 30, 10, 0]);
    }
  });
});

describe("탈의 크기", () => {
  /** 입 높이에서 앞머리의 너비 */
  const width = (worn: readonly string[]) => {
    const data = composePixels(lookFromItems(worn.reduce<string[]>(wearItem, ["hair.short-chestnut", "face.calm", "outfit.town", "shoes.boots"])), { facings: 1, frames: 1 }), y = PAD_TOP + 17;
    const xs = Array.from({ length: FRAME_W }, (_, x) => x).filter((x) => data[(y * FRAME_W + x) * 4 + 3]);
    return xs.at(-1)! - xs[0]! + 1;
  };
  // 갈래머리와 삐친 옆머리는 얼굴이 아니다.
  const heads = ITEMS.filter((i) => i.part?.encloses && !i.id.includes("magical"));
  it.each(heads.map((i) => [i.name, i.id] as const))("%s: 맨머리보다 조금만 크다", (_, id) => {
    const bare = width([]);
    expect(width([id])).toBeGreaterThanOrEqual(bare);
    expect(width([id])).toBeLessThanOrEqual(bare + 4);
  });
});
