import type { Facing } from "./sprite";

/** 손의 자리. 몸이 들어가는 칸의 점 단위로, 가운데에서 떨어진 거리와 바닥에서의 높이다. */
const HAND = { front: 9, back: -9, side: 8 } as const, HEIGHT = 9;
/**
 * 손에서 본 자리(x는 바깥쪽, y는 위쪽)를 캐릭터 가운데 바닥에서 본 자리로 바꾼다.
 * tilt는 바깥으로 기울인 각도다. 뒤에서 보면 좌우가 바뀐다. 그림(held.ts)과 효과(effects.ts)가 함께 쓴다.
 */
export function handPoint(facing: Facing, left: boolean, tilt: number, x: number, y: number): readonly [x: number, y: number] {
  const a = (tilt * Math.PI) / 180, mirror = facing !== "side" && (facing === "back") !== left ? -1 : 1;
  const out = x * Math.cos(a) + y * Math.sin(a), up = y * Math.cos(a) - x * Math.sin(a);
  return [(facing === "side" ? HAND.side : HAND.front) * mirror + out * mirror, HEIGHT + up];
}
