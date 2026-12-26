import { expect, it } from "vitest";
import { createPace, isSoftware, qualityFor, tooSoon } from "./quality";

it("그리는 시간에 맞춰 화질을 고른다", () => {
  expect([4, 11, 20, 60].map(qualityFor)).toEqual(["high", "high", "medium", "low"]);
});
it("계속 느릴 때만 알리고, 잠깐 멈칫한 것은 넘긴다", () => {
  const run = (gap: (i: number) => number, seconds: number) => { const pace = createPace(); let hits = 0; for (let t = 0, i = 0; t < seconds * 1000; i++) { t += gap(i); if (pace.slow(gap(i))) hits++; } return hits; };
  expect(run(() => 16.7, 20)).toBe(0);
  expect(run((i) => (i % 20 ? 16.7 : 200), 20)).toBe(0);
  expect(run(() => 45, 2)).toBe(0);
  expect(run(() => 45, 4)).toBeGreaterThan(0);
  expect(run(() => 400, 6)).toBeGreaterThan(0);
});
it("60, 75번 화면은 그대로 그리고, 144번 화면은 줄이며, 다른 창을 보면 더 줄인다", () => {
  const perSecond = (hz: number, focused: boolean) => { let last = 0, n = 0; for (let i = 1; i <= hz; i++) { const now = (i * 1000) / hz; if (tooSoon(now - last, focused)) continue; last = now; n++; } return n; };
  expect([60, 75, 144, 240].map((hz) => perSecond(hz, true))).toEqual([60, 75, 72, 80]);
  expect(perSecond(60, false)).toBe(30);
});
it("그래픽 가속이 꺼진 브라우저를 알아본다", () => {
  expect(isSoftware("ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)")).toBe(true);
  expect(isSoftware("ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11)")).toBe(true);
  expect(isSoftware("ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11)")).toBe(false);
});
