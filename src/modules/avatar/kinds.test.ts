import { expect, it } from "vitest";
import { findItem, ITEMS, lookFromItems, withHairColor } from "./catalog";
import { KINDS, kindOf } from "./kinds";
import { composePixels } from "./sprite";

it.each(["hair", "face"])("%s: 모든 아이템이 갈래에 들어가고, 갈래마다 넉넉하다", (slot) => {
  const kinds = KINDS[slot]!.map(([id]) => id), items = ITEMS.filter((i) => i.slot === slot);
  for (const { id } of items) expect(kinds, id).toContain(kindOf(id));
  for (const kind of kinds) expect(items.filter((i) => kindOf(i.id) === kind).length, kind).toBeGreaterThanOrEqual(14);
  expect(kindOf("hat.straw")).toBeNull();
});
it("상점에 머리와 얼굴이 백 가지 넘게 있다", () => {
  for (const slot of ["hair", "face"]) expect(ITEMS.filter((i) => i.slot === slot && i.price !== null).length, slot).toBeGreaterThan(100);
});
/** 머리는 저마다 고른 색으로 물들이므로 같은 색으로 견준다. 색을 바꾼 것만으로 다른 아이템인 척하지 않는다. 세 방향을 견주어 다른 점의 수를 센다. */
it.each([["hair", 40], ["face", 5]] as const)("%s: 그림이 서로 다르다", (slot, least) => {
  const shots = ITEMS.filter((i) => i.slot === slot).map(({ id }) => ({ id, pixels: new Uint32Array(composePixels(lookFromItems(slot === "hair" ? withHairColor([id, "face.calm"], "#a87850") : [id, "hair.shaved"]), { facings: 3, frames: 1 }).buffer) }));
  const close: string[] = [];
  shots.forEach((a, i) => shots.slice(i + 1).forEach((b) => { let n = 0; for (let k = 0; k < a.pixels.length && n < least; k++) if (a.pixels[k] !== b.pixels[k]) n++; if (n < least) close.push(`${findItem(a.id)!.name} = ${findItem(b.id)!.name}`); }));
  expect(close).toEqual([]);
});
