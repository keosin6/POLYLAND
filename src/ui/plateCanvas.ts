import { onPlate, playPlates, settle, SOLID, FAINT, TONES, type Plate, type V3 } from "@/modules/avatar/plates";
import { paintArt, type ArtName } from "@/modules/avatar/plateArt";
import type { Facing } from "@/modules/avatar/sprite";

/** 점으로 찍을 때 줄여 그리므로 조금만 넉넉하면 된다. */
const SIZE = 128;
const painted = new Map<ArtName, HTMLCanvasElement>();
function artOf(name: ArtName) {
  let canvas = painted.get(name);
  if (!canvas) painted.set(name, canvas = paintArt(name, SIZE));
  return canvas;
}
/** 캐릭터의 점 하나가 한 칸인 작은 그림판 둘. 하나는 색, 하나는 빛이다. */
const sheets = new Map<string, CanvasRenderingContext2D>();
const sheetOf = (name: string, w: number, h: number) => {
  let c = sheets.get(name);
  if (!c) sheets.set(name, c = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!);
  if (c.canvas.width !== w || c.canvas.height !== h) { c.canvas.width = w; c.canvas.height = h; } else { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h); }
  return c;
};
/** 명암을 몇 단계로 줄이고 가장자리를 또렷하게 잘라 도트로 만든다. */
function pixelate(c: CanvasRenderingContext2D, light: boolean) {
  const image = c.getImageData(0, 0, c.canvas.width, c.canvas.height), d = image.data;
  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3]! / 255;
    if (!a) continue;
    const top = Math.max(d[i]!, d[i + 1]!, d[i + 2]!, 1), k = Math.max(255 / TONES / 2, Math.round((top / 255) * TONES) * (255 / TONES)) / top;
    for (let n = 0; n < 3; n++) d[i + n] = d[i + n]! * k;
    d[i + 3] = (light ? Math.round(a * 5) / 5 : a >= SOLID ? 1 : a < FAINT ? 0 : Math.round(a * 4) / 4) * 255;
  }
  c.putImageData(image, 0, 0);
}

type P2 = readonly [number, number];
const BEFORE = 1, BEHIND = -1;
/** 그림의 세 점이 놓일 화면의 세 점에 맞춰 좌표계를 비튼다. */
function warp(ctx: CanvasRenderingContext2D, [ax, ay]: P2, [bx, by]: P2, [cx, cy]: P2, [au, av]: P2, [bu, bv]: P2, [cu, cv]: P2) {
  const d = (bu - au) * (cv - av) - (cu - au) * (bv - av);
  const a = ((bx - ax) * (cv - av) - (cx - ax) * (bv - av)) / d, c = ((cx - ax) * (bu - au) - (bx - ax) * (cu - au)) / d;
  const b = ((by - ay) * (cv - av) - (cy - ay) * (bv - av)) / d, e = ((cy - ay) * (bu - au) - (by - ay) * (cu - au)) / d;
  ctx.transform(a, b, c, e, ax - a * au - c * av, ay - b * au - e * av);
}

/** 캐릭터 앞이나 뒤의 그림판을 그린다. lean은 앞뒤 거리를 위아래로 옮겨 보이는 정도다. */
export function drawPlates(target: CanvasRenderingContext2D, ids: readonly string[], facing: Facing, t: number, side: "behind" | "before", cx: number, floor: number, lean: number) {
  const now = side === "before" ? BEFORE : BEHIND, flat = ([x, y, z]: V3): P2 => [cx + x, floor - y + z * lean];
  const scale = Math.abs(target.getTransform().a), w = Math.ceil(target.canvas.width / scale) + 2, h = Math.ceil(target.canvas.height / scale) + 2, used: { color?: CanvasRenderingContext2D; light?: CanvasRenderingContext2D } = {};
  const begin = (alpha: number, light: boolean) => {
    const name = light ? "light" : "color", ctx = (used[name] ??= sheetOf(name, w, h));
    ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high"; ctx.globalAlpha = Math.min(1, Math.max(0, alpha)); ctx.globalCompositeOperation = light ? "lighter" : "source-over";
    return ctx;
  };
  const plate = (art: ArtName, p: Plate) => {
    const { alpha = 1, light = false, around = false } = p;
    if (alpha <= 0.02 || (around ? false : (p.z < 0 || (p.lay ?? 0) > 1.5 ? BEHIND : BEFORE) !== now)) return;
    const ctx = begin(alpha, light);
    if (around) {
      // 눕힌 판의 가까운 절반만 몸 앞에, 먼 절반만 몸 뒤에 그린다.
      const R = Math.abs(p.w), near = now === BEFORE ? -R : R, half = [[-R, 0], [R, 0], [R, near], [-R, near]] as const;
      ctx.beginPath(); half.forEach(([u, v], i) => { const [x, y] = flat(settle(p, u, v)); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); ctx.clip();
    }
    warp(ctx, flat(onPlate(p, -0.5, 0.5)), flat(onPlate(p, 0.5, 0.5)), flat(onPlate(p, -0.5, -0.5)), [0, 0], [SIZE, 0], [0, SIZE]);
    ctx.drawImage(artOf(art), 0, 0);
    ctx.restore();
  };
  const ribbon = (art: ArtName, rows: readonly (readonly [V3, V3])[], alpha = 1, light = false) => {
    if (alpha <= 0.02) return;
    const image = artOf(art), n = rows.length - 1;
    // 먼 쪽부터 그려야 가까운 마디가 위에 온다.
    const order = Array.from({ length: n }, (_, i) => i).filter((i) => (rows[i]![0][2] + rows[i + 1]![0][2] < 0 ? BEHIND : BEFORE) === now).sort((a, b) => rows[a]![0][2] - rows[b]![0][2]);
    for (const i of order) {
      const u0 = (i / n) * SIZE, u1 = ((i + 1) / n) * SIZE, a = flat(rows[i]![0]), b = flat(rows[i]![1]), c = flat(rows[i + 1]![0]), d = flat(rows[i + 1]![1]);
      for (const [p, q, r, up, uq, ur] of [[a, c, b, [u0, 0], [u1, 0], [u0, SIZE]], [d, b, c, [u1, SIZE], [u0, SIZE], [u1, 0]]] as const) {
        if (Math.abs((q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1])) < 0.01) continue;
        const ctx = begin(alpha, light);
        // 이웃 마디와 틈이 보이지 않게 살짝 키워 오린다. 빛은 겹치면 줄이 생겨 덜 키운다.
        const mx = (p[0] + q[0] + r[0]) / 3, my = (p[1] + q[1] + r[1]) / 3, grow = light ? 0.15 : 0.7;
        ctx.beginPath(); [p, q, r].forEach(([x, y], k) => { const l = Math.hypot(x - mx, y - my) || 1, X = x + ((x - mx) / l) * grow, Y = y + ((y - my) / l) * grow; if (k) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); }); ctx.clip();
        warp(ctx, p, q, r, up, uq, ur);
        ctx.drawImage(image, u0 - 2, 0, u1 - u0 + 4, SIZE, u0 - 2, 0, u1 - u0 + 4, SIZE);
        ctx.restore();
      }
    }
  };
  playPlates(ids, { t, facing, plate, ribbon });
  target.save();
  target.imageSmoothingEnabled = false;
  for (const name of ["color", "light"] as const) if (used[name]) { pixelate(used[name], name === "light"); target.globalCompositeOperation = name === "light" ? "lighter" : "source-over"; target.drawImage(used[name].canvas, 0, 0); }
  target.restore();
}
