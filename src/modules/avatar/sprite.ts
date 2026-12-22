import type { AvatarSlot } from "./slots";

/**
 * 레이어 합성 규격. 파츠는 신체 기준점(anchor)에 대해 한 번만 그리면 되고,
 * 걷기와 숨쉬기 동작은 합성기가 기준점을 움직여 모든 파츠에 똑같이 적용한다.
 */
export const FRAME_W = 32;
export const FRAME_H = 40;
export const FACINGS = ["front", "back", "side"] as const;
export type Facing = (typeof FACINGS)[number];
export type Anchor = "head" | "torso" | "armL" | "armR" | "legL" | "legR";

type Offset = readonly [x: number, y: number];
type Pose = Record<Anchor, Offset>;

const pose = (bob: number, l: Offset, r: Offset, arm = 0): Pose => ({
  head: [0, bob],
  torso: [0, bob],
  armL: [0, bob + arm],
  armR: [0, bob - arm],
  legL: l,
  legR: r,
});

/** 0~1은 대기, 2~5는 걷기. side에서는 다리가 앞뒤로, 나머지에서는 위아래로 움직인다. */
export const IDLE_FRAMES = [0, 1] as const;
export const WALK_FRAMES = [2, 3, 4, 5] as const;
const POSES: Record<Facing, Pose[]> = {
  front: [pose(0, [0, 0], [0, 0]), pose(1, [0, 0], [0, 0]), pose(0, [0, -2], [0, 0], 1), pose(1, [0, 0], [0, 0]), pose(0, [0, 0], [0, -2], -1), pose(1, [0, 0], [0, 0])],
  back: [pose(0, [0, 0], [0, 0]), pose(1, [0, 0], [0, 0]), pose(0, [0, -2], [0, 0], 1), pose(1, [0, 0], [0, 0]), pose(0, [0, 0], [0, -2], -1), pose(1, [0, 0], [0, 0])],
  side: [pose(0, [2, 0], [-1, 0]), pose(1, [2, 0], [-1, 0]), pose(0, [5, -1], [-4, 0]), pose(1, [2, 0], [-1, 0]), pose(0, [-2, 0], [3, -1]), pose(1, [2, 0], [-1, 0])],
};
export const FRAME_COUNT = POSES.front.length;

export interface Brush {
  facing: Facing;
  /** 모자를 쓰고 있다. 부피가 큰 머리는 모자 아래에 맞게 눌러 그린다. */
  hatted: boolean;
  /** 사각형. 좌표는 32x40 프레임 기준이며 anchor의 움직임이 자동으로 더해진다. */
  rect(anchor: Anchor, color: string, x: number, y: number, w: number, h: number): void;
  /** 모서리를 깎은 사각형. */
  round(anchor: Anchor, color: string, x: number, y: number, w: number, h: number, r?: number): void;
}

interface PartBase {
  id: string;
  slot: Extract<AvatarSlot, "face" | "outfit" | "shoes" | "hair" | "glasses" | "hat" | "accessory"> | "base";
}
/** 코드로 그리는 파츠. 기준점에 한 번만 그리면 모든 동작에 맞는다. */
export interface DrawnPart extends PartBase { draw(brush: Brush): void }
/** PNG 시트로 그린 파츠. 프레임마다 직접 그려야 하지만 자기만의 동작을 가질 수 있다. 크기와 칸 배치는 합성 결과와 같다. */
export interface SheetPart extends PartBase { sheet: `/parts/${string}.png` }
export type AvatarPart = DrawnPart | SheetPart;

const sheets = new Map<string, Promise<HTMLImageElement | null>>();
const loaded = new Map<string, HTMLImageElement>();

/** PNG 파츠를 미리 내려받는다. 받지 못한 파츠는 빼고 그린다. */
export async function loadSheets(parts: readonly AvatarPart[]): Promise<void> {
  await Promise.all(parts.map((part) => {
    if (!("sheet" in part)) return;
    const { sheet } = part;
    let pending = sheets.get(sheet);
    if (!pending) {
      const image = new Image();
      image.src = sheet;
      pending = image.decode().then(() => { loaded.set(sheet, image); return image; }, () => { sheets.delete(sheet); return null; });
      sheets.set(sheet, pending);
    }
    return pending;
  }));
}

/** 아래에서 위로 쌓는 순서. 파츠를 어떤 순서로 넘겨도 결과가 같다. */
export const LAYER_ORDER: readonly AvatarPart["slot"][] = ["base", "shoes", "outfit", "face", "hair", "glasses", "hat", "accessory"];

export function sortLayers(parts: readonly AvatarPart[]): AvatarPart[] {
  const seen = new Set<string>();
  for (const { slot } of parts) {
    if (seen.has(slot)) throw new Error(`한 칸에 파츠가 둘 이상입니다: ${slot}`);
    seen.add(slot);
  }
  return [...parts].sort((a, b) => LAYER_ORDER.indexOf(a.slot) - LAYER_ORDER.indexOf(b.slot));
}

/** 열은 프레임, 행은 방향인 스프라이트 시트를 만든다. PNG 파츠가 있으면 loadSheets를 먼저 부른다. */
export function composeAvatar(parts: readonly AvatarPart[]): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = FRAME_W * FRAME_COUNT;
  canvas.height = FRAME_H * FACINGS.length;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  const layers = sortLayers(parts);
  const hatted = layers.some((p) => p.slot === "hat");

  FACINGS.forEach((facing, row) => {
    POSES[facing].forEach((p, col) => {
      const rect: Brush["rect"] = (anchor, color, x, y, w, h) => {
        const [dx, dy] = p[anchor];
        ctx.fillStyle = color;
        ctx.fillRect(col * FRAME_W + x + dx, row * FRAME_H + y + dy, w, h);
      };
      const round: Brush["round"] = (anchor, color, x, y, w, h, r = 2) => {
        for (let i = 0; i < h; i++) {
          const edge = Math.min(i, h - 1 - i);
          const cut = edge < r ? r - edge - (edge > 0 && r > 2 ? 1 : 0) : 0;
          rect(anchor, color, x + cut, y + i, w - cut * 2, 1);
        }
      };
      for (const part of layers) {
        if ("draw" in part) { part.draw({ facing, hatted, rect, round }); continue; }
        const image = loaded.get(part.sheet);
        const cell = [col * FRAME_W, row * FRAME_H, FRAME_W, FRAME_H] as const;
        if (image) ctx.drawImage(image, ...cell, ...cell);
      }
    });
  });
  addOutline(ctx, canvas.width, canvas.height);
  return canvas;
}

/** 바깥 테두리를 이웃 색보다 어두운 색으로 두른다. 검은 선보다 조명과 잘 어울린다. */
function addOutline(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const image = ctx.getImageData(0, 0, w, h);
  const src = new Uint8ClampedArray(image.data);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (src[i + 3]) continue;
      for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]] as const) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        if (Math.floor(nx / FRAME_W) !== Math.floor(x / FRAME_W) || Math.floor(ny / FRAME_H) !== Math.floor(y / FRAME_H)) continue;
        const j = (ny * w + nx) * 4;
        if (!src[j + 3]) continue;
        image.data.set([src[j]! * 0.34, src[j + 1]! * 0.3, src[j + 2]! * 0.42, 255], i);
        break;
      }
    }
  }
  ctx.putImageData(image, 0, 0);
}
