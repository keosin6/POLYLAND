/** 글자마다 색이 다른 점 그림 */
const COLORS: Readonly<Record<string, string>> = {
  k: "#231a2a", y: "#f0b95f", Y: "#ffe3a0", b: "#43639a", B: "#7e9fd0", w: "#f6ead6", r: "#c1483c", p: "#e79aa4", P: "#f6c4c4", n: "#6b4636", N: "#a5714c", g: "#5f8a4f", G: "#8fb56a", s: "#8d93ad", o: "#e08a3c", c: "#d9b98c",
};
export function Pixels({ rows, size, flip = false }: { rows: readonly string[]; size: number; flip?: boolean }) {
  const w = Math.max(...rows.map((r) => r.length)), h = rows.length;
  return (
    <svg width={size} height={(size * h) / w} viewBox={`0 0 ${w} ${h}`} shapeRendering="crispEdges" aria-hidden="true" style={flip ? { transform: "scaleX(-1)" } : undefined}>
      {rows.flatMap((row, y) => [...row].map((c, x) => (c === "." ? null : <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={COLORS[c]} />)))}
    </svg>
  );
}

/** 슬롯머신의 그림. quick.ts의 SYMBOLS 차례 */
export const SYMBOL_ART: readonly (readonly string[])[] = [
  ["......kk......", ".....kyyk.....", "kkk.kyYYyk.kkk", "kyykyYYYYykyyk", "kyyyyyyyyyyyyk", ".kyybbbbbbyyk.", ".kyybBwwBbyyk.", ".kyybwwwwbyyk.", ".kyybBwwBbyyk.", ".kyybbbbbbyyk.", "..kyyybbyyyk..", "...kyyyyyyk...", "....kkyykk....", "......kk......"],
  ["......kk......", ".....krbk.....", "....kkkkkk....", "...kBBkBBBk...", "..kBBwkBBwBk..", ".kkkkkkkkkkkk.", "kwwwwwwwwwwwwk", "kYwbbbbbbbbwrk", "kwwwwwwwwwwwwk", "kbbbbbbbbbbbbk", "kkkkkkkkkkkkkk", ".kssk....kssk.", ".kssk....kssk.", "..kk......kk.."],
  ["....kkkkkk....", "..kkpPPpppkk..", ".kpPpyppbppPk.", ".kpppppppppyk.", "kpbppkkkkpppPk", "kpppkk..kkpppk", "kPyppk..kppbpk", "kppppkkkkppppk", "kNpbppppppypNk", ".kNppyppbppNk.", ".kNNNppppNNNk.", "..kkNNNNNNkk..", "....kkkkkk....", ".............."],
  ["...s...s......", "....s...s.....", "...s...s......", ".kkkkkkkkkk...", ".kwwwwwwwwkkk.", ".kNnnnnnnNk.kk", ".kwwwwwwwwk..k", ".kwwrwwrwwk..k", ".kwrrrrrrwk.kk", ".kwwrrrrwwkkk.", ".kwwwrrwwwk...", "..kwwwwwwk....", ".kkkkkkkkkk...", ".ksssssssssk.."],
  ["..............", "..kkk.........", ".k...k........", "kk...kkkkkkkkk", "k.kkkyYYYYYYYk", "..kyyyyyyyyyyk", ".kyyyyyykkkkkk", ".kyykkyyyk....", ".kykkkkyyk....", ".kykkkkyyk....", ".kyykkyyyk....", "..kyyyyyk.....", "...kkkkk......", ".............."],
];

/** 경주하는 동물. quick.ts의 RACERS 차례이고 오른쪽을 본다. */
export const RACER_ART: readonly (readonly string[])[] = [
  ["........kk.kk.", ".......kwk.kwk", ".......kpkkpk.", "........kwwwk.", ".kkkkkkkwwwwwk", "kwwwwwwwwwkwpk", "kwwwwwwwwwwwk.", ".kwwwwwwwwkk..", "..kwk...kwk...", "..kk....kk...."],
  [".........k..k.", "kk.......kokok", ".ok......kooook".slice(0, 14), ".ok.kkkkkookok", ".kokooNooooook", "..kooNoooopok.", "...koooooookk.", "...kooooook...", "...kok..kok...", "...kk...kk...."],
  ["..............", ".k.....kkkkk..", "kck....kncccnk", "kck.kkkkncckcn", ".kckcccccccccn", "..kcccccccwwk.", "..kcccccccckk.", "..kcwwwwwck...", "..kck...kck...", "..kk....kk...."],
  ["........kkkk..", ".......kYYYYk.", ".......kYYkYk.", "k......kYYYYoo", "kk..kkkkYYYoo.", "kYkkYYYYYYYk..", "kYYYyyyyYYYk..", ".kYYYyyYYYk...", "..kkYYYYkk....", "....o..o......"],
  ["..............", "....kkkkk.....", "..kkgGGgGkk...", ".kgGgggGggGkkk", ".kGgGGgggGkGkG".replace(/G$/, "k"), "kgggGgGGgggkGG".replace(/G$/, "k"), "kkkkkkkkkkkkGk", ".kGGGGGGGGGGk.", ".kGk....kGk...", "..k......k...."],
];
export const CHEST_ART = ["............", "..kkkkkkkk..", ".kNNNNNNNNk.", "kNNNNNNNNNNk", "kNnnnnnnnnNk", "kkkkyYYykkkk", "kNNNyYYyNNNk", "kNNNyyyyNNNk", "kNNNNNNNNNNk", "knnnnnnnnnnk", "kkkkkkkkkkkk", "............"] as const;
export const GEM_ART = ["............", "....YY......", "...YyyY..Y..", "..kkkkkkkk..", ".kyYyYyYyyk.", "kyYBYyrYyYyk", "kkkkkkkkkkkk", "kNNNyYYyNNNk", "kNNNyyyyNNNk", "knnnnnnnnnnk", "kkkkkkkkkkkk", "............"] as const;
export const TRAP_ART = ["............", "k..k..k..k..", "ks.ks.ks.ks.", "kskkskkskks.", ".kwwwwwwwwk.", ".krrrrrrrrk.", ".krrrrrrrrk.", ".kwwwwwwwwk.", ".skkskkskksk", ".sk.sk.sk.sk", "..k..k..k..k", "............"] as const;
