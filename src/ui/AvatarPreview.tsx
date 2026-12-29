"use client";

import { useEffect, useRef } from "react";
import { BACKDROP_H, BACKDROP_W, drawBackdrop, FLOOR } from "@/modules/avatar/backdrops";
import { backdropOf, findItem, lookFromItems, slimLook, wearItem, withoutMask } from "@/modules/avatar/catalog";
import { composeAvatar, FACINGS, FRAME_H, FRAME_W, GROUND_Y, loadSheets } from "@/modules/avatar/sprite";
import { play, queue } from "./animator";
import { dotFor, stretchFor, watchPixels } from "./crisp";
import { drawEffects } from "./effectCanvas";
import { LISTS, type ListView, VIEWS, type View } from "./views";

export type { View };

interface Props {
  /** 입은 아이템 ID와 머리색. */
  items: readonly string[];
  scale: number;
  view?: View;
  /** 숨 쉬는 동작과 효과를 되풀이한다. */
  animated?: boolean;
  /** 배경까지 그린다. 배경 아이템이 없으면 저녁 하늘을 그린다. view가 item이면 그 자리 안에 넣는다. */
  scenery?: boolean;
  /** 보여 줄 방향. TURNS의 차례다. */
  turn?: number;
}

/** 한 바퀴 도는 차례. row는 스프라이트 시트의 줄(FACINGS)이다. */
export const TURNS = [
  { title: "앞모습", row: 0, flip: false },
  { title: "왼쪽 모습", row: 2, flip: true },
  { title: "뒷모습", row: 1, flip: false },
  { title: "오른쪽 모습", row: 2, flip: false },
] as const;

/** 배경 위로 하늘을 조금 늘려 큰 날개와 왕관까지 담는다. */
const SKY = 8;
/** 크게 그린 그림은 부드럽게, 여럿이 함께 움직이는 작은 그림은 조금 성기게 그린다. */
const STEP_MS = 50, SMALL_STEP_MS = 80, BREATH_S = 0.62, STILL_T = 1.7;

/** 크게 그린 캐릭터. 방향을 주지 않으면 정면이다. */
export function AvatarPreview({ items, scale, view = "body", animated = false, scenery = false, turn = 0 }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const key = items.join();
  const [sx, sy, w, h] = scenery && view !== "item" ? [0, GROUND_Y - FLOOR - SKY, BACKDROP_W, BACKDROP_H + SKY] : VIEWS[view];

  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    ctx.canvas.style.setProperty("--w", `${w * scale}px`);
    ctx.canvas.style.aspectRatio = `${w} / ${h}`;
    const ids = key.split(",");
    const look = lookFromItems(scenery || view === "wide" || view === "item" ? ids : slimLook(ids)), effects = look.effects ?? [];
    const moving = animated && !matchMedia("(prefers-reduced-motion: reduce)").matches;
    const large = scale > 3 && !(view in LISTS);
    let cancelled = false, stop: (() => void) | undefined, draw: ((t: number) => void) | undefined, shown = false, box: readonly [number, number] | undefined, breath = -1;
    const run = () => { if (shown && moving && draw && box && !stop) stop = play({ every: large ? STEP_MS : SMALL_STEP_MS, draw }); };
    const first = () => {
      if (!draw || !box) return;
      if (ctx.canvas.width !== box[0] || ctx.canvas.height !== box[1]) { ctx.canvas.width = box[0]; ctx.canvas.height = box[1]; }
      breath = -1;
      draw(moving ? performance.now() / 1000 : STILL_T);
      ctx.canvas.dataset.ready = "true";
      run();
    };
    const prepare = () => void loadSheets(look).then(() => queue(() => {
      if (cancelled) return;
      const sheet = composeAvatar(look, { facings: turn ? 3 : 1, frames: moving ? 2 : 1 });
      const back = scenery ? document.createElement("canvas") : null;
      if (back) { back.width = BACKDROP_W; back.height = BACKDROP_H; drawBackdrop(back.getContext("2d")!, backdropOf(ids)); }
      const { row, flip } = TURNS[turn]!, facing = FACINGS[row]!;
      draw = (t) => {
        const frame = moving ? Math.floor(t / BREATH_S) % 2 : 0;
        // 효과가 없으면 숨 쉬는 장면이 바뀔 때만 다시 그린다.
        if (!effects.length && frame === breath) return;
        breath = frame;
        // 점 하나는 dot칸이다. 남는 자리는 좌우와 위로 그림을 넓혀 채우고, 발은 늘 아래에 맞춘다.
        const [W, H] = box!, dot = dotFor(W, w), left = Math.round((W - w * dot) / 2), top = H - h * dot;
        const mx = Math.max(0, Math.ceil(left / dot)), my = Math.max(0, Math.ceil(top / dot)), all = w + mx * 2;
        const cx = FRAME_W / 2 - sx + mx, floor = GROUND_Y - sy + my, ground = floor - FLOOR;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, W, H);
        ctx.setTransform(dot, 0, 0, dot, left - mx * dot, top - my * dot);
        ctx.canvas.dataset.dot = String(dot);
        ctx.imageSmoothingEnabled = false;
        if (back) {
          const x = mx - sx;
          ctx.drawImage(back, 0, 0, BACKDROP_W, 1, x, 0, BACKDROP_W, ground);
          ctx.drawImage(back, x, ground);
          // 그림보다 넓은 자리는 가장자리를 뒤집어 잇는다.
          for (const edge of [x, x + BACKDROP_W]) if (edge === x ? x > 0 : x + BACKDROP_W < all) { ctx.save(); ctx.translate(edge * 2, 0); ctx.scale(-1, 1); ctx.drawImage(back, 0, 0, BACKDROP_W, 1, x, 0, BACKDROP_W, ground); ctx.drawImage(back, x, ground); ctx.restore(); }
          ctx.fillStyle = "rgb(24 14 40 / 0.35)";
          ctx.fillRect(cx - 8, floor - 1, 16, 3);
          ctx.fillRect(cx - 6, floor - 2, 12, 5);
        }
        if (flip) { ctx.translate(all, 0); ctx.scale(-1, 1); }
        drawEffects(ctx, effects, facing, t, "behind", cx, floor);
        // 몸만 보여 주는 자리에서는 넓어진 곳까지 그림을 드러내지 않는다.
        const u = Math.max(0, sx), v = Math.max(0, sy), fw = Math.min(w, FRAME_W - u), fh = Math.min(h, FRAME_H - v);
        ctx.drawImage(sheet, frame * FRAME_W + u, row * FRAME_H + v, fw, fh, mx + u - sx, my + v - sy, fw, fh);
        drawEffects(ctx, effects, facing, t, "before", cx, floor);
      };
      first();
    }, large));
    const release = watchPixels(ctx.canvas, (W, H) => {
      const k = large ? 1 : stretchFor(dotFor(W, w), W, H);
      ctx.canvas.style.imageRendering = k > 1 ? "pixelated" : "";
      box = [W / k, H / k];
      first();
    });
    // 목록의 작은 그림은 수백 개일 수 있어, 화면에 가까워질 때 준비하고 화면에 보이는 동안만 움직인다.
    const near = new IntersectionObserver((entries) => { if (entries.at(-1)!.isIntersecting) { near.disconnect(); prepare(); } }, { rootMargin: "300px" });
    const seen = new IntersectionObserver((entries) => {
      shown = entries.at(-1)!.isIntersecting;
      if (shown) run(); else { stop?.(); stop = undefined; }
    });
    near.observe(ctx.canvas);
    if (moving) seen.observe(ctx.canvas);
    return () => { cancelled = true; release(); near.disconnect(); seen.disconnect(); stop?.(); };
  }, [key, scale, view, animated, scenery, turn, sx, sy, w, h]);

  // 서버가 보낸 style 속성은 보안 규칙(CSP)에 막힌다. 처음 크기는 width와 height로 정하고, 그리기 시작할 때 자리를 고정한다.
  return <canvas ref={ref} data-avatar={LISTS[view as ListView] === scale ? "item" : ""} width={w * scale} height={h * scale} aria-hidden="true" />;
}

/** 목록에 놓는 아이템 그림. 광장에서 보는 것처럼 숨 쉬고 효과도 움직인다. 모든 아이템에서 캐릭터의 크기와 자리가 같다. id가 없으면 그 칸을 비운 모습이다. */
export function ItemPicture({ worn, slot, id, view = "item" }: { worn: readonly string[]; slot: string; id?: string; /** 목록 전체가 함께 쓰는 자리. listView로 고른다. */ view?: ListView }) {
  const open = slot === "hair" || slot === "face" ? withoutMask(worn) : worn, bare = slimLook(slot === "hair" || view === "face" ? open.filter((e) => findItem(e)?.slot !== "hat") : open), items = id ? wearItem(bare, id) : bare.filter((e) => findItem(e)?.slot !== slot);
  return <AvatarPreview items={items} scale={LISTS[view]} view={view} scenery={slot === "background"} animated />;
}
