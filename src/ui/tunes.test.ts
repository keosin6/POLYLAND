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
  it("마디의 첫 음은 화음에 들어 있다", () => {
    bars.forEach((bar, i) => {
      const first = bar.find((c) => c !== "." && c !== "-");
      if (!first || tune === (TUNES.yard as Tune)) return;
      const { root, tones } = chordOf(chords[i]!), at = pitchOf(first) % 12;
      // 화음의 음이거나, 2도와 6도처럼 부드럽게 기대는 음이다.
      expect([...tones, 2, 5, 9].map((t) => (root + t) % 12), `${i + 1}번째 마디 ${first}`).toContain(at);
    });
  });
  it("음의 높이와 한꺼번에 나는 소리의 수가 지나치지 않다", () => {
    const beats = unfold(tune);
    expect(beats).toHaveLength(chords.length * tune.steps);
    for (const beat of beats) {
      expect(beat.length).toBeLessThanOrEqual(4);
      for (const { part, hz } of beat) if (part !== "drum") { expect(hz).toBeGreaterThan(60); expect(hz).toBeLessThan(1500); }
    }
  });
});

it("화면마다 어울리는 곡을 튼다", () => {
  expect(["/", "/arcade/2048", "/casino/inside", "/duel/ai/chess", "/yut/big", "/shop/inside", "/guide"].map(tuneFor)).toEqual(["plaza", "arcade", "casino", "yard", "yard", "inside", "inside"]);
  expect(["/login", "/welcome", "/admin"].map(tuneFor)).toEqual([null, null, null]);
});
