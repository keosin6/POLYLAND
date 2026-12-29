import { describe, expect, it, vi } from "vitest";
import { createFootsteps } from "@/world/footsteps";
import { effects, music, readChoice } from "./audio";
import { sfx } from "./sound";
import { SOUNDS, stair, type Note } from "./sounds";

describe("효과음", () => {
  it.each(Object.entries(SOUNDS))("%s는 짧고 귀에 거슬리지 않는 범위에 있다", (_, notes) => {
    for (const [wave, from, to, at, length, gain] of notes as readonly Note[]) {
      for (const f of [from, to]) { expect(f).toBeGreaterThanOrEqual(30); expect(f).toBeLessThanOrEqual(5000); }
      expect(at).toBeGreaterThanOrEqual(0);
      expect(length).toBeGreaterThan(0.01);
      expect(at + length).toBeLessThanOrEqual(2.5);
      expect(gain).toBeGreaterThan(0);
      // 네모파와 톱니파는 같은 크기라도 훨씬 크게 들린다.
      expect(gain).toBeLessThanOrEqual(wave === "square" || wave === "sawtooth" ? 0.2 : 0.9);
    }
  });
  it("이어질수록 높아지고 두 옥타브 남짓에서 멈춘다", () => {
    const steps = Array.from({ length: 15 }, (_, n) => stair(n));
    expect(steps).toEqual([...steps].sort((a, b) => a - b));
    expect(stair(5)).toBe(2);
    expect(stair(99)).toBe(stair(14));
    expect(stair(-3)).toBe(1);
  });
  it("저장한 값이 이상하면 처음 값으로 돌아간다", () => {
    const first = effects.first;
    expect(first).toEqual({ on: true, volume: 50 });
    expect(music.first.volume).toBeLessThan(first.volume);
    expect(readChoice("off:35", first)).toEqual({ on: false, volume: 35 });
    for (const bad of [null, "", "on", "on:", "on:900", "on:-1", "maybe:50", "on:abc"]) expect(readChoice(bad, first)).toBe(first);
  });
  it("브라우저가 아니면 조용히 넘어간다", () => { expect(() => sfx("tap")).not.toThrow(); });
});

describe("발소리", () => {
  it("걸은 거리만큼 번갈아 나고, 서 있거나 옮겨 서면 나지 않는다", () => {
    const heard = vi.fn(), walk = createFootsteps(heard);
    walk(0, 0);
    for (let i = 0; i < 30; i++) walk(0, 0);
    walk(20, 20);
    expect(heard).not.toHaveBeenCalled();
    for (let i = 1; i <= 60; i++) walk(20 + i * 0.09, 20);
    expect(heard.mock.calls.length).toBeGreaterThanOrEqual(3);
    expect(heard.mock.calls.length).toBeLessThanOrEqual(4);
    expect(heard.mock.calls.slice(0, 3).map(([left]) => left)).toEqual([true, false, true]);
  });
});
