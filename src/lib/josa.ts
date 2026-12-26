/** 받침에 맞는 조사를 붙인다. 예: withJosa("도넛", "을", "를") → "도넛을" */
export function withJosa(word: string, closed: string, open: string): string {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  return word + (code >= 0 && code < 11172 && code % 28 ? closed : open);
}
