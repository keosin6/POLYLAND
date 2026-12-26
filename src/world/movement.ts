import { reach } from "./map";

export interface Vec2 { x: number; z: number }
export interface Obstacle { x: number; z: number; w: number; d: number }

/** 지역과 길을 벗어났거나 장애물 안이면 true. */
export function blocked(x: number, z: number, obstacles: readonly Obstacle[]): boolean {
  if (reach(x, z) < 0) return true;
  return obstacles.some((o) => Math.abs(x - o.x) < o.w / 2 && Math.abs(z - o.z) < o.d / 2);
}

/** 한 걸음 이동한다. 막히면 벽을 따라 미끄러진다. */
export function stepToward(from: Vec2, wish: Vec2, distance: number, isBlocked: (x: number, z: number) => boolean): Vec2 {
  const length = Math.hypot(wish.x, wish.z);
  if (!length) return { ...from };
  const step = Math.min(distance, Math.max(length, 0.001));
  const dx = (wish.x / length) * step, dz = (wish.z / length) * step;
  const x = isBlocked(from.x + dx, from.z) ? from.x : from.x + dx;
  const z = isBlocked(x, from.z + dz) ? from.z : from.z + dz;
  return { x, z };
}
