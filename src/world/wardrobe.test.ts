import { expect, it } from "vitest";
import { DRAWN_SLOTS } from "@/modules/avatar/catalog";
import { OBSTACLES } from "./map";
import { blocked } from "./movement";
import { blockedIn } from "./rooms";
import { BEFORE_MIRROR, beforeCloset, CLOSETS, WARDROBE as room } from "./wardrobe";

it("의상실: 모든 종류의 옷장이 하나씩 있고, 들어온 자리에서 옷장과 거울, 문까지 걸어갈 수 있다", () => {
  expect(CLOSETS.map((c) => c.slot).sort()).toEqual(DRAWN_SLOTS.map(([id]) => id).sort());
  const seen = new Set<string>(), queue: [number, number][] = [[room.start.x, room.start.z]];
  for (let at = queue.pop(); at; at = queue.pop()) {
    const key = at.map((n) => n.toFixed(2)).join();
    if (seen.has(key) || blockedIn(room, ...at)) continue;
    seen.add(key);
    for (const [dx, dz] of [[0.25, 0], [-0.25, 0], [0, 0.25], [0, -0.25]] as const) queue.push([at[0] + dx, at[1] + dz]);
  }
  const reaches = ([x, z]: readonly [number, number]) => [...seen].some((k) => { const [a, b] = k.split(",").map(Number) as [number, number]; return Math.hypot(a - x, b - z) <= 0.3; });
  for (const spot of [BEFORE_MIRROR, room.exit, ...CLOSETS.map(beforeCloset)]) { expect(blockedIn(room, ...spot), spot.join()).toBe(false); expect(reaches(spot), spot.join()).toBe(true); }
  expect(blocked(room.outside.x, room.outside.z, OBSTACLES)).toBe(false);
});
