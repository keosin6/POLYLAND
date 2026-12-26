const RESERVED = ["운영자", "관리자", "폴리랜드", "탈퇴한회원", "admin", "administrator", "moderator", "polyland"];
const MAX = 12;
/** 쓸 수 있는 글자가 모자라거나 운영에 쓰는 이름일 때 대신 쓰는 이름. 늘 뒤에 숫자가 붙는다. */
const FALLBACK = "조직원";

/** 디스코드 이름에서 닉네임으로 쓸 수 있는 부분만 남긴다. 남은 것을 쓸 수 없으면 null. */
export function cleanName(raw: string): string | null {
  const value = raw.normalize("NFKC").replace(/[^가-힣A-Za-z0-9_]/g, "").slice(0, MAX);
  return value.length < 2 || RESERVED.includes(value.toLowerCase().replaceAll("_", "")) ? null : value;
}

/** 이 이름으로 만들 수 있는 닉네임을 좋은 순서대로 낸다. 예: 순찰왕, 순찰왕2, 순찰왕3 */
export function* nicknameCandidates(raw: string): Generator<string, never> {
  const name = cleanName(raw);
  if (name) yield name;
  for (let n = name ? 2 : 1; ; n++) yield numbered(name ?? FALLBACK, n);
}

const numbered = (name: string, n: number) => name.slice(0, MAX - String(n).length) + n;

/** 지금 닉네임이 이 이름에서 나온 것인지. 겹쳐서 숫자가 붙은 것도 포함한다. */
export function comesFrom(nickname: string, raw: string): boolean {
  const name = cleanName(raw);
  if (nickname === name) return true;
  const digits = /\d*$/.exec(nickname)![0];
  for (let i = 0; i < digits.length; i++) {
    const n = Number(digits.slice(i));
    if (digits[i] !== "0" && n >= (name ? 2 : 1) && nickname === numbered(name ?? FALLBACK, n)) return true;
  }
  return false;
}
