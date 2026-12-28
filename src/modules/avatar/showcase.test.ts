import { expect, it } from "vitest";
import { findBox } from "./boxes";
import { showcaseOf } from "./showcase";

it("오늘의 세트는 날마다 바뀌고, 두 마네킹이 늘 서로 다른 세트를 입는다", () => {
  for (let day = 0; day < 400; day++) {
    const at = (d: number) => showcaseOf(new Date(Date.UTC(2027, 0, 1 + d)).toISOString().slice(0, 10)), [a, b] = at(day), [next] = at(day + 1);
    expect(a!.set.id).not.toBe(b!.set.id);
    expect(next!.set.id).not.toBe(a!.set.id);
    for (const { boxId, set, look } of [a!, b!]) for (const [part] of set.pieces.slice(0, 1)) { expect(findBox(boxId)!.items).toContain(part.id); expect(look).toContain(part.id); }
  }
});
