/**
 * 화면에 보이는 작은 그림들을 한곳에서 차례로 그린다. 그림마다 따로 돌면 수십 개가 한 장면에 몰려 끊기므로,
 * 한 장면에 쓰는 시간을 정해 두고 다 못 그린 것은 다음 장면으로 미룬다. 느린 기기에서는 장면 수만 줄어든다.
 */
const BUDGET_MS = 6;
export interface Loop { /** 다시 그리는 간격(ms) */ every: number; draw(seconds: number): void }

const loops = new Map<Loop, number>(), jobs: (() => void)[] = [];
let raf = 0;
const wake = () => { if (!raf && (loops.size || jobs.length)) raf = requestAnimationFrame(tick); };

function tick(now: number) {
  raf = 0;
  const until = performance.now() + BUDGET_MS, left = () => performance.now() < until;
  // 아무리 바빠도 한 장면에 하나는 그린다.
  do jobs.shift()?.(); while (jobs.length && left());
  // 가장 오래 기다린 것부터 그려 어느 하나도 멈춰 있지 않게 한다.
  const due = [...loops].filter(([, at]) => at <= now).sort((a, b) => a[1] - b[1]);
  for (const [i, [loop]] of due.entries()) {
    if (i && !left()) break;
    if (!loops.delete(loop)) continue;
    // 방금 그린 것은 줄의 맨 뒤로 간다.
    loops.set(loop, now + loop.every);
    loop.draw(now / 1000);
  }
  wake();
}

/** 되풀이해 그린다. 돌려주는 함수를 부르면 멈춘다. */
export function play(loop: Loop): () => void {
  loops.set(loop, 0);
  wake();
  return () => { loops.delete(loop); };
}

/** 오래 걸리는 준비를 차례로 한다. first면 먼저 한다. */
export function queue(job: () => void, first = false) {
  if (first) jobs.unshift(job); else jobs.push(job);
  wake();
}
