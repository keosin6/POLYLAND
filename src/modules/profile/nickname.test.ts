import { expect, it } from "vitest";
import { checkNickname } from "./nickname";

it.each([["  순찰왕 ", "순찰왕"], ["Night_01", "Night_01"], ["순찰", "순찰"]])("%j을(를) 받는다", (raw, value) => {
  expect(checkNickname(raw)).toEqual({ ok: true, value });
});

it.each(["", "가", "열세글자가넘는아주긴이름이에요", "빈 칸", "<b>굵게</b>", "ㅋㅋ", "운영자", "운_영_자", "ADMIN", "순찰\u200b왕"])("%j을(를) 거부한다", (raw) => {
  expect(checkNickname(raw).ok).toBe(false);
});
