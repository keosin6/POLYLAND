import { describe, expect, it } from "vitest";
import { DESTINATIONS } from "@/ui/navigation";
import { blocked, stepToward } from "./movement";

const wall = [{ x: 2, z: 0, w: 1, d: 10 }];
const isBlocked = (x: number, z: number) => blocked(x, z, wall);

describe("광장 이동", () => {
  it("대각선도 같은 속력으로 움직인다", () => {
    const next = stepToward({ x: 0, z: 0 }, { x: 1, z: 1 }, 0.5, isBlocked);
    expect(Math.hypot(next.x, next.z)).toBeCloseTo(0.5);
  });

  it("벽에 막히면 벽을 따라 미끄러진다", () => {
    const next = stepToward({ x: 1.4, z: 0 }, { x: 1, z: 1 }, 0.5, isBlocked);
    expect(next.x).toBe(1.4);
    expect(next.z).toBeGreaterThan(0);
  });

  it("가까운 목표를 지나치지 않는다", () => {
    expect(stepToward({ x: 0, z: 0 }, { x: 0.1, z: 0 }, 5, isBlocked).x).toBeCloseTo(0.1);
  });

  it("모든 건물의 문 앞은 걸어서 갈 수 있는 범위 안에 있다", () => {
    for (const { title, door } of DESTINATIONS) expect(blocked(door[0], door[1], []), title).toBe(false);
  });
});
