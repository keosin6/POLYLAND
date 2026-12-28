/**
 * 도트 그림을 기기의 실제 픽셀에 맞춰 찍는다. 점 하나가 언제나 같은 수의 픽셀을 차지해야 흐리거나 굵기가 들쭉날쭉하지 않다.
 * 윈도우 배율 125%나 휴대폰처럼 화면 1px이 정수 개의 픽셀이 아닌 곳에서 차이가 크다.
 */

/** 너비 w점인 그림을 box픽셀 안에 그릴 때 점 하나의 크기. slack만큼은 넘쳐도 키운다. */
export const dotFor = (box: number, w: number, slack = 0.02) => Math.max(1, Math.floor(box / w + slack));

/**
 * 점 하나가 여러 픽셀이면 성기게 그린 뒤 정수배로 늘려도 똑같이 또렷하고 훨씬 가볍다. 몇 배로 늘릴지 정한다.
 * 빛처럼 점보다 잘게 움직이는 것을 위해 점 하나에 2칸은 남긴다. 자리가 나누어떨어지지 않으면 늘리지 않는다.
 */
export function stretchFor(dot: number, w: number, h: number): number {
  for (let k = Math.floor(dot / 2); k > 1; k--) if (dot % k === 0 && w % k === 0 && h % k === 0) return k;
  return 1;
}

/** 캔버스가 화면에서 차지하는 실제 픽셀 수가 정해지거나 바뀔 때마다 알려 준다. 돌려주는 함수를 부르면 그만둔다. */
export function watchPixels(canvas: HTMLCanvasElement, seen: (w: number, h: number) => void): () => void {
  let w = 0, h = 0;
  const observer = new ResizeObserver((entries) => {
    const entry = entries.at(-1)!, exact = entry.devicePixelContentBoxSize?.[0], { width, height } = entry.contentRect;
    // 브라우저가 알려 준 값은 반올림 차이만 믿는다. 배율을 빠뜨리는 환경이 있다.
    const near = (given: number | undefined, css: number) => { const want = css * devicePixelRatio; return given !== undefined && Math.abs(given - want) < 1.5 ? given : Math.round(want); };
    const nw = near(exact?.inlineSize, width), nh = near(exact?.blockSize, height);
    if (!nw || !nh || (nw === w && nh === h)) return;
    w = nw; h = nh;
    seen(w, h);
  });
  // 사파리는 실제 픽셀을 알려 주지 않아 배율로 셈한다.
  try { observer.observe(canvas, { box: "device-pixel-content-box" }); } catch { observer.observe(canvas); }
  return () => observer.disconnect();
}
