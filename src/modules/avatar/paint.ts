/** 배경 그림의 너비. 한 칸이 캐릭터의 점 하나다. */
export const BACKDROP_W = 64;
export type Rect = (color: string, x: number, y: number, w: number, h: number) => void;

/** 하늘을 몇 단계의 색 띠로 나누고 경계를 체크무늬로 섞는다. */
export function sky(rect: Rect, colors: readonly string[], height: number) {
  const band = height / colors.length;
  colors.forEach((color, i) => {
    const y = Math.round(i * band);
    rect(color, 0, y, BACKDROP_W, Math.ceil(band));
    if (i) for (let x = 0; x < BACKDROP_W; x += 2) { rect(color, x, y - 1, 1, 1); rect(colors[i - 1]!, x, y, 1, 1); }
  });
}
