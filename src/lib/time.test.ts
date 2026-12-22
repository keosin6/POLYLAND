import { expect, it } from "vitest";
import { kstDate, kstWeek, startOfKstDay, startOfKstMonth, startOfKstWeek } from "./time";

it.each([
  // 일요일 밤 11시 59분 59초와 월요일 0시 (한국 시간)
  ["2027-01-10T14:59:59Z", "2027-01-09T15:00:00.000Z", "2027-01-03T15:00:00.000Z"],
  ["2027-01-10T15:00:00Z", "2027-01-10T15:00:00.000Z", "2027-01-10T15:00:00.000Z"],
])("%s의 한국 날짜와 주가 시작하는 때", (now, day, week) => {
  expect(startOfKstDay(new Date(now)).toISOString()).toBe(day);
  expect(startOfKstWeek(new Date(now)).toISOString()).toBe(week);
});

it.each([
  ["2027-01-31T14:59:59Z", "2026-12-31T15:00:00.000Z"],
  ["2027-01-31T15:00:00Z", "2027-01-31T15:00:00.000Z"],
])("%s의 한국 달은 %s에 시작한다", (now, start) => {
  expect(startOfKstMonth(new Date(now)).toISOString()).toBe(start);
});

it.each([
  ["2027-01-03", "2026-W53"],
  ["2027-01-04", "2027-W01"],
  ["2026-12-31", "2026-W53"],
  ["2024-12-30", "2025-W01"],
])("%s은 %s", (day, week) => {
  const noon = new Date(`${day}T03:00:00Z`);
  expect(kstDate(noon)).toBe(day);
  expect(kstWeek(noon)).toBe(week);
});
