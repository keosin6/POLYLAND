/** 걸어온 길의 한 점. t는 걸은 사람의 시계(ms). */
export type TrailPoint = readonly [t: number, x: number, z: number];

/** 길을 기록하는 간격과 한 번에 보내는 점의 최대 수. */
export const SAMPLE_MS = 500;
export const TRAIL_POINTS = 40;
const FAR_BEHIND_MS = 6000, JUMP = 3;
/** 새 소식이 올 때마다 이만큼은 남겨 둔다. 소식이 조금 늦게 와도 멈칫거리지 않는다. */
const SPARE_MS = 350;
/** 밀린 만큼 따라잡을 때의 걸음 빠르기. 눈에 띄지 않을 만큼만 빠르다. */
const CATCH_UP = 1.3;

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
    /** from 뒤에 걸은 길과 지금 자리. 서 있으면 점 하나만 준다. */
    since(from: number, now: number, x: number, z: number): TrailPoint[] {
      const recent = points.filter((p, i) => p[0] >= from || i === points.length - 1), last = recent.at(-1);
      if (last && now > last[0] && Math.hypot(last[1] - x, last[2] - z) >= 0.02) recent.push([Math.round(now), Math.round(x * 100) / 100, Math.round(z * 100) / 100]);
      return recent.slice(-TRAIL_POINTS);
    },
  };
}

/** 다른 사람이 걸은 길을 받아 걸은 속도 그대로 다시 걷는다. */
export function createWalker(first: readonly TrailPoint[]) {
  const start = first.at(-1)!;
  const queue: TrailPoint[] = [];
  let clock = start[0], x = start[1], z = start[2], from = start;
  let dx = 0, dz = 0, moving = false, extra = 0;
  return {
    push(points: readonly TrailPoint[]) {
      const last = (queue.at(-1) ?? from)[0], fresh = points.filter((p) => p[0] > last);
      // 앞서 받은 길을 다 걷기도 전에 새 길이 왔으면 그만큼 밀려 있는 것이다.
      if (fresh.length) extra = Math.max(0, last - Math.max(clock, from[0]) - SPARE_MS);
      queue.push(...fresh);
    },
    step(ms: number) {
      moving = false;
      const end = queue.at(-1);
      if (end) {
        clock = Math.max(clock, from[0]);
        // 서 있던 시간은 따라 하지 않고 바로 다음 걸음으로 넘어간다.
        while (queue.length && Math.hypot(queue[0]![1] - from[1], queue[0]![2] - from[2]) <= 0.01) { from = queue.shift()!; clock = Math.max(clock, from[0]); }
        const rate = end[0] - clock > FAR_BEHIND_MS ? 2 : extra > 0 ? CATCH_UP : 1;
        extra = Math.max(0, extra - ms * (rate - 1));
        clock += ms * rate;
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
