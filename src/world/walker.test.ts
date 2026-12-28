import { describe, expect, it } from "vitest";
import { createTrail, createWalker, TRAIL_POINTS, type TrailPoint } from "./walker";

describe("걸은 길", () => {
  it("서 있는 동안에는 점이 늘지 않고, 오래 걸으면 최근 점만 남는다", () => {
    const trail = createTrail();
    for (let t = 0; t < 10_000; t += 16) trail.add(t, 0, 3);
    expect(trail.points).toEqual([[0, 0, 3]]);
    for (let t = 10_000; t < 60_000; t += 16) trail.add(t, (t - 10_000) / 200, 3);
    expect(trail.points).toHaveLength(TRAIL_POINTS);
  });

  it("쉬었다 걸으면 쉰 시간은 걷는 시간에 넣지 않는다", () => {
    const trail = createTrail();
    trail.add(0, 0, 0);
    trail.add(60_000, 0, 0);
    trail.add(60_510, 1, 0);
    expect(trail.points).toEqual([[0, 0, 0], [60_010, 0, 0], [60_510, 1, 0]]);
  });
});

describe("다른 사람 다시 걷기", () => {
  const path: TrailPoint[] = [[1000, 0, 0], [1250, 1, 0], [1500, 2, 0], [1750, 3, 0]];

  it("걸은 속도 그대로 따라 걷고 끝나면 멈춘다", () => {
    const walker = createWalker(path.slice(0, 1));
    walker.push(path);
    let step = walker.step(125);
    expect(step).toMatchObject({ x: 0.5, moving: true });
    for (let i = 0; i < 10; i++) step = walker.step(125);
    expect(step).toMatchObject({ x: 3, z: 0, moving: false });
  });

  it("겹쳐서 받은 점은 한 번만 쓴다", () => {
    const walker = createWalker(path.slice(0, 1));
    walker.push(path); walker.push(path);
    for (let i = 0; i < 6; i++) walker.step(125);
    expect(walker.step(125)).toMatchObject({ x: 3, moving: false });
    walker.push(path);
    expect(walker.step(125)).toMatchObject({ x: 3, moving: false });
  });

  it("서 있던 시간은 따라 하지 않고, 밀린 길은 조금 빠르게 걸어 따라잡는다", () => {
    const walker = createWalker([[0, 0, 0]]);
    walker.push([[60_000, 0, 0], [60_500, 1, 0]]);
    expect(walker.step(250)).toMatchObject({ x: 0.5, moving: true });
    const long: TrailPoint[] = Array.from({ length: 8 }, (_, i) => [61_000 + i * 500, 2 + i, 0]);
    walker.push(long);
    walker.push([[65_000, 10, 0]]);
    const before = walker.step(1).x, after = walker.step(500).x;
    expect(after - before).toBeCloseTo(1.3, 1);
    for (let i = 0; i < 40; i++) walker.step(250);
    expect(walker.step(250)).toMatchObject({ x: 10, moving: false });
  });

  it("지도로 옮겨 가면 미끄러지지 않고 바로 나타난다", () => {
    const walker = createWalker([[0, 0, 0]]);
    walker.push([[250, 30, 0]]);
    expect(walker.step(125)).toMatchObject({ x: 0, moving: false });
    expect(walker.step(130)).toMatchObject({ x: 30, moving: false });
  });
});
