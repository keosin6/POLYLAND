import { expect, it } from "vitest";
import { startOfKstDay } from "./time";

it.each([
  ["2027-01-10T14:59:59Z", "2027-01-09T15:00:00.000Z"],
  ["2027-01-10T15:00:00Z", "2027-01-10T15:00:00.000Z"],
])("%s의 한국 날짜는 %s에 시작한다", (now, start) => {
  expect(startOfKstDay(new Date(now)).toISOString()).toBe(start);
});
