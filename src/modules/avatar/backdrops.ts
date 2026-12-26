import { createRandom } from "@/games/sdk/rng";

/** 프로필 배경. 캐릭터와 같은 크기의 점으로 그린다. 캐릭터는 가운데, 발은 FLOOR 높이에 선다. */
export const BACKDROP_W = 64;
export const BACKDROP_H = 56;
export const FLOOR = 50;

type Rect = (color: string, x: number, y: number, w: number, h: number) => void;

/** 하늘을 몇 단계의 색 띠로 나누고 경계를 체크무늬로 섞는다. */
function sky(rect: Rect, colors: readonly string[], height: number) {
  const band = height / colors.length;
  colors.forEach((color, i) => {
    const y = Math.round(i * band);
    rect(color, 0, y, BACKDROP_W, Math.ceil(band));
    if (i) for (let x = 0; x < BACKDROP_W; x += 2) { rect(color, x, y - 1, 1, 1); rect(colors[i - 1]!, x, y, 1, 1); }
  });
}

/** 배경을 고르지 않았을 때의 저녁 하늘. */
function evening(rect: Rect) {
  sky(rect, ["#4d4c7c", "#5c4e7a", "#705070", "#8d6066", "#a8745f"], 40);
  rect("#5b4550", 0, 40, BACKDROP_W, 16);
  rect("#6d525a", 0, 40, BACKDROP_W, 1);
  for (let i = 0; i < 9; i++) rect("#4d3a49", (i * 23) % 60, 43 + ((i * 5) % 12), 5, 1);
}

function harbor(rect: Rect) {
  sky(rect, ["#5a5688", "#856288", "#b8707c", "#dc8d6c", "#f2b872"], 32);
  rect("#ffe9b0", 42, 21, 10, 7);
  rect("#ffe9b0", 44, 20, 6, 9);
  rect("#4c5a82", 0, 31, BACKDROP_W, 13);
  for (const [x, y, w] of [[41, 32, 12], [43, 34, 8], [40, 36, 11], [44, 38, 6], [42, 40, 9]] as const) rect("#f2b872", x, y, w, 1);
  for (let i = 0; i < 12; i++) rect("#6d7aa0", (i * 17) % 58, 33 + ((i * 3) % 10), 4, 1);
  // 돛단배
  rect("#f6ead2", 9, 17, 1, 13);
  for (let i = 0; i < 10; i++) rect(i > 7 ? "#dcbfa2" : "#f6ead2", 10, 18 + i, 1 + Math.floor(i * 0.8), 1);
  for (let i = 0; i < 7; i++) rect("#e6c9ac", 8 - Math.floor(i * 0.7), 21 + i, 1 + Math.floor(i * 0.7), 1);
  rect("#7a4438", 2, 30, 17, 2);
  rect("#54303a", 4, 32, 13, 2);
  // 선착장
  rect("#8a5c48", 0, 44, BACKDROP_W, 12);
  rect("#b98262", 0, 44, BACKDROP_W, 1);
  for (let x = 6; x < BACKDROP_W; x += 9) rect("#5f3d3b", x, 45, 1, 11);
  for (const x of [3, 57]) { rect("#5f3d3b", x, 38, 4, 9); rect("#b98262", x, 38, 4, 1); }
}

function starHill(rect: Rect) {
  sky(rect, ["#1d2347", "#28305c", "#394277", "#535a92"], 44);
  const random = createRandom("star-hill");
  for (let i = 0; i < 46; i++) rect(random.int(4) ? "#aeb8e4" : "#fff4d0", random.int(64), random.int(36), 1, 1);
  for (const [x, y] of [[10, 9], [52, 15], [30, 5]] as const) { rect("#fff4d0", x - 1, y, 3, 1); rect("#fff4d0", x, y - 1, 1, 3); }
  for (let i = 0; i < 8; i++) rect(i < 3 ? "#fff4d0" : "#8d97cc", 55 - i, 4 + Math.floor(i / 2), 1, 1);
  rect("#fbe6a4", 44, 8, 5, 7);
  rect("#fbe6a4", 43, 9, 5, 5);
  rect("#28305c", 46, 8, 4, 5);
  for (let x = 0; x < BACKDROP_W; x++) {
    const far = Math.round(35 + 3 * Math.sin(x / 7)), near = Math.round(43 - 3 * Math.sin((x + 8) / 21));
    rect("#34456a", x, far, 1, 21);
    rect("#4a6a5e", x, near, 1, 1);
    rect("#35504f", x, near + 1, 1, 14);
  }
  for (let i = 0; i < 16; i++) rect(i % 4 ? "#4a6a5e" : "#f0b95f", (i * 13) % 64, 46 + ((i * 7) % 9), 1, 1);
}

function lanternAlley(rect: Rect) {
  sky(rect, ["#28284e", "#3b3260", "#54406c"], 30);
  for (const [x, w, h, wall, roof] of [[0, 20, 28, "#7d4e4c", "#4c3a58"], [44, 20, 31, "#8a5c4e", "#543c5c"]] as const) {
    rect(wall, x, 46 - h, w, h);
    for (let y = 46 - h + 3; y < 46; y += 4) for (let i = (y % 8 < 4 ? 0 : 3); i < w; i += 6) rect("#663f46", x + i, y, 3, 1);
    rect(roof, x ? x - 2 : 0, 42 - h, w + 2, 4);
    rect("#6d527a", x ? x - 2 : 0, 42 - h, w + 2, 1);
    for (const wx of [x + 4, x + 12]) { rect("#4a2f3c", wx - 1, 52 - h, 6, 8); rect("#ffd98b", wx, 53 - h, 4, 6); rect("#c98a55", wx + 1, 53 - h, 1, 6); }
  }
  rect("#463a5e", 20, 26, 24, 20);
  rect("#5b4a70", 27, 20, 10, 26);
  rect("#ffd98b", 30, 27, 4, 5);
  // 골목을 가로지르는 등
  for (let x = 0; x < BACKDROP_W; x++) rect("#1f1d38", x, 9 + Math.round(5 * Math.sin((x / 63) * Math.PI)), 1, 1);
  for (const [x, c] of [[8, "#e8785a"], [20, "#f0b95f"], [32, "#fff0c0"], [44, "#f0b95f"], [56, "#e8785a"]] as const) {
    const y = 10 + Math.round(5 * Math.sin((x / 63) * Math.PI));
    rect("#1f1d38", x - 1, y, 3, 1);
    rect(c, x - 2, y + 1, 5, 4);
    rect("#fff6d6", x - 1, y + 2, 2, 2);
    rect("#1f1d38", x - 1, y + 5, 3, 1);
  }
  rect("#6a5464", 0, 46, BACKDROP_W, 10);
  rect("#c98a55", 14, 46, 36, 1);
  for (let y = 47; y < 56; y += 3) for (let x = y % 2 ? 0 : 4; x < 64; x += 8) rect(x > 16 && x < 44 ? "#94705f" : "#7d6270", x, y, 6, 2);
}

/** 시계탑 꼭대기에서 내려다본 새벽 마을 */
function clockTower(rect: Rect) {
  sky(rect, ["#3d4478", "#665a8c", "#a06e8c", "#dd947c", "#f6c98c"], 36);
  for (const [x, y, w] of [[4, 8, 12], [8, 6, 7], [44, 12, 14], [48, 10, 8]] as const) rect("#e0a6a0", x, y, w, 2);
  const random = createRandom("rooftops");
  for (let row = 0; row < 3; row++) for (let x = -3 + row * 2; x < BACKDROP_W; x += 9) {
    const y = 31 + row * 5 + random.int(3);
    rect(["#7a5670", "#65496a", "#513e60"][row]!, x, y, 8, 14);
    rect(["#94647a", "#7c5674", "#654a6c"][row]!, x + 1, y - 1, 6, 1);
    if (random.int(2)) rect("#ffd98b", x + 3, y + 3, 2, 2);
  }
  // 난간과 뒤편의 큰 시계
  for (let y = -14; y <= 14; y++) {
    const half = Math.floor(Math.sqrt(210 - y * y));
    rect("#5b4550", 32 - half - 1, 18 + y, half * 2 + 2, 1);
    const inner = Math.floor(Math.sqrt(Math.max(0, 156 - y * y)));
    if (inner) rect(y < -4 ? "#fbe9c2" : "#f3d9a4", 32 - inner, 18 + y, inner * 2, 1);
  }
  for (const [x, y] of [[31, 7], [31, 27], [21, 17], [41, 17], [24, 10], [38, 10], [24, 25], [38, 25]] as const) rect("#8a5c48", x, y, 2, 2);
  rect("#4a2f3f", 31, 10, 2, 9);
  rect("#4a2f3f", 32, 17, 7, 2);
  rect("#a08f8a", 0, 46, BACKDROP_W, 10);
  rect("#c9b8a6", 0, 46, BACKDROP_W, 1);
  for (let y = 49; y < 56; y += 4) for (let x = y % 8 === 1 ? 0 : 5; x < BACKDROP_W; x += 11) rect("#86766f", x, y, 10, 1);
}

/** 벚꽃이 흩날리는 밤의 누각 */
function cherryPavilion(rect: Rect) {
  sky(rect, ["#252a54", "#3a3568", "#604878", "#95607f", "#cf8c86"], 46);
  for (let y = -7; y <= 7; y++) { const half = Math.floor(Math.sqrt(56 - y * y)); rect(y < -2 ? "#fff3cc" : "#f8dfa4", 46 - half, 12 + y, half * 2, 1); }
  for (const [x, y, w] of [[43, 9, 3], [48, 14, 4], [42, 15, 2]] as const) rect("#ecca8c", x, y, w, 1);
  // 기와지붕과 등불 켠 누각
  for (const [y, half, height] of [[17, 12, 5], [28, 18, 6]] as const) {
    for (let i = 0; i < height; i++) rect(i ? (i % 2 ? "#2f3c5c" : "#3d4d70") : "#6d7ea4", 20 - half + (height - i) - 2, y + i, (half - height + i + 2) * 2, 1);
    rect("#6d7ea4", 20 - half - 1, y + height - 2, 3, 1); rect("#6d7ea4", 18 + half, y + height - 2, 3, 1);
    rect("#c8505a", 20 - half + 3, y + height, half * 2 - 6, 2); rect("#5fae92", 20 - half + 3, y + height + 1, half * 2 - 6, 1);
  }
  rect("#8c3440", 11, 24, 18, 4); for (const x of [13, 18, 23]) { rect("#ffd98b", x, 25, 4, 3); rect("#fff3cc", x + 1, 25, 1, 2); }
  rect("#6a2c3c", 7, 36, 27, 10); for (const x of [9, 16, 23]) { rect("#ffcf7c", x, 38, 6, 8); rect("#c98a4a", x + 2, 38, 1, 8); rect("#c98a4a", x, 41, 6, 1); }
  for (const x of [7, 15, 22, 32]) rect("#b8404c", x, 36, 1, 10);
  // 벚나무
  const random = createRandom("cherry");
  for (let i = 0; i < 9; i++) rect("#3a2438", 62 - Math.floor(i * 1.1), 22 + i, 3, 1);
  rect("#3a2438", 60, 24, 4, 24);
  for (let i = 0; i < 54; i++) { const x = 44 + random.int(20), y = 15 + random.int(15) + Math.max(0, 50 - x); rect(["#b85f86", "#dd8aa6", "#f3b4c4", "#fbdcdf"][random.int(4)]!, x, y, 3, 2); }
  rect("#4c3a58", 0, 46, BACKDROP_W, 10); rect("#7d5a74", 0, 46, BACKDROP_W, 1);
  for (let i = 0; i < 40; i++) rect(i % 3 ? "#e8a0b4" : "#fbdcdf", random.int(64), i < 14 ? random.int(44) : 46 + random.int(10), 1, 1);
}

/** 색유리 창이 있는 대연회장 */
function throneHall(rect: Rect) {
  rect("#33294a", 0, 0, BACKDROP_W, BACKDROP_H);
  for (let y = 0; y < 46; y += 5) for (let x = y % 2 ? 0 : 5; x < BACKDROP_W; x += 11) rect("#3d3258", x, y, 9, 4);
  // 가운데 둥근 창
  for (let y = 0; y < 34; y++) { const half = y < 9 ? Math.floor(Math.sqrt(81 - (9 - y) * (9 - y))) : 9; if (half) { rect("#1d1730", 32 - half - 1, 3 + y, half * 2 + 2, 1); rect(["#6fa8d0", "#8fc4dc", "#e9b0a0", "#f2cc84", "#d9707c"][Math.floor(y / 7)]!, 32 - half, 3 + y, half * 2, 1); } }
  for (let y = 4; y < 37; y += 6) rect("#1d1730", 23, y + 2, 18, 1); for (const x of [28, 32, 36]) rect("#1d1730", x, 4, 1, 33);
  for (const [x, y] of [[30, 9], [33, 9], [30, 13], [33, 13]] as const) rect("#fff0c0", x, y, 2, 3);
  for (const x of [2, 12, 48, 58]) { rect("#8d7a98", x, 0, 5, 46); rect("#b7a4b8", x, 0, 1, 46); rect("#65547a", x + 4, 0, 1, 46); rect("#e0b45c", x - 1, 4, 7, 2); rect("#a87838", x - 1, 43, 7, 3); }
  for (const x of [8, 54]) { rect("#a8344a", x, 6, 3, 24); rect("#cf5566", x, 6, 1, 24); rect("#e0b45c", x, 29, 3, 1); rect("#a8344a", x + 1, 30, 1, 2); }
  // 샹들리에와 붉은 융단
  rect("#e0b45c", 32, 0, 1, 3); rect("#e0b45c", 24, 3, 17, 1); for (const x of [24, 28, 32, 36, 40]) { rect("#fff3cc", x, 1, 1, 2); }
  rect("#5a4868", 0, 46, BACKDROP_W, 10); for (let x = 0; x < BACKDROP_W; x += 8) rect("#6b5878", x, 46 + (x % 16 ? 5 : 0), 8, 5);
  for (let y = 46; y < 56; y++) { const half = 11 + Math.floor((y - 46) / 2); rect("#a8344a", 32 - half, y, half * 2, 1); rect("#e0b45c", 32 - half, y, 1, 1); rect("#e0b45c", 31 + half, y, 1, 1); }
}

/** 북쪽 하늘의 빛 커튼과 눈 덮인 숲 */
function auroraField(rect: Rect) {
  sky(rect, ["#141c3c", "#1c2a50", "#294064", "#3f5c7c"], 42);
  const random = createRandom("aurora");
  for (let i = 0; i < 34; i++) rect(random.int(3) ? "#9fb0dc" : "#fbf6e0", random.int(64), random.int(30), 1, 1);
  for (const [base, height, colors, phase] of [[21, 16, ["#6fd0b0", "#4aa89c", "#357c88", "#2a5a78"], 0], [15, 12, ["#b48fd8", "#8468b4", "#5a4c90", "#3a3a70"], 2.4]] as const)
    for (let x = 0; x < BACKDROP_W; x++) { const y = base + Math.round(4 * Math.sin(x / 8 + phase) + 2 * Math.sin(x / 3.4)), h = height - ((x * 7) % 5); for (let i = 0; i < h; i++) if (((x + i) & 1) === 0 || i < h / 2) rect(colors[Math.min(3, Math.floor((i / h) * 4))]!, x, y - i, 1, 1); }
  for (let x = 0; x < BACKDROP_W; x++) { const y = 33 - Math.round(5 * Math.abs(Math.sin(x / 11 + 0.6))); rect("#55708f", x, y, 1, 20); rect("#c4d8e8", x, y, 1, 2); }
  for (const [x, y, h] of [[4, 24, 20], [12, 29, 15], [56, 22, 22], [48, 30, 14], [62, 30, 14]] as const) for (let i = 0; i < h; i++) { const half = Math.floor(((i % 6) + i / 2.4) / 2.2); rect(i % 6 < 2 ? "#e6f0f6" : "#2c4a5c", x - half, y + i, half * 2 + 1, 1); }
  rect("#dfeaf3", 0, 44, BACKDROP_W, 12); rect("#f8fbfc", 0, 44, BACKDROP_W, 1); for (let i = 0; i < 20; i++) rect(i % 2 ? "#b9cde0" : "#f8fbfc", random.int(60), 46 + random.int(10), 4, 1);
}

/** 풍차가 도는 꽃 언덕 */
function flowerHill(rect: Rect) {
  sky(rect, ["#7fa8cc", "#9fc0d4", "#c9d3cc", "#f0dcb4"], 34);
  for (const [x, y, w] of [[4, 8, 14], [7, 6, 8], [40, 5, 16], [45, 3, 8], [22, 14, 10]] as const) { rect("#fbf2e2", x, y, w, 2); rect("#dfd3d0", x + 1, y + 2, w - 2, 1); }
  for (let x = 0; x < BACKDROP_W; x++) { const y = 31 - Math.round(4 * Math.sin((x + 6) / 16)); rect("#8fae78", x, y, 1, 20); rect("#a9c488", x, y, 1, 1); }
  // 풍차
  for (let i = 0; i < 16; i++) { const half = 3 + Math.floor(i / 5); rect("#f3e4c8", 13 - half, 16 + i, half * 2, 1); rect("#cdb49c", 12 + half, 16 + i, 1, 1); }
  for (let i = 0; i < 5; i++) rect("#b0585a", 13 - i, 11 + i, i * 2, 1); rect("#6b4433", 11, 27, 4, 5); rect("#6b8fb0", 12, 21, 2, 3);
  for (let i = 1; i < 11; i++) for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const) { rect("#7a5544", 13 + dx * i, 17 + dy * i, 1, 1); if (i > 2) rect("#fbf4e4", 13 + dx * i + (dy > 0 ? dx : -dx), 17 + dy * i, 2, 1); }
  for (let x = 0; x < BACKDROP_W; x++) { const y = 40 + Math.round(2 * Math.sin(x / 10)); rect("#5f8f5c", x, y, 1, 18); rect("#7fac68", x, y, 1, 1); }
  const random = createRandom("meadow"), petals = ["#d9667c", "#f3b4c0", "#f6d06a", "#fbf4e8", "#a98ad0", "#e8845a"];
  for (let i = 0; i < 90; i++) { const x = random.int(63), y = 41 + random.int(14), c = petals[random.int(6)]!; if (y > 48 && i % 2) { rect(c, x, y, 3, 1); rect(c, x + 1, y - 1, 1, 3); rect("#fff0b0", x + 1, y, 1, 1); } else rect(c, x, y, 1, 1); }
}

/** 구름 위에 뜬 섬 */
function skyIsles(rect: Rect) {
  sky(rect, ["#5a78b8", "#7f9ccc", "#abbedc", "#dcc8d0", "#f6d4b4"], 48);
  for (let y = -5; y <= 5; y++) { const half = Math.floor(Math.sqrt(29 - y * y)); rect("#fff3d0", 33 - half, 15 + y, half * 2, 1); }
  for (const [cx, y, half] of [[10, 20, 9], [54, 14, 8], [50, 34, 6]] as const) {
    for (let i = 0; i < half + 3; i++) { const h = Math.max(1, Math.round(half * (1 - i / (half + 3)))); rect(i % 3 === 1 ? "#75607c" : "#8d748c", cx - h, y + i, h * 2, 1); rect("#ac92a0", cx - h, y + i, 1, 1); }
    rect("#6fa070", cx - half, y - 1, half * 2, 2); rect("#97c088", cx - half, y - 2, half * 2, 1);
  }
  rect("#f3e6d4", 7, 8, 5, 10); rect("#cdb8b8", 11, 8, 1, 10); for (let i = 0; i < 4; i++) rect("#a85a6a", 9 - i, 4 + i, i * 2 + 1, 1); rect("#ffd98b", 9, 12, 1, 3);
  for (const [x, y] of [[4, 14], [15, 15], [50, 8], [57, 7]] as const) { rect("#4f7f60", x - 1, y - 2, 4, 5); rect("#78a878", x, y - 3, 2, 2); }
  for (let i = 0; i < 24; i++) rect(i % 3 ? "#e4f0f8" : "#ffffff", 47 + (i % 2), 15 + i, 1, 1);
  for (const [x, y, w] of [[0, 40, 22], [6, 38, 12], [40, 41, 24], [46, 39, 12], [20, 43, 26], [26, 41, 12]] as const) { rect("#fbf3f0", x, y, w, 4); rect("#ffffff", x + 2, y, w - 4, 1); }
  rect("#f0e2e6", 0, 46, BACKDROP_W, 10); rect("#ffffff", 0, 46, BACKDROP_W, 1); for (let i = 0; i < 16; i++) rect(i % 2 ? "#dcc8d8" : "#ffffff", (i * 19) % 58, 48 + ((i * 3) % 8), 7, 1);
}

/** 별과 달이 비치는 밤바다 신전 */
function moonTemple(rect: Rect) {
  sky(rect, ["#1c2350", "#2a3470", "#454a8c", "#6c62a4", "#a884b4"], 40);
  const random = createRandom("temple"); for (let i = 0; i < 46; i++) rect(i % 4 ? "#a8b4e8" : "#fff4d0", random.int(63), random.int(34), 1, 1);
  for (let y = -10; y <= 10; y++) { const half = Math.floor(Math.sqrt(105 - y * y)); rect("#6a6cb0", 32 - half - 1, 15 + y, half * 2 + 2, 1); rect("#fbf0d0", 32 - half, 15 + y, half * 2, 1); } for (const [x, y, w] of [[27, 11, 4], [34, 16, 5], [29, 20, 3]] as const) rect("#e8d4b4", x, y, w, 2);
  rect("#2c3c7c", 0, 38, BACKDROP_W, 20); for (let y = 39; y < 56; y += 2) { const w = 3 + (y - 38); rect("#f0dcc0", 32 - w / 2, y, w, 1); rect("#4c5ca4", (y * 7) % 20, y, 9, 1); rect("#4c5ca4", 42 + ((y * 5) % 12), y, 8, 1); }
  for (const x of [2, 12, 48, 58]) { rect("#8a84b8", x, 10, 5, 34); rect("#d4cce8", x, 10, 2, 34); rect("#b4aad4", x + 2, 10, 1, 34); rect("#e8e0f4", x - 1, 8, 7, 2); rect("#a49cc8", x - 1, 44, 7, 3); } rect("#c4bce0", 0, 4, 20, 4); rect("#c4bce0", 46, 4, 18, 4); rect("#8a84b8", 0, 7, 20, 1); rect("#8a84b8", 46, 7, 18, 1);
  rect("#a49cc8", 0, 48, BACKDROP_W, 8); rect("#dcd4f0", 0, 48, BACKDROP_W, 1); for (let x = 0; x < 64; x += 8) rect("#8078a8", x, 49, 1, 7);
}
/** 용암이 흐르는 화산 */
function volcano(rect: Rect) {
  sky(rect, ["#2c1830", "#4c2038", "#7c2c3c", "#b84838", "#f08a48"], 44);
  for (let y = 0; y < 26; y++) { const half = 7 + y; rect("#4a2838", 32 - half, 16 + y, half * 2, 1); rect("#6c3a44", 32 - half, 16 + y, 4, 1); rect("#341c2c", 32 + half - 6, 16 + y, 6, 1); } rect("#ffd870", 26, 15, 12, 2); rect("#f0742c", 25, 17, 14, 1);
  const random = createRandom("volcano"); for (let y = 17; y < 44; y++) { const x = 31 + Math.round(3 * Math.sin(y / 4)); rect("#d8482c", x - 1, y, 5, 1); rect("#ffc050", x, y, 2, 1); } for (let i = 0; i < 40; i++) rect(i % 3 ? "#f0843c" : "#ffe08a", random.int(63), random.int(40), 1, 1);
  for (const [x, y, w] of [[8, 4, 18], [36, 2, 20], [2, 9, 14], [44, 8, 16]] as const) { rect("#3a2434", x, y, w, 3); rect("#5c3444", x + 2, y, w - 5, 1); }
  rect("#e8602c", 0, 42, BACKDROP_W, 14); for (let i = 0; i < 14; i++) rect(i % 2 ? "#ffc458" : "#c03c2c", (i * 23) % 58, 43 + (i % 4), 6, 1);
  for (let x = 0; x < 64; x++) { const h = 9 + Math.round(2 * Math.sin(x / 3) + 1.4 * Math.cos(x / 1.7)); rect("#3a2434", x, 57 - h, 1, h); rect("#7a4448", x, 57 - h, 1, 1); } for (let i = 0; i < 9; i++) rect("#f0743c", 3 + i * 7, 52 + (i % 3), 3, 1);
}
/** 밤의 경찰서 앞 네거리 */
function policeStreet(rect: Rect) {
  sky(rect, ["#232a54", "#38407a", "#5c5490", "#94709c", "#dc9c94"], 36);
  const random = createRandom("street"); for (const [x, h, w, c] of [[0, 24, 12, "#3a3c68"], [50, 28, 14, "#3a3c68"], [10, 16, 10, "#4a4a7c"], [42, 18, 10, "#4a4a7c"]] as const) { rect(c, x, 44 - h, w, h); rect("#5c5c90", x, 44 - h, w, 1); for (let y = 47 - h; y < 42; y += 3) for (let u = x + 2; u < x + w - 1; u += 3) if (random.int(3)) rect(random.int(2) ? "#ffd890" : "#f0b470", u, y, 1, 2); }
  rect("#c8bca8", 17, 20, 30, 25); rect("#e8dcc4", 17, 20, 30, 1); rect("#a89c94", 45, 20, 2, 25); rect("#34508a", 15, 24, 34, 5); rect("#5a78b8", 15, 24, 34, 1); for (const x of [23, 27, 31, 35, 39]) rect("#fff0c0", x, 26, 2, 1); rect("#7a4a3c", 28, 34, 8, 11); rect("#ffd890", 29, 36, 6, 5); rect("#7a4a3c", 32, 36, 1, 9); for (const x of [19, 39]) { rect("#54688c", x, 32, 6, 7); rect("#ffe0a0", x + 1, 33, 4, 5); rect("#54688c", x + 3, 33, 1, 5); }
  rect("#f0503c", 29, 16, 3, 3); rect("#4f8cf8", 32, 16, 3, 3); rect("#ffd8d0", 29, 16, 1, 1); rect("#d8e8ff", 32, 16, 1, 1); rect("#c8bca8", 27, 19, 10, 1);
  for (const x of [8, 55]) { rect("#2c3050", x, 22, 1, 24); rect("#ffe9a8", x - 1, 20, 3, 3); rect("#fffbe4", x, 21, 1, 1); }
  rect("#5c5c84", 0, 44, BACKDROP_W, 12); rect("#8484ac", 0, 44, BACKDROP_W, 1); for (let x = 2; x < 64; x += 9) rect("#e8e0cc", x, 50, 5, 1); for (let i = 0; i < 12; i++) rect("#6c6c98", (i * 17) % 60, 46 + ((i * 5) % 9), 4, 1); rect("#e8b878", 28, 45, 8, 2);
}

export const BACKDROPS: Readonly<Record<string, (rect: Rect) => void>> = {
  "background.clock-tower": clockTower,
  "background.harbor": harbor,
  "background.star-hill": starHill,
  "background.lantern-alley": lanternAlley,
  "background.cherry-pavilion": cherryPavilion,
  "background.throne-hall": throneHall,
  "background.aurora": auroraField,
  "background.flower-hill": flowerHill,
  "background.sky-isles": skyIsles,
  "background.moon-temple": moonTemple,
  "background.volcano": volcano,
  "background.police-street": policeStreet,
};

export function drawBackdrop(ctx: CanvasRenderingContext2D, id: string | undefined) {
  const rect: Rect = (color, x, y, w, h) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); };
  ((id && BACKDROPS[id]) || evening)(rect);
}
