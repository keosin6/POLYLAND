/** 글자마다 색이 다른 점 그림 */
const COLORS: Readonly<Record<string, string>> = {
  k: "#231a2a", y: "#f0b95f", Y: "#ffe3a0", b: "#43639a", B: "#7e9fd0", w: "#f6ead6", r: "#c1483c", p: "#e79aa4", P: "#f6c4c4", n: "#6b4636", N: "#a5714c", g: "#5f8a4f", G: "#8fb56a", s: "#8d93ad", o: "#e08a3c", c: "#d9b98c",
};
type Colors = Readonly<Record<string, string>>;
/** 다른 그림(svg) 안에 그릴 때 쓴다. */
export const PixelDots = ({ rows, colors }: { rows: readonly string[]; colors?: Colors }) => <>{rows.flatMap((row, y) => [...row].map((c, x) => (c === "." ? null : <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={colors?.[c] ?? COLORS[c]} />)))}</>;

export function Pixels({ rows, size, flip = false, colors }: { rows: readonly string[]; size: number; flip?: boolean; colors?: Colors }) {
  const w = Math.max(...rows.map((r) => r.length)), h = rows.length;
  return <svg width={size} height={(size * h) / w} viewBox={`0 0 ${w} ${h}`} shapeRendering="crispEdges" aria-hidden="true" style={flip ? { transform: "scaleX(-1)" } : undefined}><PixelDots rows={rows} colors={colors} /></svg>;
}
