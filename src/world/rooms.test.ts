import { describe, expect, it } from "vitest";
import { GAME_CATALOG } from "@/games/catalog";
import { OBSTACLES } from "./map";
import { blocked } from "./movement";
import { BOXES } from "@/modules/avatar/boxes";
import { hasWood } from "@/modules/avatar/chest";
import { beforeCorner, BEFORE_COUNTER, blockedIn, CORNERS, dummyAt, frontOf, MACHINES, MODELS, ROOMS, SPACE_IDS, STAND_SIZE, STANDS } from "./rooms";
import { MOTIFS } from "./stages/gacha";
import { SIGNS } from "./stages/signs";
import { DRAWN_SLOTS } from "@/modules/avatar/catalog";

const STEP = 0.25;
describe.each(Object.values(ROOMS))("$title 안", (room) => {
  const seen = new Set<string>(), queue: [number, number][] = [[room.start.x, room.start.z]];
  for (let at = queue.pop(); at; at = queue.pop()) {
    const key = at.map((n) => n.toFixed(2)).join();
    if (seen.has(key) || blockedIn(room, ...at)) continue;
    seen.add(key);
    for (const [dx, dz] of [[STEP, 0], [-STEP, 0], [0, STEP], [0, -STEP]] as const) queue.push([at[0] + dx, at[1] + dz]);
  }
  const reaches = (x: number, z: number, range: number) => [...seen].some((k) => { const [a, b] = k.split(",").map(Number) as [number, number]; return Math.hypot(a - x, b - z) <= range; });

  it("들어온 자리에서 문까지 걸어갈 수 있고, 나가면 광장의 걸을 수 있는 땅에 선다", () => {
    expect(reaches(...room.exit, 0.5)).toBe(true);
    expect(blocked(room.outside.x, room.outside.z, OBSTACLES)).toBe(false);
    expect(SPACE_IDS).toContain(room.id);
  });

  it.runIf(room.id === "hall")("모든 게임의 받침대가 있고, 그 앞에 설 수 있다", () => {
    const live = GAME_CATALOG.filter((g) => g.status === "live");
    for (const id of ["achievements", "week", ...live.map((g) => g.id)]) {
      const stand = STANDS.find((s) => s.id === id);
      expect(stand, id).toBeDefined();
      expect(blockedIn(room, stand!.x, stand!.z + STAND_SIZE.d / 2 + 0.8), id).toBe(false);
      expect(reaches(stand!.x, stand!.z + STAND_SIZE.d / 2 + 0.8, 0.3), id).toBe(true);
    }
  });

  it.runIf(room.id === "gacha")("모든 상자의 기계가 저마다의 색과 문양으로 있고, 기계와 마네킹 앞에 설 수 있다", () => {
    expect(MACHINES.map((m) => m.id).sort()).toEqual(BOXES.map((b) => b.id).sort());
    for (const m of MACHINES) {
      expect(reaches(...frontOf(m), 0.3) && !blockedIn(room, ...frontOf(m)), m.id).toBe(true);
      expect(hasWood(m.id), m.id).toBe(true);
      expect(MOTIFS[m.id]?.split(" ").map((r) => r.length), m.id).toEqual(Array(9).fill(9));
    }
    for (const [x, z] of MODELS) expect(reaches(x, z + 1.5, 0.3)).toBe(true);
  });

  it.runIf(room.id === "shop")("모든 종류의 코너가 저마다의 간판으로 있고, 그 앞에 설 수 있다", () => {
    expect(CORNERS.map((c) => c.slot).sort()).toEqual(DRAWN_SLOTS.map(([id]) => id).sort());
    expect(reaches(...BEFORE_COUNTER, 0.3) && !blockedIn(room, ...BEFORE_COUNTER)).toBe(true);
    for (const c of CORNERS) {
      expect(reaches(...beforeCorner(c), 0.3) && !blockedIn(room, ...beforeCorner(c)), c.slot).toBe(true);
      expect(SIGNS[c.slot].motif.split(" ").map((r) => r.length), c.slot).toEqual(Array(9).fill(9));
      if (c.kind === "wall") expect(blockedIn(room, ...dummyAt(c)), c.slot).toBe(true);
    }
  });
});
