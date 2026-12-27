import type { AvatarSlot } from "./slots";
import { dyer, fill, muted, parseHex, ramp, skinRamp, smooth, type Pixel, type Point, type Ramp, type Rgb, type Shade } from "./shading";

/**
 * 레이어 합성 규격. 파츠는 신체 기준점(anchor)에 대해 한 번만 그리면 되고,
 * 걷기와 숨쉬기 동작은 합성기가 기준점을 움직여 모든 파츠에 똑같이 적용한다.
 */
/** 몸이 들어가는 칸. 파츠의 좌표는 이 칸의 왼쪽 위가 (0, 0)이다. */
export const BODY_W = 32;
export const BODY_H = 40;
/** 날개와 무기가 몸 밖으로 뻗을 수 있는 둘레 */
export const PAD_X = 16;
export const PAD_TOP = 18;
export const FRAME_W = BODY_W + PAD_X * 2;
export const FRAME_H = BODY_H + PAD_TOP + 2;
/** 프레임에서 발바닥이 닿는 높이 */
export const GROUND_Y = PAD_TOP + 39;
/** 파츠는 48x60 밑그림 위에 그리고, 이 비율로 줄여 굵은 점으로 찍는다. */
const SCALE = 2 / 3;
export const FACINGS = ["front", "back", "side"] as const;
export type Facing = (typeof FACINGS)[number];
/** float은 몸이 숨을 내쉴 때 거꾸로 떠오른다. 날개, 후광, 떠다니는 친구가 쓴다. */
export type Anchor = "head" | "torso" | "armL" | "armR" | "legL" | "legR" | "float";

type Offset = readonly [x: number, y: number];
type Pose = Record<Anchor, Offset>;

const pose = (bob: number, l: Offset, r: Offset, armL: Offset = [0, 0], armR: Offset = [0, 0]): Pose => ({
  head: [0, bob], torso: [0, bob], armL: [armL[0], bob + armL[1]], armR: [armR[0], bob + armR[1]], legL: l, legR: r, float: [0, -bob],
});

/** 0~1은 대기, 2~5는 걷기. side에서는 팔다리가 앞뒤로, 나머지에서는 위아래로 움직인다. */
export const IDLE_FRAMES = [0, 1] as const;
export const WALK_FRAMES = [2, 3, 4, 5] as const;
const STAND = pose(0, [0, 0], [0, 0]), BREATH = pose(1, [0, 0], [0, 0]);
const FACE_ON = [STAND, BREATH, pose(0, [0, -1], [0, 0], [0, 1], [0, 0]), BREATH, pose(0, [0, 0], [0, -1], [0, 0], [0, 1]), BREATH];
const POSES: Record<Facing, Pose[]> = {
  front: FACE_ON,
  back: FACE_ON,
  side: [
    pose(0, [1, 0], [-1, 0]), pose(1, [1, 0], [-1, 0]),
    pose(0, [3, -1], [-3, 0], [-2, 0], [2, 0]), pose(1, [1, 0], [-1, 0]),
    pose(0, [-3, 0], [3, -1], [2, 0], [-2, 0]), pose(1, [1, 0], [-1, 0]),
  ],
};
export const FRAME_COUNT = POSES.front.length;

/** 겹치는 순서. 파츠 안에서도 뒷머리는 몸 뒤, 앞머리는 얼굴 앞에 그릴 수 있다. */
export const Z = { behind: 0, body: 10, legs: 20, shoes: 25, coat: 30, arm: 34, hand: 35, cape: 36, neck: 38, head: 40, face: 45, hair: 50, glasses: 60, hat: 70, accessory: 80 } as const;

/** main과 sub는 회원이 직접 정한 옷의 주 색상과 부 색상 */
export interface AvatarColors { hair: string; eyes: string; skin: string; main?: string; sub?: string }

export interface Paint extends Omit<Shade, "fade"> {
  /** 아래로 갈수록 이 색으로 번진다. 높이는 밑그림 기준이다. */
  fade?: { to: string | Ramp; from: number; until: number };
  z?: number;
  /** 점을 곡선으로 잇는다. */
  soft?: boolean;
  /** 둘레에 어두운 선을, 아래에 그림자를 드리운다. */
  cast?: boolean;
  /** 탈이 접혀도 이 모양은 그대로 둔다. */
  raw?: boolean;
}
export interface Brush {
  facing: Facing;
  /** 동작의 몇 번째 장면인지. moves인 파츠만 장면마다 다시 그린다. */
  frame: number;
  /** folds인 탈이 모자에 눌려 있는지 */
  folded: boolean;
  colors: Readonly<Record<"hair" | "eyes" | "skin", Ramp>>;
  /** 다각형. 좌표는 48x60 밑그림 기준이며 명암은 저절로 들어간다. */
  shape(anchor: Anchor, color: string | Ramp, points: readonly Point[], paint?: Paint): void;
  /** 한 가지 색 사각형. 눈, 단추처럼 작은 것에 쓴다. */
  rect(anchor: Anchor, color: string, x: number, y: number, w: number, h: number, z?: number): void;
  /** 프레임의 점을 직접 찍는다. 좌표는 32x40 프레임 기준이고 색을 그대로 쓴다. 얼굴처럼 한 점이 중요한 곳에 쓴다. */
  dot(anchor: Anchor, color: string | Rgb, x: number, y: number, w?: number, h?: number, z?: number): void;
  /** 테두리 없이 빛나는 점. 좌표는 dot과 같다. beat가 0이나 1이면 번갈아 깜빡이고, 없으면 늘 켜져 있다. */
  spark(anchor: Anchor, color: string, x: number, y: number, beat?: 0 | 1): void;
}

interface PartBase {
  id: string;
  slot: Extract<AvatarSlot, "face" | "outfit" | "shoes" | "hair" | "glasses" | "hat" | "accessory" | "back" | "hand" | "pet"> | "base";
  /** 정수리를 덮지 않는 모자. 머리 모양을 그대로 둔다. */
  open?: boolean;
  /** 머리를 통째로 감싸는 탈. 머리카락과 얼굴을 그리지 않는다. 모자는 탈 위에 쓴다. */
  encloses?: boolean;
  /** 위에 모자를 쓰면 뿔과 귀와 정수리가 모자 속으로 눌려 접히는 탈. draw는 folded를 보고 모자를 뚫고 나온 뿔 끝을 그린다. */
  folds?: boolean;
}
/** 코드로 그리는 파츠. 방향마다 한 번만 그리면 모든 동작에 맞는다. */
export interface DrawnPart extends PartBase {
  /** 물들일 수 있는 옷의 원래 주 색상과 부 색상. 비슷한 색으로 그린 곳도 함께 물든다. */
  dye?: { main: string; sub: string };
  /** 날갯짓처럼 장면마다 모양이 달라진다. */
  moves?: boolean;
  draw(brush: Brush): void;
}
/** PNG 시트로 그린 파츠. 프레임마다 직접 그려야 하지만 자기만의 동작을 가질 수 있다. 크기와 칸 배치는 합성 결과와 같다. */
export interface SheetPart extends PartBase { sheet: `/parts/${string}.png` }
export type AvatarPart = DrawnPart | SheetPart;
export interface AvatarLook { parts: readonly AvatarPart[]; colors: AvatarColors; /** 움직이는 효과가 있는 아이템. effects.ts가 그린다. */ effects?: readonly string[] }

/** PNG 시트는 몸이 들어가는 칸만 그린다. */
export const SHEET_W = BODY_W * FRAME_COUNT;
export const SHEET_H = BODY_H * FACINGS.length;

const SLOT_Z: Record<PartBase["slot"], number> = { base: Z.body, shoes: Z.shoes, outfit: Z.coat, face: Z.face, hair: Z.hair, glasses: Z.glasses, hat: Z.hat, accessory: Z.accessory, back: Z.behind, hand: Z.hand + 1, pet: Z.accessory };
/** 모자가 덮는 높이. 이 위의 머리카락은 그리지 않는다. */
const HAT_LINE = 9;
const HIP = 27, FOOT = 37;
/** 다리는 밑그림보다 짧게 줄이고, 그만큼 전체를 내려 바닥에 세운다. */
const KNEE = 39, LEG = 0.84;
export const DROP = 2;
/** 앞뒤 모습의 팔은 몸 쪽으로 모은다. */
const REACH = 0.84;
const tucked = (anchor: Anchor, facing: Facing, x: number) => (facing !== "side" && anchor.startsWith("arm") ? 24 + (x - 24) * REACH : x);
const stubby = (anchor: Anchor, y: number) => (anchor.startsWith("leg") && y > KNEE ? KNEE + (y - KNEE) * LEG : y);

/** 모자에 눌린 탈. 정수리는 모자 속에서 한 점으로 모이고, 얼굴은 모자보다 넓지 않게 좁아진다. */
const FACE_HALF = 11;
const pinch = (x: number, y: number) => 24 + ((x - 24) * Math.min(FACE_HALF, Math.max(2, 1.2 + (y + 6) * 0.54))) / 14.6;

/** 겹친 파츠의 경계선. 아래쪽이 가장 짙다. */
const EDGE = [[0, 1, 0.42], [1, 0, 0.45], [-1, 0, 0.5]] as const;

interface Op { z: number; anchor: Anchor; /** 빛나는 점이면 켜지는 박자 */ glow?: 0 | 1 | "always"; pixels: readonly Pixel[]; shadow: readonly (readonly [x: number, y: number, keep: number])[] }

/** 한 방향의 모든 파츠를 그리는 순서대로 펼친다. */
export function drawOps(parts: readonly AvatarPart[], colors: AvatarColors, facing: Facing, frame = 0): Op[] {
  const slots = parts.map((p) => p.slot);
  if (new Set(slots).size !== slots.length) throw new Error(`한 칸에 파츠가 둘 이상입니다: ${slots.join()}`);
  const covered = parts.some((p) => p.slot === "hat" && !p.open), enclosed = parts.some((p) => p.encloses), folded = covered && parts.some((p) => p.folds);
  const ramps = { hair: ramp(colors.hair), eyes: ramp(colors.eyes), skin: skinRamp(colors.skin) };
  const ops: Op[] = [];
  for (const part of parts) {
    if (!("draw" in part) || (enclosed && (part.slot === "hair" || part.slot === "face"))) continue;
    const keep = part.slot === "hair" && covered ? ([, y]: Pixel) => y >= HAT_LINE : () => true;
    const block = (anchor: Anchor, rgb: Rgb, x: number, y: number, w: number, h: number, z: number) =>
      ops.push({ z, anchor, shadow: [], pixels: Array.from({ length: w * h }, (_, i) => [x + (i % w), y + Math.floor(i / w), ...rgb] as const).filter(keep) });
    const fold = folded && !!part.folds;
    /** 눈과 코는 모양이 깨지지 않게 통째로 한 칸 안으로 모은다. */
    const inward = (x: number, w: number) => { const off = x + w / 2 - 16; return fold && facing === "front" && Math.abs(off) > 2 ? x - Math.sign(off) : x; };
    const tint = part.dye && (colors.main || colors.sub) ? dyer(part.dye, colors) : (color: string) => color;
    const toRamp = (color: string | Ramp) => (typeof color === "string" ? ramp(muted(tint(color))) : color);
    part.draw({
      facing,
      frame,
      folded: fold,
      colors: ramps,
      shape(anchor, color, points, { z = SLOT_Z[part.slot], soft, cast = true, fade, raw, ...shade } = {}) {
        const pixels = fill((soft ? smooth(points) : points).map(([x, y]) => [(fold && !raw ? pinch(x, y) : tucked(anchor, facing, x)) * SCALE, stubby(anchor, y) * SCALE] as const), toRamp(color), { ...shade, fade: fade && { to: toRamp(fade.to), from: fade.from * SCALE, until: fade.until * SCALE } }).filter(keep);
        const own = new Set(pixels.map(([x, y]) => y * 1000 + x));
        ops.push({ z, anchor, pixels, shadow: cast ? pixels.flatMap(([x, y]) => EDGE.filter(([dx, dy]) => !own.has((y + dy) * 1000 + x + dx)).map(([dx, dy, k]) => [x + dx, y + dy, k] as const)) : [] });
      },
      rect(anchor, color, x, y, w, h, z = SLOT_Z[part.slot]) {
        block(anchor, parseHex(muted(tint(color))), Math.round(tucked(anchor, facing, x) * SCALE), Math.round(stubby(anchor, y) * SCALE), Math.max(1, Math.round(w * SCALE)), Math.max(1, Math.round(h * SCALE)), z);
      },
      dot: (anchor, color, x, y, w = 1, h = 1, z = SLOT_Z[part.slot]) => { block(anchor, typeof color === "string" ? parseHex(tint(color)) : color, inward(x, w), y, w, h, z); },
      spark: (anchor, color, x, y, beat) => { ops.push({ z: Infinity, anchor, glow: beat ?? "always", shadow: [], pixels: [[inward(x, 1), y, ...parseHex(color)]] }); },
    });
  }
  return ops.sort((a, b) => (a.z === b.z ? 0 : a.z - b.z));
}

const sheets = new Map<string, Promise<void>>();
const loaded = new Map<string, Uint8ClampedArray>();

/** PNG 파츠를 미리 내려받는다. 받지 못한 파츠는 빼고 그린다. */
export async function loadSheets({ parts }: AvatarLook): Promise<void> {
  await Promise.all(parts.map((part) => {
    if (!("sheet" in part)) return;
    const { sheet } = part;
    let pending = sheets.get(sheet);
    if (!pending) {
      const image = new Image();
      image.src = sheet;
      pending = image.decode().then(() => {
        const ctx = newCanvas().getContext("2d", { willReadFrequently: true })!;
        ctx.drawImage(image, 0, 0);
        loaded.set(sheet, ctx.getImageData(0, 0, SHEET_W, SHEET_H).data);
      }).catch(() => { sheets.delete(sheet); });
      sheets.set(sheet, pending);
    }
    return pending;
  }));
}

/** 시트에서 그릴 범위. 정면 몇 장만 필요한 화면은 그만큼만 그려 빠르게 한다. */
export interface SheetRange { facings: number; frames: number }
const FULL: SheetRange = { facings: FACINGS.length, frames: FRAME_COUNT };

/** 열은 프레임, 행은 방향인 스프라이트 시트의 RGBA. 브라우저 없이도 돌아간다. */
export function composePixels({ parts, colors }: AvatarLook, { facings, frames }: SheetRange = FULL): Uint8ClampedArray<ArrayBuffer> {
  const width = FRAME_W * frames, moving = parts.some((p) => "draw" in p && p.moves), data = new Uint8ClampedArray(width * FRAME_H * facings * 4);
  const drawn = FACINGS.slice(0, facings).map((facing) => Array.from({ length: moving ? frames : 1 }, (_, frame) => drawOps(parts, colors, facing, frame)));
  FACINGS.slice(0, facings).forEach((facing, row) => {
    POSES[facing].slice(0, frames).forEach((p, col) => {
      const ops = drawn[row]![moving ? col : 0]!;
      const index = (bx: number, by: number) => { const x = bx + PAD_X, y = by + PAD_TOP; return x < 0 || y < 0 || x >= FRAME_W || y >= FRAME_H ? -1 : ((row * FRAME_H + y) * width + col * FRAME_W + x) * 4; };
      for (const { anchor, pixels, shadow, glow } of ops) {
        if (glow !== undefined) continue;
        const [ox, bob] = p[anchor], dy = bob + DROP, leg = anchor === "legL" || anchor === "legR";
        // 다리는 골반에 붙어 있고 발끝으로 갈수록 크게 움직인다.
        const shift = (y: number) => (leg ? Math.round(ox * Math.min(1, Math.max(0, (y - HIP) / (FOOT - HIP)))) : ox);
        for (const [x, y, k] of shadow) {
          const i = index(x + shift(y), y + dy);
          if (i >= 0 && data[i + 3]) { data[i]! *= k; data[i + 1]! *= k * 0.9; data[i + 2]! *= k + (1 - k) * 0.15; }
        }
        for (const [x, y, r, g, b] of pixels) {
          const i = index(x + shift(y), y + dy);
          if (i >= 0) { data[i] = r; data[i + 1] = g; data[i + 2] = b; data[i + 3] = 255; }
        }
      }
      for (const part of parts) {
        const sheet = "sheet" in part && loaded.get(part.sheet);
        if (sheet) for (let y = 0; y < BODY_H; y++) for (let x = 0; x < BODY_W; x++) { const i = ((row * BODY_H + y) * SHEET_W + col * BODY_W + x) * 4; if (sheet[i + 3]) data.set(sheet.subarray(i, i + 4), index(x, y)); }
      }
    });
  });
  addOutline(data, width, FRAME_H * facings);
  // 빛나는 점은 테두리가 생기지 않게 마지막에 찍는다.
  FACINGS.slice(0, facings).forEach((facing, row) => {
    POSES[facing].slice(0, frames).forEach((p, col) => {
      const glows = drawn[row]![moving ? col : 0]!.filter((op) => op.glow !== undefined);
      for (const { anchor, pixels, glow } of glows) if (glow === "always" || glow === col % 2) for (const [px, py, r, g, b] of pixels) {
        const x = px + p[anchor][0] + PAD_X, y = py + p[anchor][1] + DROP + PAD_TOP;
        if (x >= 0 && y >= 0 && x < FRAME_W && y < FRAME_H) data.set([r, g, b, 255], ((row * FRAME_H + y) * width + col * FRAME_W + x) * 4);
      }
    });
  });
  return data;
}

function newCanvas(width = SHEET_W, height = SHEET_H) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

/** PNG 파츠가 있으면 loadSheets를 먼저 부른다. */
export function composeAvatar(look: AvatarLook, range: SheetRange = FULL): HTMLCanvasElement {
  const canvas = newCanvas(FRAME_W * range.frames, FRAME_H * range.facings);
  canvas.getContext("2d")!.putImageData(new ImageData(composePixels(look, range), canvas.width, canvas.height), 0, 0);
  return canvas;
}

/** 바깥 테두리를 이웃 색보다 어두운 색으로 두른다. 검은 선보다 조명과 잘 어울린다. */
function addOutline(data: Uint8ClampedArray, width: number, height: number) {
  const src = data.slice();
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = (y * width + x) * 4;
    if (src[i + 3]) continue;
    for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]] as const) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= width || ny >= height || Math.floor(nx / FRAME_W) !== Math.floor(x / FRAME_W) || Math.floor(ny / FRAME_H) !== Math.floor(y / FRAME_H)) continue;
      const j = (ny * width + nx) * 4;
      if (!src[j + 3]) continue;
      data.set([10 + src[j]! * 0.16, 8 + src[j + 1]! * 0.13, 12 + src[j + 2]! * 0.17, 255], i);
      break;
    }
  }
}
