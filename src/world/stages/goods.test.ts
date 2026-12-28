import { describe, expect, it } from "vitest";
import { shelve } from "./goods";

const g = (width: number, height: number) => ({ width, height });
describe("진열장", () => {
  it("폭과 높이를 넘지 않게 여러 줄로 나눈다", () => {
    const rows = shelve([g(20, 20), g(20, 20), g(20, 20), g(20, 20), g(20, 20)], 65, 52);
    expect(rows.map((r) => r.length)).toEqual([2, 2]);
    expect(rows.every((r) => r.reduce((sum, o) => sum + o.width, 0) <= 65)).toBe(true);
  });
  it("너무 큰 물건은 빼고, 자리가 모자라면 더 많이 놓는 쪽을 고른다", () => {
    expect(shelve([g(200, 10), g(10, 200)], 65, 52)).toEqual([]);
    expect(shelve([g(60, 45), g(20, 18), g(20, 18)], 65, 52).flat()).toHaveLength(2);
  });
});
