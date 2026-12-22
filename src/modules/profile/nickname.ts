const RESERVED = ["운영자", "관리자", "폴리랜드", "탈퇴한회원", "admin", "administrator", "moderator", "polyland"];

export type NicknameCheck = { ok: true; value: string } | { ok: false; message: string };

/** 입력을 저장할 모양으로 다듬고 규칙을 확인한다. 화면과 서버가 함께 쓴다. */
export function checkNickname(raw: string): NicknameCheck {
  const value = raw.normalize("NFC").trim();
  if (value.length < 2 || value.length > 12) return { ok: false, message: "닉네임은 2자에서 12자 사이로 정해 주세요." };
  if (!/^[가-힣A-Za-z0-9_]+$/.test(value)) return { ok: false, message: "한글, 영문, 숫자, 밑줄(_)만 쓸 수 있어요." };
  if (RESERVED.includes(value.toLowerCase().replaceAll("_", ""))) return { ok: false, message: "운영에 쓰는 이름이라 고를 수 없어요. 다른 이름을 정해 주세요." };
  return { ok: true, value };
}
