import { expect, it } from "vitest";
import { BOXES } from "./boxes";
import { findItem, ITEMS, lookFromItems, withHairColor } from "./catalog";
import { KINDS, kindOf } from "./kinds";
import { composePixels } from "./sprite";

it.each(["hair", "face"])("%s: 모든 아이템이 갈래에 들어가고, 갈래마다 넉넉하다", (slot) => {
  const kinds = KINDS[slot]!.map(([id]) => id), items = ITEMS.filter((i) => i.slot === slot);
  for (const { id } of items) expect(kinds, id).toContain(kindOf(id));
  for (const kind of kinds) expect(items.filter((i) => kindOf(i.id) === kind).length, kind).toBeGreaterThanOrEqual(14);
  expect(kindOf("hat.straw")).toBeNull();
});
it("얼굴은 상점에, 머리는 상자에 많고, 상점에도 별난 머리를 뺀 갈래마다 고를 머리가 있다", () => {
  const sold = ITEMS.filter((i) => i.price !== null), hair = sold.filter((i) => i.slot === "hair");
  expect(sold.filter((i) => i.slot === "face").length).toBeGreaterThan(100);
  expect(BOXES.flatMap((b) => b.items).filter((id) => id.startsWith("hair.")).length).toBeGreaterThan(500);
  expect(hair.length).toBeGreaterThan(70);
  expect([...new Set(hair.map((i) => kindOf(i.id)))].sort()).toEqual(KINDS.hair!.map(([id]) => id).filter((id) => id !== "odd").sort());
});
/** 머리는 저마다 고른 색으로 물들이므로 같은 색으로 견준다. 색을 바꾼 것만으로 다른 아이템인 척하지 않는다. 세 방향을 견주어 다른 점의 수를 센다. */
it.each([["hair", 40], ["face", 5]] as const)("%s: 그림이 서로 다르다", (slot, least) => {
  const shots = ITEMS.filter((i) => i.slot === slot).map(({ id }) => ({ id, pixels: new Uint32Array(composePixels(lookFromItems(slot === "hair" ? withHairColor([id, "face.calm"], "#a87850") : [id, "hair.shaved"]), { facings: 3, frames: 1 }).buffer) }));
  const close: string[] = [];
  shots.forEach((a, i) => shots.slice(i + 1).forEach((b) => { let n = 0; for (let k = 0; k < a.pixels.length && n < least; k++) if (a.pixels[k] !== b.pixels[k]) n++; if (n < least) close.push(`${findItem(a.id)!.name} = ${findItem(b.id)!.name}`); }));
  expect(close).toEqual([]);
});
