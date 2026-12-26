/** 걸어온 길의 한 점. t는 걸은 사람의 시계(ms). */
export type TrailPoint = readonly [t: number, x: number, z: number];

/** 길을 기록하는 간격과 한 번에 보내는 점의 최대 수. */
export const SAMPLE_MS = 500;
export const TRAIL_POINTS = 40;
const CATCH_UP_MS = 6000, JUMP = 3;

/** 내가 걸은 길을 모은다. 서 있는 동안에는 점이 늘지 않는다. */
export function createTrail() {
  const points: TrailPoint[] = [];
  let moving = false;
  return {
    add(t: number, x: number, z: number) {
      const last = points.at(-1);
      if (last && t - last[0] < SAMPLE_MS) return;
      const still = !!last && Math.hypot(last[1] - x, last[2] - z) < 0.02;
      if (still) { moving = false; return; }
      // 쉬었다가 걷기 시작하면 떠난 시각을 남겨, 쉰 시간만큼 느리게 걷는 것처럼 보이지 않게 한다.
      if (last && !moving && t - last[0] > SAMPLE_MS * 2) points.push([t - SAMPLE_MS, last[1], last[2]]);
      points.push([Math.round(t), Math.round(x * 100) / 100, Math.round(z * 100) / 100]);
      moving = true;
      if (points.length > TRAIL_POINTS) points.splice(0, points.length - TRAIL_POINTS);
    },
    get points(): readonly TrailPoint[] { return points; },
  };
}

/** 다른 사람이 걸은 길을 받아 걸은 속도 그대로 다시 걷는다. */
export function createWalker(first: readonly TrailPoint[]) {
  const start = first.at(-1)!;
  const queue: TrailPoint[] = [];
  let clock = start[0], x = start[1], z = start[2], from = start;
  let dx = 0, dz = 0, moving = false;
  return {
    push(points: readonly TrailPoint[]) {
      const last = (queue.at(-1) ?? from)[0];
      queue.push(...points.filter((p) => p[0] > last));
    },
    step(ms: number) {
      moving = false;
      const end = queue.at(-1);
      if (end) {
        clock = Math.max(clock, from[0]) + ms * (end[0] - clock > CATCH_UP_MS ? 2 : 1);
        while (queue.length && queue[0]![0] <= clock) from = queue.shift()!;
        const next = queue[0];
        [, x, z] = from;
        if (next) {
          const gapX = next[1] - from[1], gapZ = next[2] - from[2], far = Math.hypot(gapX, gapZ);
          // 지도로 옮겨 간 경우에는 미끄러지지 않고 바로 나타난다.
          if (far <= JUMP && far > 0.01) {
            const k = (clock - from[0]) / (next[0] - from[0]);
            x += gapX * k; z += gapZ * k; dx = gapX; dz = gapZ; moving = true;
          }
        } else clock = from[0];
      }
      return { x, z, dx, dz, moving };
    },
  };
}
