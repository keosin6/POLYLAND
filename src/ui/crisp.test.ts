import { expect, it } from "vitest";
import { dotFor, stretchFor } from "./crisp";
import { ITEM_SCALE, VIEWS } from "./views";

it("점 하나는 언제나 실제 픽셀 정수 개다", () => {
  expect([144, 180, 207, 215.7, 216, 432].map((box) => dotFor(box, 72))).toEqual([2, 2, 2, 3, 3, 6]);
  expect(dotFor(30, 72)).toBe(1);
});
it("목록의 그림은 흔한 화면 배율에서 자리를 꽉 채운다", () => {
  const w = VIEWS.item[2], width = (device: number) => (device >= 1.2 && device <= 1.3 ? 172.8 : device >= 1.7 && device <= 1.8 ? 164.58 : w * ITEM_SCALE);
  for (const device of [1, 1.25, 1.5, 1.75, 2, 3]) { const box = Math.round(width(device) * device); expect(dotFor(box, w) * w).toBeCloseTo(box, 0); }
});
it("작은 그림은 정수배로만 늘린다", () => {
  expect([[6, 432, 432], [4, 288, 288], [3, 216, 216], [2, 144, 144], [6, 431, 432], [6, 432, 434], [5, 360, 360]].map(([d, w, h]) => stretchFor(d!, w!, h!))).toEqual([3, 2, 1, 1, 1, 2, 1]);
});
