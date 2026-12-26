import { expect, it } from "vitest";
import { cleanName, comesFrom, nicknameCandidates } from "./nickname";

const first = (raw: string, count = 1) => {
  const all = nicknameCandidates(raw);
  return Array.from({ length: count }, () => all.next().value);
};

it.each([
  ["순찰왕", "순찰왕"], ["Night_01", "Night_01"], ["  순찰 왕!! ", "순찰왕"], ["🚓순찰🌙왕", "순찰왕"], ["[팀장] 김순찰", "팀장김순찰"],
  ["순찰\u200b왕", "순찰왕"], ["Ｐｏｌｉｃｅ", "Police"], ["순찰왕".normalize("NFD"), "순찰왕"], ["열두글자가넘는아주긴이름이에요", "열두글자가넘는아주긴이름"],
])("%j은(는) %j이(가) 된다", (raw, value) => {
  expect(first(raw)).toEqual([value]);
});

it.each(["🚓🌙", "", "가", "ㅋㅋ", "운영자", "운_영_자", "ADMIN", "관리자!", "탈퇴한 회원"])("%j은(는) 쓸 수 없어 조직원 번호를 받는다", (raw) => {
  expect(cleanName(raw)).toBeNull();
  expect(first(raw, 3)).toEqual(["조직원1", "조직원2", "조직원3"]);
});

it("겹치면 숫자를 붙이고, 12자를 넘으면 앞부분을 줄인다", () => {
  expect(first("순찰왕", 3)).toEqual(["순찰왕", "순찰왕2", "순찰왕3"]);
  const long = first("abcdefghijklmn", 120);
  expect([long[0], long[1], long[9], long[99]]).toEqual(["abcdefghijkl", "abcdefghijk2", "abcdefghij10", "abcdefghi100"]);
  expect(long.every((n) => n.length <= 12)).toBe(true);
});

it("닉네임이 그 이름에서 나온 것인지 안다", () => {
  for (const raw of ["순찰왕", "abcdefghijklmn", "대원7", "대원100", "🚓"]) for (const n of first(raw, 120)) expect(comesFrom(n, raw), `${raw} → ${n}`).toBe(true);
  for (const [nickname, raw] of [["순찰왕", "순찰"], ["순찰1", "순찰"], ["순찰02", "순찰"], ["다른이름", "순찰"], ["조직원", "🚓"]] as const) expect(comesFrom(nickname, raw), nickname).toBe(false);
});
