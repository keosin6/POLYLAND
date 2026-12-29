import { around, aura, blob, brush, curve, disc, fade, hoop, INK, line, petalAt, polar, seg, shade, slope, star, taper, TAU, trace, type Ctx, type P, type Painter } from "./paintbrush";

/** 신화 등급의 그림. 날개처럼 한쪽만 그린 것은 왼쪽 끝이 뿌리다. */
const { sin, cos, PI, pow, min, max, abs } = Math;

// ---- 여러 그림이 함께 쓰는 틀 ----
interface Quill { stops: readonly (readonly [number, string])[]; edge: string; shaft?: string; sharp?: boolean }
/** 깃 하나. 뿌리에서 끝으로 색이 번지고 깃가지가 보인다. */
const quill = (c: Ctx, [x, y]: P, deg: number, long: number, wide: number, q: Quill, bend = 0) => {
  c.save(); c.translate(x, y); c.rotate((deg * PI) / 180);
  const at = (k: number, side: number): P => [long * k, side * wide + bend * k * k];
  const shape: P[] = q.sharp ? [at(0, 0.3), at(0.25, 0.9), at(0.7, 0.8), at(1, 0), at(0.62, -0.9), at(0.2, -0.7)] : [at(0, 0.4), at(0.35, 1), at(0.78, 1), at(0.97, 0.5), at(1, 0), at(0.95, -0.6), at(0.72, -0.9), at(0.3, -0.8)];
  const outline = q.sharp ? shape : curve([...shape, shape[0]!], 40);
  trace(c, outline); c.fillStyle = slope(c, [0, 0], [long, 0], q.stops); c.fill();
  c.save(); trace(c, outline); c.clip(); c.globalAlpha = 0.35;
  for (let i = 1; i < 9; i++) for (const side of [-1, 1]) seg(c, at(i / 9, 0), at(i / 9 + 0.1, side), 0.6, i % 2 ? "#ffffff" : q.edge);
  c.restore();
  if (q.shaft) seg(c, at(0.04, 0), at(0.9, 0), 0.9, q.shaft);
  trace(c, outline); c.strokeStyle = q.edge; c.lineWidth = 0.9; c.stroke(); c.restore();
};
/** 날개뼈를 따라 깃을 여러 겹 포갠다. */
const plumed = (c: Ctx, arm: readonly P[], rows: readonly { n: number; from: number; to: number; long: (k: number) => number; wide: number; quill: Quill; start?: number }[]) => {
  const bone = curve(arm, 60);
  for (const row of rows) for (let i = 0; i < row.n; i++) { const k = i / (row.n - 1), [x, y] = bone[Math.round(((row.start ?? 0.04) + k * (0.96 - (row.start ?? 0.04))) * 60)]!; quill(c, [x, y], row.from + (row.to - row.from) * pow(k, 0.85), row.long(k), row.wide, row.quill, 3); }
};
/** 다섯 잎 벚꽃 */
const blossom = (c: Ctx, r: () => number, x: number, y: number, d: number, light = "#fff4f8", deep = "#f08cb0") => {
  c.save(); c.translate(x, y); c.rotate(r() * TAU);
  around(c, 5, () => { petalAt(c, d * 0.08, d, d * 0.62, slope(c, [0, 0], [0, -d], [[0, deep], [0.5, light], [1, light]]), shade(deep, -0.12)); c.globalAlpha = 0.6; seg(c, [0, -d * 0.2], [0, -d * 0.66], 0.4, deep); c.globalAlpha = 1; });
  around(c, 6, () => { seg(c, [0, 0], [0, -d * 0.42], 0.4, "#d85884"); disc(c, 0, -d * 0.44, max(0.4, d * 0.07), "#ffe08a"); }); disc(c, 0, 0, d * 0.13, "#ffd060");
  c.restore();
};
/** 겹겹이 말린 장미 한 송이 */
const rose = (c: Ctx, x: number, y: number, d: number, light: string, mid: string, deep: string, turn = 0) => {
  c.save(); c.translate(x, y); c.rotate(turn);
  for (let ring = 0; ring < 5; ring++) { const k = 1 - ring * 0.19, n = 6 - Math.floor(ring / 2); around(c, n, () => { const w = d * k * 0.72; blob(c, [[-w * 0.7, -d * k * 0.18], [-w * 0.62, -d * k * 0.78], [-w * 0.1, -d * k * 1.02], [w * 0.52, -d * k * 0.84], [w * 0.74, -d * k * 0.2]], slope(c, [0, -d * k], [0, 0], [[0, light], [0.22, mid], [1, deep]])); c.strokeStyle = shade(deep, -0.3); c.lineWidth = max(0.35, d * 0.02); c.stroke(); }, ring * 0.55); }
  line(c, Array.from({ length: 16 }, (_, i) => polar(i * 0.62, d * 0.2 * (1 - i / 18))), d * 0.07, light, taper);
  c.restore();
};
const leaf = (c: Ctx, x: number, y: number, deg: number, d: number, color: string) => { c.save(); c.translate(x, y); c.rotate((deg * PI) / 180); blob(c, [[0, 0], [d * 0.4, -d * 0.36], [d, 0], [d * 0.4, d * 0.34]], slope(c, [0, -d * 0.4], [0, d * 0.4], [[0, shade(color, 0.3)], [1, shade(color, -0.2)]])); seg(c, [0, 0], [d * 0.85, 0], 0.5, shade(color, -0.4)); c.restore(); };
const jewel = (c: Ctx, x: number, y: number, d: number, color: string, rim = "#f4cc70") => { disc(c, x, y, d * 1.35, rim); disc(c, x, y, d, fade(c, x - d * 0.3, y - d * 0.4, d * 1.4, [[0, "#ffffff"], [0.35, color], [1, shade(color, -0.45)]])); };

const SUN: Quill = { stops: [[0, "#8c1c34"], [0.34, "#d83c30"], [0.62, "#f8903c"], [0.86, "#ffd868"], [1, "#fff8d0"]], edge: "#6c1430", shaft: "#fff0b0" };
const AZURE: Quill = { stops: [[0, "#2850b8"], [0.45, "#38a0e8"], [0.8, "#90ecff"], [1, "#ffffff"]], edge: "#1c3488", shaft: "#e0ffff" };
const NIGHT: Quill = { stops: [[0, "#3c2c5c"], [0.5, "#6c4c98"], [0.85, "#a878d0"], [1, "#f0c8ff"]], edge: "#2c1c48", shaft: "#d0a8e8" };

export const MYTHIC_ART = {
  // ---- 달의 여제 ----
  "lunar-ring": (c, r) => {
    // 달의 차고 기움을 새긴 은빛 고리
    aura(c, 0, 0, 50, "#b8c4ff", 0.35);
    hoop(c, 42, 3.6, slope(c, [-40, -40], [40, 40], [[0, "#ffffff"], [0.4, "#c8d0f4"], [0.7, "#8088c8"], [1, "#e8ecff"]])); hoop(c, 44, 0.7, "#f4d488"); hoop(c, 40, 0.7, "#f4d488"); hoop(c, 31.6, 1.8, "#e4e8ff"); hoop(c, 30, 0.6, "#f4d488");
    around(c, 48, (i) => seg(c, [0, -32.8], [0, i % 4 ? -34 : -39.4], i % 4 ? 0.5 : 0.9, i % 4 ? "#c8d0f4" : "#f4d488"));
    around(c, 16, (i) => { c.beginPath(); c.arc(0, -35.6, 3, 0.3, PI - 0.3, true); c.strokeStyle = i % 2 ? "#ffffff" : "#a8b4ec"; c.lineWidth = 0.8; c.stroke(); });
    around(c, 8, (i) => { const lit = [0, 0.35, 0.7, 1.1, 2, 1.1, 0.7, 0.35][i]!; disc(c, 0, -42, 6.2, "#f4d488"); disc(c, 0, -42, 5.3, "#282c60"); c.save(); c.beginPath(); c.arc(0, -42, 4.8, 0, TAU); c.clip(); disc(c, 0, -42, 4.8, "#fffce8"); if (lit < 2) disc(c, (i < 4 ? -1 : 1) * lit * 5, -42, 5, "#282c60"); c.restore(); });
    around(c, 8, () => { trace(c, [[-1.6, -29.4], [0, -22.4], [1.6, -29.4]]); c.fillStyle = "#f4d488"; c.fill(); disc(c, 0, -20.8, 1.1, "#ffffff"); }, TAU / 16);
    for (let i = 0; i < 18; i++) { const [x, y] = polar(r() * TAU, 24 + r() * 6); star(c, x, y, 1 + r(), "#ffffff"); }
  },
  "empress-moon": (c, r) => {
    aura(c, 0, 0, 50, "#f0f0ff", 0.7); disc(c, 0, 0, 38, fade(c, -12, -13, 62, [[0, "#ffffff"], [0.45, "#f8f0dc"], [0.78, "#c4c4ec"], [1, "#8088cc"]]));
    c.save(); c.beginPath(); c.arc(0, 0, 38, 0, TAU); c.clip();
    for (let i = 0; i < 22; i++) { const [x, y] = polar(r() * TAU, pow(r(), 0.6) * 36), d = 3 + r() * 9; c.globalAlpha = 0.2; disc(c, x, y, d, fade(c, x, y, d, [[0, "#8c90cc"], [0.7, "#8c90cc"], [1, "#8c90cc00"]])); }
    // 달 속에 핀 계수나무
    c.globalAlpha = 0.55; line(c, [[8, 40], [6, 18], [-2, 2], [-14, -10]], 5, "#6c70b4", taper); line(c, [[5, 12], [14, 0], [22, -6]], 3, "#6c70b4", taper); for (const [x, y, d] of [[-15, -12, 9], [-4, -8, 8], [22, -8, 8], [10, -4, 7], [-22, -4, 6]] as const) for (let i = 0; i < 14; i++) disc(c, x + (r() - 0.5) * d * 2, y + (r() - 0.5) * d * 1.3, 1.6 + r() * 1.4, i % 3 ? "#7c80c0" : "#fff4c8");
    c.restore(); hoop(c, 38, 1.2, "#ffffff");
  },
  "moon-silk": (c, r) => {
    // 별이 수놓인 하늘 옷자락
    c.fillStyle = slope(c, [0, -34], [0, 34], [[0, "#fdfcff"], [0.2, "#d8dcfc"], [0.5, "#a4acf0"], [0.8, "#8478d0"], [1, "#54489c"]]); c.fillRect(-50, -34, 100, 68);
    for (let i = 0; i < 12; i++) { const y = -28 + i * 5; c.globalAlpha = 0.35; line(c, [[-50, y], [-20, y + sin(i) * 7], [16, y - cos(i) * 7], [50, y]], 2.6, i % 2 ? "#ffffff" : "#6c60b8", () => 1); } c.globalAlpha = 1;
    for (const y of [-31, 31]) { seg(c, [-50, y], [50, y], 4.4, "#f0cc78"); seg(c, [-50, y * 0.84], [50, y * 0.84], 1.4, "#fff0bc"); }
    for (let i = 0; i < 22; i++) { c.save(); c.translate(-46 + i * 4.3, (r() - 0.5) * 42); c.scale(0.4, 1); star(c, 0, 0, 3 + r() * 5, i % 3 ? "#ffffff" : "#ffe89c"); c.restore(); }
  },
  "moon-pearl": (c) => { aura(c, 0, 0, 50, "#c8d4ff", 0.8); disc(c, 0, 0, 27, fade(c, -8, -10, 42, [[0, "#ffffff"], [0.4, "#f0ecff"], [0.75, "#b0b4ec"], [1, "#6c70b8"]])); disc(c, -9, -10, 5, "#ffffff"); },
  // ---- 해의 봉황 ----
  "sun-wing": (c, r) => {
    c.translate(-6, 6); c.scale(0.86, 0.86);
    aura(c, -6, 0, 46, "#ff9040", 0.4);
    const arm: P[] = [[-45, 24], [-38, -2], [-20, -24], [4, -33]];
    plumed(c, arm, [
      { n: 13, from: 82, to: -26, long: (k) => 26 + 27 * sin(k * 2), wide: 4.6, quill: SUN },
      { n: 11, from: 78, to: -34, long: (k) => 17 + 16 * sin(k * 2), wide: 4, quill: { ...SUN, stops: [[0, "#a82434"], [0.5, "#f07034"], [1, "#ffd05c"]] } },
      { n: 9, from: 74, to: -40, long: (k) => 11 + 7 * sin(k * 2.2), wide: 3.4, quill: { ...SUN, stops: [[0, "#e0582c"], [0.6, "#ffc04c"], [1, "#fff4c0"]] } },
    ]);
    // 공작처럼 박힌 눈
    const bone = curve(arm, 60);
    for (let i = 0; i < 6; i++) { const k = 0.2 + i * 0.15, [x, y] = bone[Math.round(k * 60)]!, a = ((82 - 108 * pow(k, 0.85)) * PI) / 180, l = 24 + 24 * sin(k * 2), u = x + cos(a) * l * 0.88, v = y + sin(a) * l * 0.88; disc(c, u, v, 3.6, "#fff0a0"); disc(c, u, v, 2.6, "#2c98a8"); disc(c, u, v, 1.3, "#28305c"); }
    line(c, [[-47, 28], [-39, -3], [-20, -26], [6, -35]], 8, "#ffe08c", (k) => 0.5 + 0.5 * sin(k * PI)); line(c, [[-46, 24], [-38, -3], [-20, -25.6], [4, -34]], 2.4, "#fffbe0", () => 1); for (const [x, y] of [[-38, -3], [-29, -17], [-17, -27]] as const) jewel(c, x, y, 2.6, "#e83c4c");
    for (let i = 0; i < 14; i++) disc(c, -30 + r() * 70, -36 + r() * 60, 0.7 + r() * 0.8, "#fff4c0");
  },
  "sun-plume": (c, r) => {
    for (const side of [-1, 1]) for (let i = 0; i < 40; i++) { const x = -48 + i * 1.9, l = 12 + 12 * sin(min(1, i / 28) * PI * 0.8) + r() * 3; line(c, [[x, 0], [x + 4, side * l * 0.6], [x + 9, side * l]], 4, ["#d83c34", "#f08038", "#ffc850"][i % 3]!, taper); }
    seg(c, [-49, 0], [30, 0], 5, "#fff0b0"); c.save(); c.translate(31, 0); c.scale(0.5, 1); for (const [d, color] of [[32, "#e0482c"], [27, "#ffc848"], [20, "#38b0a8"], [13, "#2c4c98"], [6, "#fff0a0"]] as const) disc(c, 0, 0, d, color); c.restore();
  },
  "sun-crest": (c) => {
    aura(c, 0, 0, 50, "#ffb040", 0.8); around(c, 16, (i) => { trace(c, [[-3.6, -25], [0, i % 2 ? -38 : -48], [3.6, -25]]); c.fillStyle = slope(c, [0, -48], [0, -25], [[0, "#fff4b0"], [1, "#f08030"]]); c.fill(); });
    disc(c, 0, 0, 27, fade(c, -6, -8, 40, [[0, "#fffce0"], [0.5, "#ffd058"], [1, "#e06828"]])); hoop(c, 27, 1.6, "#a83820"); hoop(c, 22, 0.8, "#c85c28");
    // 해 속의 세 발 까마귀
    c.fillStyle = "#5c1c30"; blob(c, [[-14, 2], [-6, -6], [2, -9], [8, -14], [13, -11], [10, -7], [8, 0], [0, 7], [-9, 9], [-19, 13]], "#5c1c30"); for (const x of [-4, 0, 4]) seg(c, [x, 5], [x - 1, 15], 1.4, "#5c1c30"); for (const [x, y] of [[-10, -12], [-14, -7], [-5, -15]] as const) line(c, [[-2, -1], [x * 0.7, y * 0.7], [x, y]], 4, "#7c2c38", taper); disc(c, 9, -11, 0.9, "#ffe070");
  },
  firebird: (c, r) => {
    // 오른쪽으로 나는 불새. 날개는 따로 붙인다.
    aura(c, 0, 0, 48, "#58e0ff", 0.5);
    for (let i = 0; i < 16; i++) line(c, [[-10, 2], [-26 - r() * 6, 2 + (i - 8) * 0.8], [-46 + r() * 8, (i - 8) * 2.6]], 5, ["#2c68d0", "#40b8e8", "#c0fcff"][i % 3]!, taper);
    blob(c, [[-20, 2], [-8, -10], [10, -11], [20, -19], [30, -20], [34, -13], [27, -5], [18, 6], [4, 12], [-10, 10]], slope(c, [0, -18], [0, 12], [[0, "#e8ffff"], [0.5, "#58c8f0"], [1, "#2c5cc8"]]));
    for (let i = 0; i < 18; i++) { const x = -10 + r() * 28, y = -7 + r() * 14; c.beginPath(); c.arc(x, y, 2.4, 0.4, 2.7); c.strokeStyle = "#ffffff"; c.lineWidth = 0.8; c.stroke(); }
    for (const [x, y] of [[10, -36], [17, -40], [25, -38]] as const) { line(c, [[25, -18], [x + 6, y + 10], [x, y]], 3, "#a0f0ff", taper); disc(c, x, y, 2.4, "#ffe07c"); }
    trace(c, [[33, -16], [46, -11], [33, -10]]); c.fillStyle = "#ffd868"; c.fill(); disc(c, 28, -14, 2.1, INK); disc(c, 28.7, -14.6, 0.8, "#ffffff");
  },
  "blue-wing": (c) => { c.translate(-6, 5); c.scale(0.86, 0.86); plumed(c, [[-46, 28], [-36, 0], [-16, -20], [8, -28]], [{ n: 10, from: 84, to: -26, long: (k) => 26 + 24 * sin(k * 2), wide: 5, quill: AZURE }, { n: 8, from: 78, to: -34, long: (k) => 15 + 12 * sin(k * 2), wide: 4.6, quill: { ...AZURE, stops: [[0, "#48b0e8"], [1, "#ffffff"]] } }]); },
  "blue-flame": (c, r) => { for (const [n, tall, colors] of [[26, 34, ["#2c60d0", "#3c90e8"]], [20, 22, ["#58d0f4", "#90f0ff"]], [12, 11, ["#e8ffff", "#ffffff"]]] as const) for (let i = 0; i < n; i++) { const y = ((i + 0.5) / n - 0.5) * tall * 2; line(c, [[-49, y * 0.8], [-16, y], [18 - abs(y) * 0.6, y * 0.6], [48 - abs(y) * 1.3 - r() * 16, y * 0.2]], 6, colors[i % 2]!, taper); } },
  // ---- 심연의 용왕 ----
  "jelly-bell": (c, r) => {
    aura(c, 0, 0, 50, "#50d8e8", 0.6);
    const dome: P[] = [[-42, 16], [-44, -4], [-32, -28], [-12, -40], [12, -40], [32, -28], [44, -4], [42, 16], [28, 11], [14, 18], [0, 12], [-14, 18], [-28, 11]];
    blob(c, dome, fade(c, -8, -20, 66, [[0, "#f0ffff"], [0.28, "#94ecf4"], [0.6, "#4898e0"], [1, "#5840b0"]]));
    c.save(); trace(c, curve([...dome, dome[0]!], 130)); c.clip();
    for (let i = -5; i <= 5; i++) { c.globalAlpha = 0.6; line(c, [[i * 1.6, -38], [i * 5.6, -18], [i * 8, 16]], 1.7, i % 2 ? "#e0ffff" : "#3868c8", () => 1); }
    // 속에서 비치는 심장
    c.globalAlpha = 1; for (let i = 0; i < 4; i++) { c.save(); c.rotate((i - 1.5) * 0.34); aura(c, 0, -14, 12, "#ff90d0", 0.8); hoop(c, 5.4, 2.4, "#ffc8ec", 0, -14); c.restore(); }
    for (let i = 0; i < 30; i++) { const [x, y] = [(r() - 0.5) * 80, -34 + r() * 46]; disc(c, x, y, 0.8 + r() * 1.8, i % 3 ? "#e8ffff" : "#ffd0f0"); }
    c.restore(); for (let i = 0; i < 13; i++) { const x = -42 + i * 7; disc(c, x, 15 + (i % 2) * 3, 2.8, "#c8fcff"); disc(c, x, 15 + (i % 2) * 3, 1.3, "#f080c8"); }
    line(c, [[-28, -26], [-12, -36], [8, -37]], 4, "#ffffff", (k) => sin(k * PI));
  },
  "jelly-arm": (c, r) => {
    const top = (x: number) => 26 * (1 - (x + 50) / 130) + 5 * sin(x * 0.55), low = (x: number) => 26 * (1 - (x + 50) / 130) + 5 * cos(x * 0.6), xs = Array.from({ length: 51 }, (_, i) => -50 + i * 2);
    trace(c, [...xs.map((x): P => [x, -top(x)]), ...[...xs].reverse().map((x): P => [x, low(x)])]); c.fillStyle = slope(c, [-50, 0], [50, 0], [[0, "#7ce4f0"], [0.4, "#6ca0f0"], [0.75, "#a878e8"], [1, "#f8b0e0"]]); c.fill();
    for (const s of [-1, 1]) line(c, xs.filter((_, i) => i % 5 === 0).map((x): P => [x, s * top(x) * 0.6 + sin(x * 0.4) * 3]), 3, "#e8ffff", () => 1); for (let i = 0; i < 16; i++) { c.save(); c.translate(-46 + i * 6, (r() - 0.5) * 10); c.scale(0.4, 1); disc(c, 0, 0, 4, i % 2 ? "#ffffff" : "#ffb0dc"); c.restore(); }
  },
  "glow-fish": (c) => {
    const body: P[] = [[-46, 0], [-34, -11], [-12, -15], [10, -9], [22, -2.4], [22, 2.4], [10, 10], [-12, 15], [-34, 11]];
    blob(c, [[18, 0], [34, -20], [48, -24], [40, 0], [48, 24], [34, 20]], "#58e8e0"); blob(c, [[-16, -12], [-2, -27], [12, -22], [6, -9]], "#40a8e8"); blob(c, [[-14, 12], [-2, 24], [8, 20], [4, 9]], "#40a8e8");
    blob(c, body, slope(c, [0, -15], [0, 15], [[0, "#2c50a8"], [0.45, "#40b8e8"], [1, "#e8ffff"]])); line(c, [[-28, -2], [-6, -4], [20, 0]], 5, "#fff8a8"); disc(c, -34, -3, 3.6, "#ffffff"); disc(c, -35, -3, 2, INK);
  },
  // ---- 천 년 벚나무 ----
  "blossom-bough": (c, r) => {
    // 왼쪽 아래에서 뻗어 나온 벚나무 가지
    aura(c, 4, -6, 44, "#ff9cc0", 0.35);
    const bough: P[] = [[-48, 34], [-32, 14], [-10, 4], [14, -10], [38, -32]], twigs: P[][] = [[[-32, 14], [-34, -8], [-26, -30]], [[-10, 4], [-8, -18], [2, -38]], [[-14, 6], [6, 16], [24, 18]], [[14, -10], [30, -8], [45, -10]], [[6, 16], [14, 30], [26, 38]]];
    line(c, bough, 8, "#5c3040", (k) => 1 - k * 0.7); line(c, bough.map(([x, y]) => [x, y - 1.2] as const), 2.6, "#a86c68", taper); for (const t of twigs) line(c, t, 4, "#6c3c48", (k) => 1 - k * 0.6);
    const spots = [bough, ...twigs].flatMap((p) => curve(p, 14).slice(3)); 
    for (const [x, y] of spots) for (let i = 0; i < 2; i++) blossom(c, r, x + (r() - 0.5) * 13, y + (r() - 0.5) * 13, 3.4 + r() * 3, i ? "#ffffff" : "#ffd4e4", i ? "#f49cbc" : "#e05c90");
    for (const [x, y] of [[-28, -28], [3, -36], [36, -30], [24, 17], [43, -10], [-6, -8]] as const) blossom(c, r, x, y, 8.4, "#fffafc", "#f07ca8");
    for (let i = 0; i < 10; i++) { const x = -20 + r() * 60, y = -20 + r() * 50; leaf(c, x, y, r() * 360, 4, "#7cb868"); }
  },
  "great-blossom": (c, r) => {
    aura(c, 0, 0, 50, "#ff90b8", 0.6);
    for (const [long, wide, light, deep, turn] of [[46, 25, "#f89cbc", "#c83c74", 0], [37, 20, "#ffc4d8", "#e8648c", TAU / 10], [25, 13, "#fff0f6", "#f48cb0", 0]] as const) around(c, 5, () => { petalAt(c, 2, long, wide, slope(c, [0, 0], [0, -long], [[0, deep], [0.55, light], [1, shade(light, 0.35)]]), deep); trace(c, [[-3, -long - 3], [0, -long + 5], [3, -long - 3]]); c.globalCompositeOperation = "destination-out"; c.fill(); c.globalCompositeOperation = "source-over"; for (const k of [-0.3, 0, 0.3]) { c.globalAlpha = 0.5; seg(c, [0, -6], [k * wide, -long * 0.75], 0.7, deep); c.globalAlpha = 1; } }, turn);
    around(c, 20, (i) => { const l = 12 + r() * 6; seg(c, [0, 0], [0, -l], 0.8, "#d84c80"); disc(c, 0, -l, 1.7, i % 2 ? "#ffd860" : "#fff4b0"); }); disc(c, 0, 0, 4.4, "#ffe07c");
  },
  garland: (c, r) => {
    // 작은 점으로 찍혀도 색이 남게 잎은 줄이고 꽃잎을 크게 잇는다.
    line(c, [[-50, 0], [50, 0]], 26, "#e8648c", () => 1); const put = (x: number, y: number, draw: () => void) => { c.save(); c.translate(x, y); c.scale(0.34, 1); draw(); c.restore(); };
    for (let i = 0; i < 9; i++) put(-46 + i * 11.4, i % 2 ? 26 : -26, () => leaf(c, 0, 0, i % 2 ? 70 : -110, 22, "#7cc878")); for (let i = 0; i < 9; i++) put(-45 + i * 11.2, (i % 2 ? 6 : -6), () => blossom(c, r, 0, 0, 31, i % 2 ? "#fff0f6" : "#ffc0d6", i % 2 ? "#f07ca4" : "#d84880"));
  },
  // ---- 흑장미 군주 ----
  "rose-wing": (c, r) => {
    // 가시 돋친 뼈와 핏빛 막에 장미가 핀 날개
    aura(c, 0, 0, 48, "#d02850", 0.3);
    const elbow: P = [-10, -30], root: P = [-46, 26], tips: P[] = [[42, -42], [48, -14], [40, 12], [20, 32], [-8, 41]];
    for (let i = 0; i < tips.length; i++) { const a = tips[i]!, b = tips[i + 1] ?? root, sag: P = [(a[0] + b[0]) / 2 * 0.74 + elbow[0] * 0.26, (a[1] + b[1]) / 2 * 0.74 + elbow[1] * 0.26]; trace(c, [...curve([elbow, a], 6), ...curve([a, sag, b], 16), elbow]); c.fillStyle = fade(c, elbow[0], elbow[1], 88, [[0, "#f0486c"], [0.35, "#a81c48"], [0.7, "#501038"], [1, "#1c0c24"]]); c.fill(); }
    // 레이스처럼 뚫린 무늬
    for (let i = 0; i < tips.length - 1; i++) { const a = tips[i]!, b = tips[i + 1]!; for (const k of [0.45, 0.62, 0.78]) { const x = elbow[0] + ((a[0] + b[0]) / 2 - elbow[0]) * k, y = elbow[1] + ((a[1] + b[1]) / 2 - elbow[1]) * k; hoop(c, 1.4 + k * 2.4, 0.9, "#ff90a8", x, y); star(c, x, y, 1.6 + k * 1.6, "#ffd0d8"); } }
    for (const t of tips) { line(c, [elbow, [(elbow[0] + t[0]) / 2 + 2, (elbow[1] + t[1]) / 2 - 2], t], 4, "#20142c", (k) => 1 - k * 0.6); for (const k of [0.3, 0.55, 0.8]) { const x = elbow[0] + (t[0] - elbow[0]) * k, y = elbow[1] + (t[1] - elbow[1]) * k; trace(c, [[x - 1.6, y], [x + 1.6, y], [x + 1, y - 5]]); c.fillStyle = "#6c4c7c"; c.fill(); } }
    line(c, [root, [-38, -4], elbow], 8, "#20142c", () => 1); line(c, [root, [-38, -5], [elbow[0], elbow[1] - 1]], 2.4, "#8c68a0", () => 1); trace(c, [[-14, -31], [-10, -49], [-5, -30]]); c.fillStyle = "#e8c8d8"; c.fill();
    for (const [x, y, d] of [[-10, -29, 9], [-35, -4, 7], [-43, 18, 6]] as const) { leaf(c, x + d * 0.5, y + d * 0.5, 40, d, "#386848"); leaf(c, x - d * 0.4, y + d * 0.4, 140, d, "#2c5840"); rose(c, x, y, d, "#ff8098", "#d82850", "#580c30", r() * 6); }
  },
  "great-rose": (c) => { aura(c, 0, 0, 50, "#e02858", 0.6); around(c, 7, () => leaf(c, 0, -30, -90, 19, "#285840")); rose(c, 0, 0, 40, "#ff7c94", "#c81c48", "#48082c"); },
  raven: (c, r) => {
    for (let i = 0; i < 7; i++) quill(c, [-14, 2], 172 + i * 5, 26 + r() * 6, 3, NIGHT);
    blob(c, [[-20, 2], [-6, -9], [12, -12], [22, -19], [32, -18], [35, -10], [26, -2], [14, 8], [-4, 11]], slope(c, [0, -18], [0, 12], [[0, "#b898e8"], [0.5, "#6c4c98"], [1, "#3c2858"]])); trace(c, [[33, -15], [48, -8], [32, -8]]); c.fillStyle = "#f0c878"; c.fill(); disc(c, 27, -12, 2.8, "#ff4868"); disc(c, 27.6, -12.6, 1, "#ffffff");
  },
  "raven-wing": (c) => { c.translate(-6, 5); c.scale(0.86, 0.86); plumed(c, [[-46, 28], [-36, 0], [-16, -20], [8, -28]], [{ n: 11, from: 84, to: -26, long: (k) => 24 + 24 * sin(k * 2), wide: 4.6, quill: NIGHT }, { n: 9, from: 78, to: -34, long: (k) => 14 + 12 * sin(k * 2), wide: 4.4, quill: { ...NIGHT, stops: [[0, "#241a38"], [1, "#b888e0"]] } }]); },
  "thorn-vine": (c, r) => {
    line(c, [[-50, 0], [50, 0]], 20, "#5cb074", () => 1); line(c, [[-50, 5], [50, 5]], 8, "#2c6c4c", () => 1); const put = (x: number, y: number, draw: () => void) => { c.save(); c.translate(x, y); c.scale(0.32, 1); draw(); c.restore(); };
    for (let i = 0; i < 12; i++) put(-46 + i * 8.4, 0, () => { const k = i % 2 ? 1 : -1; trace(c, [[-9, k * 6], [9, k * 6], [4, k * 32]]); c.fillStyle = "#ffe0c8"; c.fill(); }); for (let i = 0; i < 6; i++) put(-42 + i * 17, 0, () => rose(c, 0, 0, 34, "#ff90a4", "#f02c58", "#8c1038", r() * 6));
  },
  // ---- 별의 인도자 ----
  "star-wing": (c, r) => {
    c.translate(-5, 7); c.scale(0.84, 0.84);
    // 은하를 유리처럼 깎아 만든 날개
    aura(c, -4, -4, 48, "#7090ff", 0.4);
    const glass = (a: string, b: string, d: string): Quill => ({ stops: [[0, a], [0.5, b], [1, d]], edge: "#d8ecff", sharp: true });
    plumed(c, [[-46, 22], [-38, -4], [-22, -22], [0, -30]], [
      { n: 10, from: 80, to: -40, long: (k) => 30 + 24 * sin(k * 2), wide: 5.4, quill: glass("#241c60", "#5440b8", "#8cf0ff") }, { n: 8, from: 74, to: -46, long: (k) => 19 + 15 * sin(k * 2), wide: 4.8, quill: glass("#342878", "#9058d8", "#ffb0ec") }, { n: 6, from: 68, to: -50, long: (k) => 11 + 7 * sin(k * 2), wide: 4, quill: glass("#5868d8", "#b8d0ff", "#ffffff") },
    ]);
    c.save(); c.globalCompositeOperation = "source-atop"; for (let i = 0; i < 70; i++) disc(c, -46 + r() * 94, -48 + r() * 92, 0.5 + pow(r(), 3) * 1.6, i % 4 ? "#ffffff" : "#ffe89c"); c.restore();
    // 별자리
    const s: P[] = [[-36, -4], [-20, -22], [-2, -14], [14, -34], [30, -24], [22, -2], [4, 12]]; for (let i = 1; i < s.length; i++) seg(c, s[i - 1]!, s[i]!, 0.9, "#fff4c0"); for (const [x, y] of s) { aura(c, x, y, 5, "#ffffff", 0.7); star(c, x, y, 4.6, "#fffbe0"); }
  },
  "star-compass": (c) => {
    aura(c, 0, 0, 50, "#80a0ff", 0.55); hoop(c, 43, 2.2, "#f0cc78"); hoop(c, 38, 0.8, "#d8e4ff"); around(c, 24, (i) => { if (i % 3) disc(c, 0, -40.5, 0.9, "#ffffff"); else star(c, 0, -43, 4.4, "#fff0b0"); });
    around(c, 8, (i) => { const l = i % 2 ? 25 : 41, w = i % 2 ? 5 : 7.4; for (const [side, color] of [[-1, i % 2 ? "#a8c0ff" : "#ffffff"], [1, i % 2 ? "#4c58b8" : "#6c88f0"]] as const) { trace(c, [[0, 0], [side * w, -w * 1.3], [0, -l]]); c.fillStyle = color; c.fill(); } }); jewel(c, 0, 0, 5.6, "#a070f8");
  },
  comet: (c, r) => { for (let i = 0; i < 46; i++) { const y = (r() - 0.5) * 46; c.globalAlpha = 0.5; line(c, [[-44, y * 0.7], [0, y], [48 - r() * 40, y * 0.5]], 5, ["#ffffff", "#8cd8ff", "#a890ff", "#ffb0e8"][i % 4]!, taper); } c.globalAlpha = 1; c.save(); c.translate(-41, 0); c.scale(0.3, 1); aura(c, 0, 0, 34, "#ffffff"); disc(c, 0, 0, 20, "#ffffff"); c.restore(); },
  "tiny-world": (c) => { aura(c, 0, 0, 48, "#90e0ff", 0.6); disc(c, 0, 0, 32, fade(c, -10, -12, 50, [[0, "#d8fff0"], [0.4, "#58c8c0"], [0.8, "#3058b0"], [1, "#202860"]])); c.save(); c.beginPath(); c.arc(0, 0, 32, 0, TAU); c.clip(); for (const p of [[[-26, -10], [-10, -20], [2, -10], [-8, 2], [-20, 4]], [[4, 8], [20, 2], [26, 14], [12, 24]], [[-14, 18], [-2, 20], [-6, 30]]] as const) blob(c, p, "#a8d870"); c.globalAlpha = 0.7; line(c, [[-34, -2], [0, -6], [34, 2]], 5, "#ffffff"); c.restore(); },
  "ember-world": (c, r) => { aura(c, 0, 0, 48, "#ffa0c8", 0.6); disc(c, 0, 0, 30, fade(c, -10, -12, 48, [[0, "#fff0d8"], [0.4, "#f8a878"], [0.8, "#c04c8c"], [1, "#4c2060"]])); c.save(); c.beginPath(); c.arc(0, 0, 30, 0, TAU); c.clip(); c.globalAlpha = 0.5; for (let i = 0; i < 7; i++) brush(c, r, [[-34, -24 + i * 8], [0, -20 + i * 8], [34, -24 + i * 8]], () => 4, i % 2 ? ["#fff0d8"] : ["#8c3078"], { hairs: 5, dry: 0.2 }); c.restore(); },
} satisfies Record<string, Painter>;
