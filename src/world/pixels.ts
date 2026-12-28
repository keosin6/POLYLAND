import * as THREE from "three";
import { createRandom } from "@/games/sdk/rng";
import type { Ground } from "./map";

/** 모든 월드 텍스처의 밀도. 캐릭터와 건물의 픽셀 크기가 같아야 한 세계로 보인다. */
export const PPU = 24;

type Ctx = CanvasRenderingContext2D;
type Random = ReturnType<typeof createRandom>;

export function paint(w: number, h: number, draw: (ctx: Ctx, w: number, h: number) => void): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext("2d")!, w, h);
  return canvas;
}

export function pixelTexture(canvas: HTMLCanvasElement, repeat?: [number, number]): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.anisotropy = 8;
  if (repeat) {
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(...repeat);
  }
  return texture;
}

const pick = <T,>(r: Random, list: readonly T[]) => list[r.int(list.length)]!;

export interface WallStyle {
  kind: "plaster" | "brick" | "stone";
  /** 밝은 면, 기본, 그늘, 줄눈 */
  colors: readonly [string, string, string, string];
  timber?: string;
}

function drawWall(ctx: Ctx, w: number, h: number, style: WallStyle, r: Random) {
  const [light, main, shade, seam] = style.colors;
  ctx.fillStyle = style.kind === "plaster" ? main : seam;
  ctx.fillRect(0, 0, w, h);
  if (style.kind === "plaster") {
    for (let i = 0; i < (w * h) / 26; i++) {
      ctx.fillStyle = pick(r, [light, shade, main]);
      ctx.fillRect(r.int(w), r.int(h), 1 + r.int(4), 1);
    }
  } else {
    const bh = style.kind === "brick" ? 4 : 8;
    const bw = style.kind === "brick" ? 9 : 14;
    for (let y = 0, row = 0; y < h; y += bh, row++) {
      for (let x = row % 2 ? -Math.floor(bw / 2) : 0; x < w; x += bw) {
        const tone = r.next();
        ctx.fillStyle = tone < 0.18 ? light : tone < 0.4 ? shade : main;
        ctx.fillRect(x, y, bw - 1, bh - 1);
        ctx.fillStyle = light;
        ctx.fillRect(x, y, bw - 2, 1);
        ctx.fillStyle = shade;
        ctx.fillRect(x + 1, y + bh - 2, bw - 2, 1);
      }
    }
  }
  if (style.timber) {
    const beam = (x: number, y: number, bw: number, bh: number) => {
      ctx.fillStyle = style.timber!;
      ctx.fillRect(x, y, bw, bh);
      ctx.fillStyle = "rgba(255,220,170,.22)";
      ctx.fillRect(x, y, bw > bh ? bw : 1, bw > bh ? 1 : bh);
      ctx.fillStyle = "rgba(20,10,30,.35)";
      if (bw > bh) ctx.fillRect(x, y + bh - 1, bw, 1);
      else ctx.fillRect(x + bw - 1, y, 1, bh);
    };
    beam(0, 0, w, 4);
    beam(0, Math.round(h * 0.47), w, 5);
    for (let x = 0; x <= w - 4; x += Math.round((w - 4) / 4)) beam(x, 0, 4, Math.round(h * 0.47));
    beam(0, 0, 4, h);
    beam(w - 4, 0, 4, h);
  }
  // 바닥에 가까울수록 어두워지는 띠. 부드러운 그러데이션 대신 계단으로 나눈다.
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = "rgba(30,16,44,.1)";
    ctx.fillRect(0, h - 14 + i * 4, w, 14 - i * 4);
  }
  ctx.fillStyle = "#6d6871";
  ctx.fillRect(0, h - 7, w, 7);
  for (let x = 0; x < w; x += 11) {
    ctx.fillStyle = "#8b858a";
    ctx.fillRect(x, h - 7, 10, 2);
    ctx.fillStyle = "#4c4856";
    ctx.fillRect(x + 10, h - 7, 1, 7);
  }
}

export interface WindowSpec { x: number; y: number; w: number; h: number; arch?: boolean }

export function facade(w: number, h: number, style: WallStyle, seed: string, windows: WindowSpec[], door?: { x: number; w: number; h: number; color: string }) {
  const r = createRandom(seed);
  const glow = document.createElement("canvas");
  glow.width = w;
  glow.height = h;
  const g = glow.getContext("2d")!;
  g.fillStyle = "#000";
  g.fillRect(0, 0, w, h);
  const wall = paint(w, h, (ctx) => {
    drawWall(ctx, w, h, style, r);
    const pane = ({ x, y, w: ww, h: wh, arch }: WindowSpec) => {
      ctx.fillStyle = "#3d2830";
      ctx.fillRect(x - 2, y - 2, ww + 4, wh + 4);
      ctx.fillStyle = "#8a5c42";
      ctx.fillRect(x - 2, y - 2, ww + 4, 1);
      for (const [c, tones] of [[ctx, ["#ffcf7a", "#f3a955", "#d9803f"]], [g, ["#ffc26a", "#ef9440", "#b9602a"]]] as const) {
        for (let py = 0; py < wh; py++) {
          c.fillStyle = tones[py < wh * 0.35 ? 0 : py < wh * 0.75 ? 1 : 2]!;
          c.fillRect(x, y + py, ww, 1);
        }
        c.fillStyle = "#4d3034";
        c.fillRect(x + Math.floor(ww / 2), y, 1, wh);
        c.fillRect(x, y + Math.floor(wh / 2), ww, 1);
        if (arch) {
          c.fillStyle = c === g ? "#000" : "#3d2830";
          c.fillRect(x, y, 2, 1); c.fillRect(x + ww - 2, y, 2, 1);
          c.fillRect(x, y + 1, 1, 1); c.fillRect(x + ww - 1, y + 1, 1, 1);
        }
      }
      ctx.fillStyle = "rgba(255,246,214,.75)";
      ctx.fillRect(x + 1, y + 2, 2, 1);
      ctx.fillRect(x + 1, y + 3, 1, 2);
      ctx.fillStyle = "#b9b0a6";
      ctx.fillRect(x - 3, y + wh + 2, ww + 6, 2);
      ctx.fillStyle = "#6c6470";
      ctx.fillRect(x - 3, y + wh + 4, ww + 6, 1);
    };
    windows.forEach(pane);
    if (door) {
      const y = h - door.h;
      ctx.fillStyle = "#38242f";
      ctx.fillRect(door.x - 3, y - 3, door.w + 6, door.h + 3);
      ctx.fillStyle = door.color;
      ctx.fillRect(door.x, y, door.w, door.h);
      for (let x = door.x; x < door.x + door.w; x += 4) {
        ctx.fillStyle = "rgba(20,8,30,.35)";
        ctx.fillRect(x, y, 1, door.h);
        ctx.fillStyle = "rgba(255,226,170,.18)";
        ctx.fillRect(x + 1, y, 1, door.h);
      }
      pane({ x: door.x + Math.floor(door.w / 2) - 4, y: y + 5, w: 8, h: 8 });
      ctx.fillStyle = "#f0c164";
      ctx.fillRect(door.x + door.w - 4, y + Math.floor(door.h * 0.58), 2, 3);
    }
  });
  return { wall, glow };
}

export function roofTiles(colors: readonly [string, string, string]) {
  return paint(48, 48, (ctx, w, h) => {
    const r = createRandom(colors.join());
    const [light, main, shade] = colors;
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, w, h);
    for (let y = 0, row = 0; y < h; y += 6, row++) {
      for (let x = row % 2 ? -4 : 0; x < w; x += 8) {
        const tone = r.next();
        ctx.fillStyle = tone < 0.2 ? light : main;
        ctx.fillRect(x, y, 7, 4);
        ctx.fillRect(x + 1, y + 4, 5, 1);
        ctx.fillStyle = light;
        ctx.fillRect(x + 1, y + 3, 4, 1);
        ctx.fillStyle = "rgba(24,10,36,.4)";
        ctx.fillRect(x, y, 8, 1);
      }
    }
  });
}

export function stripes(a: string, b: string, w: number) {
  return paint(w, 24, (ctx) => {
    for (let x = 0; x < w; x += 12) {
      ctx.fillStyle = a;
      ctx.fillRect(x, 0, 6, 24);
      ctx.fillStyle = b;
      ctx.fillRect(x + 6, 0, 6, 24);
    }
    ctx.fillStyle = "rgba(255,240,210,.25)";
    ctx.fillRect(0, 0, w, 2);
    ctx.fillStyle = "rgba(30,10,40,.25)";
    ctx.fillRect(0, 20, w, 4);
  });
}

export function speckled(colors: readonly string[], size = 48, grain = 3) {
  return paint(size, size, (ctx) => {
    const r = createRandom(colors.join());
    ctx.fillStyle = colors[0]!;
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < (size * size) / 5; i++) {
      ctx.fillStyle = pick(r, colors);
      ctx.fillRect(r.int(size), r.int(size), 1 + r.int(grain), 1 + r.int(2));
    }
  });
}

/** 잎 뭉치를 뒤에서 앞으로 겹쳐 그린다. 빛은 항상 왼쪽 위에서 온다. */
export function tree(seed: string, palette: readonly [string, string, string, string]) {
  return paint(84, 108, (ctx, w, h) => {
    const r = createRandom(seed);
    ctx.fillStyle = "#4a3036";
    ctx.fillRect(38, 66, 9, h - 66);
    ctx.fillRect(35, h - 5, 15, 5);
    ctx.fillStyle = "#7a5142";
    ctx.fillRect(39, 66, 3, h - 68);
    ctx.fillStyle = "#4a3036";
    ctx.fillRect(28, 66, 12, 3);
    ctx.fillRect(46, 62, 12, 3);
    const clumps = Array.from({ length: 46 }, () => {
      const a = r.next() * Math.PI * 2, d = Math.sqrt(r.next());
      return { x: w / 2 + Math.cos(a) * d * 29, y: 40 + Math.sin(a) * d * 28, s: 7 + r.int(6) };
    }).sort((p, q) => q.y - p.y);
    const [light, main, shade, deep] = palette;
    for (const { x, y, s } of clumps) {
      const lit = 1 - (x / w) * 0.5 - (y / 74) * 0.8;
      for (const [color, dx, dy, k] of [[deep, 1, 2, 1], [shade, 0, 0, 1], [main, -1, -1, 0.75], [light, -2, -3, lit > 0.25 ? 0.4 : 0]] as const) {
        const rad = s * k;
        ctx.fillStyle = color;
        for (let py = -rad; py <= rad; py++) {
          const half = Math.sqrt(Math.max(0, rad * rad - py * py));
          const wob = r.int(3) - 1;
          if (half >= 1) ctx.fillRect(Math.round(x + dx - half + wob), Math.round(y + dy + py), Math.round(half * 2), 1);
        }
      }
      ctx.fillStyle = main;
      for (let i = 0; i < 5; i++) ctx.fillRect(Math.round(x - s + r.int(s * 2)), Math.round(y - s / 2 + r.int(s)), 2, 1);
    }
  });
}

export function flowers(seed: string, petals: readonly string[]) {
  return paint(26, 18, (ctx) => {
    const r = createRandom(seed);
    for (let i = 0; i < 22; i++) {
      const x = 2 + r.int(22), top = 4 + r.int(9);
      ctx.fillStyle = pick(r, ["#5d7a45", "#486339", "#7c9a56"]);
      ctx.fillRect(x, top, 1, 18 - top);
      ctx.fillRect(x + (r.next() < 0.5 ? -1 : 1), top + 3, 1, 3);
    }
    for (let i = 0; i < 9; i++) {
      const x = 2 + r.int(21), y = 1 + r.int(9), c = pick(r, petals);
      ctx.fillStyle = c;
      ctx.fillRect(x - 1, y, 3, 1);
      ctx.fillRect(x, y - 1, 1, 3);
      ctx.fillStyle = "#fff0b0";
      ctx.fillRect(x, y, 1, 1);
    }
  });
}

const hash = (x: number, y: number, k: number) => {
  let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(k, 1274126177);
  n = Math.imul(n ^ (n >>> 13), 1103515245);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
/** 이어 붙일 수 있는 바닥 무늬의 한 변(점) */
const TILE = 240;
interface Tile { rgb: Uint8Array; height: Uint8Array }
const tile = (draw: (x: number, y: number) => { rgb: readonly number[]; shade: number; height: number }): Tile => {
  const made = { rgb: new Uint8Array(TILE * TILE * 3), height: new Uint8Array(TILE * TILE) };
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
    const i = y * TILE + x, { rgb, shade, height } = draw(x, y);
    for (let k = 0; k < 3; k++) made.rgb[i * 3 + k] = Math.min(255, rgb[k]! * shade);
    made.height[i] = height;
  }
  return made;
};
/** 돌 하나하나를 보로노이 셀로 만든다. 가장자리에서 셀 번호를 돌려 이음매가 보이지 않게 한다. */
const cobbles = (colors: readonly (readonly number[])[]) => {
  const CW = 12, CH = 8, cols = TILE / CW, rows = TILE / CH, wrap = (n: number, m: number) => ((n % m) + m) % m;
  return tile((x, y) => {
    const gx = Math.floor(x / CW), gy = Math.floor(y / CH);
    let d1 = 1e9, d2 = 1e9, id = 0, ox = 0, oy = 0;
    for (let ny = gy - 1; ny <= gy + 1; ny++) for (let nx = gx - 1; nx <= gx + 1; nx++) {
      const wx = wrap(nx, cols), wy = wrap(ny, rows);
      const px = (nx + 0.2 + hash(wx, wy, 1) * 0.6 + (wy % 2 ? 0.4 : 0)) * CW, py = (ny + 0.25 + hash(wx, wy, 2) * 0.5) * CH;
      const d = Math.hypot((x - px) * 0.8, y - py);
      if (d < d1) { d2 = d1; d1 = d; id = hash(wx, wy, 3); ox = x - px; oy = y - py; } else if (d < d2) d2 = d;
    }
    const edge = d2 - d1;
    const shade = edge < 1.3 ? 0.62 : ox + oy < -4 ? 1.13 : ox + oy > 5 ? 0.88 : 1;
    return { rgb: colors[Math.floor(id * colors.length)]!, shade: shade * (0.96 + hash(x, y, 4) * 0.07), height: edge < 1.3 ? 40 : edge < 2.6 ? 150 : 200 };
  });
};
const earth = (colors: readonly (readonly number[])[], pebble: number) => tile((x, y) => {
  const patch = hash(x >> 3, y >> 2, 5) * 0.45 + hash(x >> 1, y >> 1, 6) * 0.55;
  const stone = hash(x >> 1, y >> 1, 12) < pebble;
  return { rgb: colors[Math.floor(patch * colors.length)]!, shade: stone ? (y % 2 ? 0.8 : 1.18) : hash(x, y >> 1, 8) < 0.08 ? 1.12 : 1, height: stone ? 150 : 60 + patch * 60 };
});

/** 세계의 바닥. 무늬를 미리 만들어 두고 땅의 종류에 따라 골라 찍는다. 높이 정보는 조명이 읽을 수 있게 따로 돌려준다. */
export function worldGround({ x0, x1, z0, z1 }: { x0: number; x1: number; z0: number; z1: number }, paving: (x: number, z: number) => { ground: Ground; depth: number } | null, wild: (x: number, z: number) => "grass" | "scrub") {
  const w = (x1 - x0) * PPU, h = (z1 - z0) * PPU;
  const color = document.createElement("canvas"), bump = document.createElement("canvas");
  for (const c of [color, bump]) { c.width = w; c.height = h; }
  const cc = color.getContext("2d")!, bc = bump.getContext("2d")!;
  const ci = cc.createImageData(w, h), bi = bc.createImageData(w, h);
  const tiles: Record<Ground | "grass" | "scrub", Tile> = {
    stone: cobbles([[158, 141, 132], [143, 127, 124], [170, 151, 134], [133, 121, 126], [150, 130, 118]]),
    dirt: earth([[150, 116, 84], [138, 104, 77], [162, 127, 91], [128, 97, 74]], 0.03),
    gravel: earth([[128, 118, 122], [114, 105, 112], [141, 130, 128], [104, 96, 104]], 0.12),
    sand: earth([[196, 170, 124], [186, 159, 115], [205, 181, 136], [176, 149, 108]], 0.02),
    grass: earth([[71, 93, 58], [80, 104, 61], [92, 116, 66], [107, 129, 72]], 0),
    scrub: earth([[92, 88, 62], [106, 98, 66], [118, 110, 74], [97, 82, 63]], 0.05),
  };
  const CELL = 4;
  for (let cy = 0; cy < h; cy += CELL) for (let cx = 0; cx < w; cx += CELL) {
    const wx = x0 + (cx + 2) / PPU, wz = z0 + (cy + 2) / PPU;
    const paved = paving(wx, wz), rough = (hash(cx >> 2, cy >> 2, 7) - 0.5) * 0.5;
    const natural = tiles[wild(wx, wz)], under = paved && paved.depth + rough > 0 ? tiles[paved.ground] : natural;
    const worn = under !== natural && paved!.depth + rough < 0.3;
    for (let y = cy; y < cy + CELL; y++) for (let x = cx; x < cx + CELL; x++) {
      const source = worn && hash(x >> 1, y >> 1, 9) < 0.35 ? natural : under;
      const t = (y % TILE) * TILE + (x % TILE), i = (y * w + x) * 4;
      for (let k = 0; k < 3; k++) { ci.data[i + k] = source.rgb[t * 3 + k]!; bi.data[i + k] = source.height[t]!; }
      ci.data[i + 3] = bi.data[i + 3] = 255;
    }
  }
  cc.putImageData(ci, 0, 0);
  bc.putImageData(bi, 0, 0);
  return { color, bump };
}

const DIGITS: Readonly<Record<string, string>> = { "2": "111001111100111", "4": "101101111001001", "8": "111101111101111", "9": "111101111001111", "6": "111100111101111" };
/** 숫자를 새긴 나무 상자의 한 면 */
export function crateFace(digit: string, base: string, ink: string) {
  return paint(24, 24, (ctx) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, 24, 24);
    ctx.fillStyle = "rgba(255,240,205,.35)"; ctx.fillRect(1, 1, 22, 2);
    ctx.fillStyle = "rgba(40,18,30,.4)"; ctx.fillRect(0, 21, 24, 3); ctx.fillRect(0, 0, 1, 24); ctx.fillRect(23, 0, 1, 24);
    ctx.fillStyle = ink;
    [...DIGITS[digit]!].forEach((on, i) => { if (on === "1") ctx.fillRect(7 + (i % 3) * 3.5, 5 + Math.floor(i / 3) * 3, 3.5, 3); });
  });
}
/** 줄을 그은 놀이판. marks는 칸의 줄, 칸, 색이다. */
export function boardFace(size: number, cells: number, base: string, line: string, marks: readonly (readonly [row: number, col: number, color: string])[], onLines = false) {
  return paint(size, size, (ctx) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, size, size);
    const step = (size - 4) / cells, half = onLines ? step / 2 : 0;
    ctx.fillStyle = line;
    for (let i = 0; i < (onLines ? cells : cells + 1); i++) { const at = Math.round(2 + half + i * step); ctx.fillRect(at, 2, 1, size - 4); ctx.fillRect(2, at, size - 4, 1); }
    for (const [r, c, color] of marks) { ctx.fillStyle = color; const s = Math.max(2, Math.round(step * 0.62)); ctx.fillRect(Math.round(2 + (c + 0.5) * step - s / 2), Math.round(2 + (r + 0.5) * step - s / 2), s, s); }
  });
}
/** 주사위의 한 면. 1은 붉은 점이다. */
export function dieFace(n: number, tone: "ivory" | "red" = "ivory") {
  const [base, light, shade, dot] = tone === "ivory" ? ["#f1e4c8", "#fff8e2", "#c9b48f", "#3a2838"] : ["#b5463e", "#d9705a", "#7c2c34", "#fbeccb"];
  return paint(24, 24, (ctx) => {
    ctx.fillStyle = base!; ctx.fillRect(0, 0, 24, 24); ctx.fillStyle = light!; ctx.fillRect(0, 0, 24, 2); ctx.fillRect(0, 0, 2, 24); ctx.fillStyle = shade!; ctx.fillRect(0, 22, 24, 2); ctx.fillRect(22, 0, 2, 24);
    const at = [n % 2 ? [[1, 1]] : [], n > 1 ? [[0, 0], [2, 2]] : [], n > 3 ? [[2, 0], [0, 2]] : [], n === 6 ? [[0, 1], [2, 1]] : []].flat() as [number, number][];
    ctx.fillStyle = n === 1 && tone === "ivory" ? "#b5463e" : dot!;
    for (const [x, y] of at) { const px = 4 + x * 6, py = 4 + y * 6; ctx.fillRect(px + 1, py, 2, 4); ctx.fillRect(px, py + 1, 4, 2); }
  });
}
