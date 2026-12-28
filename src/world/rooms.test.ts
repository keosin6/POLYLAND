import { describe, expect, it } from "vitest";
import { GAME_CATALOG } from "@/games/catalog";
import { OBSTACLES } from "./map";
import { blocked } from "./movement";
import { BOXES } from "@/modules/avatar/boxes";
import { hasWood } from "@/modules/avatar/chest";
import { beforeCorner, BEFORE_COUNTER, blockedIn, CORNERS, dummyAt, frontOf, MACHINES, MODELS, ROOMS, SPACE_IDS, STAND_SIZE, STANDS } from "./rooms";
import { CASINO_GAMES, TABLE_GROUPS } from "@/modules/casino/config";
import { DUEL_GAMES } from "@/modules/duel/games";
import { ARCADE_YARD, beforeStation, CABINETS, CASINO_STATIONS, DUEL_TABLES, OUTDOOR_GAMES, type Station, YARD } from "./parlors";
import { standAt } from "./standAt";
import { DUEL_MOTIFS } from "./stages/parlor";
import { MOTIFS } from "./stages/gacha";
import { SIGNS } from "./stages/signs";
import { DRAWN_SLOTS } from "@/modules/avatar/catalog";

const STEP = 0.25;
describe("놀이 건물", () => {
  it("게임을 하나도 빠뜨리거나 겹치지 않는다", () => {
    const live = GAME_CATALOG.filter((g) => g.status === "live").map((g) => g.id).sort();
    expect([...CABINETS.map((c) => c.id), ...OUTDOOR_GAMES].sort()).toEqual(live);
    // 크래시와 동물 경주는 마당에 있고, 게시판으로 안내한다.
    expect(CASINO_STATIONS.map((s) => s.id).sort()).toEqual([...CASINO_GAMES.filter((g) => g.kind !== "table" && g.id !== "crash" && g.id !== "race").map((g) => g.id), ...TABLE_GROUPS.map((g) => g.id), YARD].sort());
    expect(DUEL_TABLES.map((t) => t.id).sort()).toEqual(DUEL_GAMES.map((g) => g.id).sort());
    for (const { id } of DUEL_TABLES) expect(DUEL_MOTIFS[id]?.split(" ").map((r) => r.length), id).toEqual(Array(9).fill(9));
  });
  it("돌아온 사람은 떠난 자리에 서고, 모르는 자리면 문 앞에 선다", () => {
    const [x, z] = beforeStation(CASINO_STATIONS[0]!);
    expect(standAt(CASINO_STATIONS, CASINO_STATIONS[0]!.id)).toEqual({ x, z });
    for (const at of [undefined, "nowhere", ["dice", "slots"]]) expect(standAt(CASINO_STATIONS, at)).toBeUndefined();
  });
});

const STATIONS: Record<string, readonly Station[]> = { arcade: [...CABINETS, ARCADE_YARD], casino: CASINO_STATIONS, duel: DUEL_TABLES };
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

  it.runIf(room.id in STATIONS)("모든 놀이 앞에 설 수 있다", () => {
    for (const s of STATIONS[room.id]!) {
      expect(blockedIn(room, ...beforeStation(s)), s.id).toBe(false);
      expect(reaches(...beforeStation(s), 0.3), s.id).toBe(true);
    }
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
