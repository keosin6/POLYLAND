import { describe, expect, it } from "vitest";
import { GAME_CATALOG } from "@/games/catalog";
import { DESTINATIONS } from "@/ui/navigation";
import { GROUND, OBSTACLES, SPOTS, ZONES, zoneAt, zoneOfGame } from "./map";
import { blocked } from "./movement";

const STEP = 0.25, key = (x: number, z: number) => `${Math.round(x / STEP)},${Math.round(z / STEP)}`;

/** 시작 자리에서 걸어서 닿는 모든 칸 */
function walkable() {
  const seen = new Set([key(0, 3)]), queue: [number, number][] = [[0, 3]];
  for (let next = queue.pop(); next; next = queue.pop()) {
    for (const [dx, dz] of [[STEP, 0], [-STEP, 0], [0, STEP], [0, -STEP]] as const) {
      const x = next[0] + dx, z = next[1] + dz, k = key(x, z);
      if (!seen.has(k) && !blocked(x, z, OBSTACLES)) { seen.add(k); queue.push([x, z]); }
    }
  }
  return seen;
}
const near = (cells: Set<string>, x: number, z: number, range: number) => [...cells].some((k) => { const [a, b] = k.split(",").map((n) => Number(n) * STEP) as [number, number]; return Math.hypot(a - x, b - z) <= range; });

describe("세계 지도", () => {
  const cells = walkable();

  it("모든 간판 앞과 지도의 도착 지점까지 걸어서 갈 수 있다", () => {
    for (const { title, door } of SPOTS) expect(near(cells, door[0], door[1], 0.8), title).toBe(true);
    for (const { title, arrive } of ZONES) {
      expect(blocked(arrive[0], arrive[1], OBSTACLES), title).toBe(false);
      expect(near(cells, arrive[0], arrive[1], 0.3), title).toBe(true);
    }
  });

  it("열린 게임은 모두 어느 지역엔가 간판이 있고, 간판은 그 지역 안에 있다", () => {
    for (const game of GAME_CATALOG.filter((g) => g.status === "live")) {
      const spot = SPOTS.find((s) => s.href === `/arcade/${game.id}`);
      expect(spot, game.title).toBeDefined();
      if (game.id !== "fishing") expect(zoneAt(...spot!.door)?.id, game.title).toBe(zoneOfGame(game.id)!.id);
    }
    for (const { href, inside } of DESTINATIONS) expect(SPOTS.some((s) => s.href === (inside ?? href)), href).toBe(true);
  });

  it("문이 서로 겹치지 않고, 걷는 땅은 바닥 그림 안에 있다", () => {
    SPOTS.forEach((a, i) => SPOTS.slice(i + 1).forEach((b) => expect(Math.hypot(a.door[0] - b.door[0], a.door[1] - b.door[1]), `${a.title}, ${b.title}`).toBeGreaterThan(3)));
    for (const k of cells) {
      const [x, z] = k.split(",").map((n) => Number(n) * STEP) as [number, number];
      if (x < GROUND.x0 + 2 || x > GROUND.x1 - 2 || z < GROUND.z0 + 2 || z > GROUND.z1 - 2) throw new Error(`바닥 그림 밖: ${k}`);
    }
  });
});
