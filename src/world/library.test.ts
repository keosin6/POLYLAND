import { describe, expect, it } from "vitest";
import { DRAWN_SLOTS, ITEMS } from "@/modules/avatar/catalog";
import { kindOf, KINDS } from "@/modules/avatar/kinds";
import { BEFORE_LECTERN, beforeBay, beforeDoor, byPride, DOORS, LOBBY, PEDESTALS, wingOf, wingRoom } from "./library";
import { OBSTACLES } from "./map";
import { blocked } from "./movement";
import { blockedIn, type Room } from "./rooms";

function walk(room: Room) {
  const seen = new Set<string>(), queue: [number, number][] = [[room.start.x, room.start.z]];
  for (let at = queue.pop(); at; at = queue.pop()) {
    const key = at.map((n) => n.toFixed(2)).join();
    if (seen.has(key) || blockedIn(room, ...at)) continue;
    seen.add(key);
    for (const [dx, dz] of [[0.25, 0], [-0.25, 0], [0, 0.25], [0, -0.25]] as const) queue.push([at[0] + dx, at[1] + dz]);
  }
  return (x: number, z: number) => !blockedIn(room, x, z) && [...seen].some((k) => { const [a, b] = k.split(",").map(Number) as [number, number]; return Math.hypot(a - x, b - z) <= 0.3; });
}

describe("도감 서고", () => {
  it("가운데 홀에서 모든 전시실의 문, 책, 받침, 나가는 문 앞에 설 수 있다", () => {
    const reaches = walk(LOBBY);
    expect(DOORS.map((d) => d.slot)).toEqual(DRAWN_SLOTS.map(([slot]) => slot));
    for (const { slot } of DOORS) expect(reaches(...beforeDoor(slot)), slot).toBe(true);
    for (const p of PEDESTALS) expect(reaches(p.x, p.z + 1.75)).toBe(true);
    expect(reaches(...BEFORE_LECTERN) && reaches(...LOBBY.exit)).toBe(true);
    expect(blocked(LOBBY.outside.x, LOBBY.outside.z, OBSTACLES)).toBe(false);
  });
  it.each(DRAWN_SLOTS)("%s 전시실은 모든 아이템을 한 번씩 걸고, 모든 진열장 앞에 설 수 있다", (slot, title) => {
    const count = ITEMS.filter((i) => i.slot === slot).length, wing = wingOf(slot as never, count), room = wingRoom(wing, title), reaches = walk(room);
    expect(wing.bays.flatMap((b) => Array.from({ length: b.to - b.from }, (_, i) => b.from + i))).toEqual(Array.from({ length: count }, (_, i) => i));
    for (const bay of wing.bays) { expect(reaches(...beforeBay(bay))).toBe(true); expect(Math.abs(bay.x) + wing.bay.w / 2).toBeLessThan(wing.half); }
    expect(reaches(...room.exit)).toBe(true);
    expect(room.start.x).toBe(wing.bays[0]!.x);
    expect(wing.bay.h).toBeLessThan(5);
  });
  it("갈래로 나눈 전시실은 진열장이 열두 개를 넘지 않아 끝까지 걸을 만하다", () => {
    for (const [slot, kinds] of Object.entries(KINDS)) for (const [kind] of kinds) expect(wingOf(slot as never, ITEMS.filter((i) => i.slot === slot && kindOf(i.id) === kind).length).bays.length, kind).toBeLessThanOrEqual(12);
  });
  it("아이템이 없어도 방이 있고, 모은 것과 귀한 것을 앞에 건다", () => {
    expect(wingOf("hat", 0).bays).toHaveLength(1);
    expect(byPride([{ owned: false, rarity: "limited" }, { owned: true, rarity: "common" }, { owned: true, rarity: "epic" }]).map((g) => g.rarity)).toEqual(["epic", "common", "limited"]);
  });
});
