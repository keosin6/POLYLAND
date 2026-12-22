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

export const BACKDROPS: Readonly<Record<string, (rect: Rect) => void>> = {
  "background.clock-tower": clockTower,
  "background.harbor": harbor,
  "background.star-hill": starHill,
  "background.lantern-alley": lanternAlley,
};

export function drawBackdrop(ctx: CanvasRenderingContext2D, id: string | undefined) {
  const rect: Rect = (color, x, y, w, h) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); };
  ((id && BACKDROPS[id]) || evening)(rect);
}
