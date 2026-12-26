import type { Roll } from "./cards";

/** 배수는 1에서 시작해 시간에 따라 점점 빨리 커진다. 2배까지 약 7초, 최고 20배까지 약 30초 걸린다. */
export const GROWTH = 0.1;
export const MAX_MULTIPLIER = 20;
/** 배수를 얼마에 받기로 하든 평균으로 97%를 돌려받는다. */
const RETURN = 0.97;
const SPAN = 1_000_000;

export interface CrashState { point: number; auto: number | null; /** 받은 배수. 꺼질 때까지 받지 못했으면 0 */ taken?: number }

export const floor2 = (n: number) => Math.floor(n * 100 + 1e-9) / 100;
export const multiplierAt = (ms: number) => Math.min(MAX_MULTIPLIER, Math.max(1, floor2(Math.exp((GROWTH * Math.max(0, ms)) / 1000))));
export const timeOf = (multiplier: number) => (Math.log(multiplier) / GROWTH) * 1000;

/** 풍등이 꺼질 배수. m배 이상 갈 확률이 0.97/m이다. */
export const rollCrash = (roll: Roll) => Math.min(MAX_MULTIPLIER, Math.max(1, floor2(RETURN / (1 - roll(SPAN) / SPAN))));

/** 지금 결과가 정해졌는지. takeNow는 이 순간에 받기를 눌렀다는 뜻이다. 아직이면 null, 정해졌으면 받은 배수(꺼졌으면 0). */
export function settleCrash({ point, auto }: CrashState, elapsed: number, takeNow: boolean): number | null {
  // 최고 배수까지 가면 저절로 받는다.
  const target = auto ?? MAX_MULTIPLIER;
  if (target <= point && elapsed >= timeOf(target)) return target;
  if (elapsed >= timeOf(point)) return 0;
  return takeNow ? multiplierAt(elapsed) : null;
}
/** 결과가 저절로 정해지는 때. */
export const crashEndsAt = ({ point, auto }: CrashState) => timeOf(Math.min(auto ?? MAX_MULTIPLIER, point));
