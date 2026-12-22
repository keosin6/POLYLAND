export interface Rng {
  /** 다음 호출에 넘길 상태. 게임 상태에 그대로 저장한다. */
  readonly state: number;
  /** 0 이상 1 미만 */
  readonly value: number;
}

/** 문자열 시드를 32비트 난수 상태로 바꾼다(FNV-1a). */
export function seedState(seed: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 0x01000193);
  return h >>> 0;
}

/** mulberry32 한 단계. 변경 가능한 객체 대신 상태를 값으로 다뤄 저장과 재현이 쉽다. */
export function nextRandom(state: number): Rng {
  const s = (state + 0x6d2b79f5) >>> 0;
  let t = Math.imul(s ^ (s >>> 15), s | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return { state: s, value: ((t ^ (t >>> 14)) >>> 0) / 4294967296 };
}

/** 연속으로 뽑는 도구. 텍스처 생성이나 초기 배치처럼 상태를 저장할 필요가 없을 때 쓴다. */
export function createRandom(seed: string) {
  let state = seedState(seed);
  const next = () => {
    const r = nextRandom(state);
    state = r.state;
    return r.value;
  };
  return { next, int: (maxExclusive: number) => Math.floor(next() * maxExclusive) };
}

/** 섞은 사본과 다음 난수 상태. */
export function shuffle<T>(items: readonly T[], rng: number): { items: T[]; rng: number } {
  const next = [...items];
  for (let i = next.length - 1; i > 0; i--) {
    const r = nextRandom(rng);
    rng = r.state;
    const j = Math.floor(r.value * (i + 1));
    [next[i], next[j]] = [next[j]!, next[i]!];
  }
  return { items: next, rng };
}
