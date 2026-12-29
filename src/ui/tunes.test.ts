import { describe, expect, it } from "vitest";
import { chordOf, pitchOf, stepOf, TUNES, tuneFor, unfold, type Tune } from "./tunes";

const words = (s: string) => s.trim().split(/\s+/);

describe.each(Object.entries(TUNES) as [string, Tune][])("배경음악 %s", (_, tune) => {
  const chords = words(tune.chords), bars = tune.melody.split("|").map(words);
  it("마디의 수와 칸의 수가 맞는다", () => {
    expect(bars).toHaveLength(chords.length);
    for (const bar of [...bars, words(tune.arp), words(tune.bass), words(tune.drums)]) expect(bar).toHaveLength(tune.steps);
    const seconds = chords.length * tune.steps * stepOf(tune);
    expect(seconds).toBeGreaterThan(20);
  });
  it("힘주는 박자의 가락은 그 마디 화음의 음이라 어긋나게 들리지 않는다", () => {
    bars.forEach((bar, i) => {
      const { root, tones } = chordOf(chords[i]!);
      for (const at of tune.steps === 8 ? [0, 4] : [0]) {
        const note = bar[at]!;
        if (note !== "." && note !== "-") expect(tones.map((t) => (root + t) % 12), `${i + 1}번째 마디 ${note}`).toContain(pitchOf(note) % 12);
      }
    });
  });
  it("밝은 화음으로 시작하고 같은 화음으로 끝난다", () => {
    expect(chords[0]).not.toContain("m");
    expect(chords.at(-1)).toBe(chords[0]);
  });
  it("음의 높이와 한꺼번에 나는 소리의 수가 지나치지 않다", () => {
    const beats = unfold(tune);
    expect(beats).toHaveLength(chords.length * tune.steps);
    for (const beat of beats) {
      expect(beat.length).toBeLessThanOrEqual(4);
      for (const { part, hz } of beat) if (part !== "drum") { expect(hz).toBeGreaterThan(60); expect(hz).toBeLessThan(1000); }
    }
  });
});

it("화면마다 어울리는 곡을 튼다", () => {
  expect(["/", "/arcade/2048", "/casino/inside", "/duel/ai/chess", "/yut/big", "/shop/inside", "/guide"].map(tuneFor)).toEqual(["plaza", "arcade", "casino", "yard", "yard", "inside", "inside"]);
  expect(["/login", "/welcome", "/admin"].map(tuneFor)).toEqual([null, null, null]);
});
