import { sfx } from "@/ui/sound";

/** 이만큼 걸을 때마다 발소리가 한 번 난다. 한 장면에 JUMP보다 멀리 가면 걸은 것이 아니라 옮겨 선 것이다. */
const STRIDE = 1.35, JUMP = 1;

/** 내 자리를 장면마다 알려 주면 걸음에 맞춰 발소리를 낸다. */
export function createFootsteps(step: (left: boolean) => void = (left) => sfx("step", { pitch: left ? 0.92 : 1.06 })) {
  let x: number | undefined, z = 0, walked = 0, left = false;
  return (nx: number, nz: number) => {
    const d = x === undefined ? 0 : Math.hypot(nx - x, nz - z);
    x = nx; z = nz;
    if (!d || d > JUMP) { walked = Math.min(walked, STRIDE / 2); return; }
    walked += d;
    if (walked < STRIDE) return;
    walked %= STRIDE;
    left = !left;
    step(left);
  };
}
