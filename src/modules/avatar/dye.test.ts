import { describe, expect, it } from "vitest";
import { dyeOf, ITEMS, lookFromItems, wearItem, withDye, withoutDyes } from "./catalog";
import { composePixels } from "./sprite";

const BASE = ["face.calm", "hair.crop"];
const outfits = ITEMS.filter((i) => i.slot === "outfit");
const draw = (look: readonly string[]) => composePixels(lookFromItems(look), { facings: 2, frames: 1 });
const changed = (a: ArrayLike<number>, b: ArrayLike<number>) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) n++; return n; };

describe("옷 물들이기", () => {
  it.each(outfits.map((o) => [o.name, o.id]))("%s: 주 색상과 부 색상이 서로 다른 곳을 눈에 띄게 바꾼다", (_, id) => {
    const look = [...BASE, id], own = draw(look);
    expect(changed(own, draw(withDye(look, "main", "#20e0d0")))).toBeGreaterThan(30);
    expect(changed(own, draw(withDye(look, "sub", "#20e0d0")))).toBeGreaterThan(12);
  });

  it("원래 색을 그대로 고르면 그림이 바뀌지 않는다", () => {
    const look = [...BASE, "outfit.patrol"];
    expect(changed(draw(look), draw(withDye(withDye(look, "main", dyeOf(look, "main")!), "sub", dyeOf(look, "sub")!)))).toBe(0);
  });

  it("옷을 갈아입으면 색을 물려주지 않고, 다른 칸을 바꾸면 그대로 둔다", () => {
    const look = withDye([...BASE, "outfit.patrol"], "main", "#112233");
    expect(wearItem(look, "outfit.town")).toEqual(withoutDyes([...BASE, "outfit.town"]));
    expect(wearItem(look, "hair.bob-ink")).toContain("main:#112233");
  });
});
