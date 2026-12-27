import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { play, queue } from "./animator";

let now = 0, frame: ((t: number) => void) | null = null;
beforeEach(() => {
  now = 1000; frame = null;
  vi.stubGlobal("requestAnimationFrame", (f: (t: number) => void) => { frame = f; return 1; });
  vi.spyOn(performance, "now").mockImplementation(() => now);
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });
const next = () => { const f = frame; frame = null; now += 16; f?.(now); };

it("한 장면의 시간이 모자라면 나눠 그리고, 모두 고르게 차례가 온다", () => {
  const counts = Array.from({ length: 20 }, () => 0);
  const stops = counts.map((_, i) => play({ every: 80, draw: () => { counts[i]!++; now += 2; } }));
  for (let i = 0; i < 40; i++) next();
  expect(Math.min(...counts)).toBeGreaterThan(3);
  expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1);
  stops.forEach((stop) => stop());
  next();
  expect(frame).toBeNull();
});

it("준비는 넣은 차례대로 하고, 먼저 할 것은 앞에 선다", () => {
  const done: number[] = [];
  for (const i of [1, 2, 3]) queue(() => { done.push(i); now += 5; });
  queue(() => { done.push(0); now += 5; }, true);
  next();
  expect(done).toEqual([0, 1]);
  next();
  expect(done).toEqual([0, 1, 2, 3]);
});
