"use client";

import { useEffect, useRef } from "react";
import { BACKDROP_H, BACKDROP_W, drawBackdrop, FLOOR } from "@/modules/avatar/backdrops";
import { backdropOf, findItem, isWide, lookFromItems, slimLook, wearItem, withoutMask } from "@/modules/avatar/catalog";
import { BODY_H, BODY_W, composeAvatar, FACINGS, FRAME_H, FRAME_W, GROUND_Y, loadSheets, PAD_TOP, PAD_X } from "@/modules/avatar/sprite";
import { drawEffects } from "./effectCanvas";

/** 합성한 그림에서 보여 줄 자리. body와 tile은 날개, 무기, 친구, 효과를 빼고 몸만 보여 준다. */
const VIEWS = {
  body: [PAD_X, PAD_TOP, BODY_W, BODY_H],
  tile: [14, 13, 36, 46],
  wide: [0, 2, FRAME_W, FRAME_H - 2],
} as const;
export type View = keyof typeof VIEWS;

interface Props {
  /** 입은 아이템 ID와 머리색. */
  items: readonly string[];
  scale: number;
  view?: View;
  /** 숨 쉬는 동작과 효과를 되풀이한다. */
  animated?: boolean;
  /** 배경까지 그린다. 배경 아이템이 없으면 저녁 하늘을 그린다. */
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
const STEP_MS = 50, BREATH_S = 0.62, STILL_T = 1.7;

/** 크게 그린 캐릭터. 방향을 주지 않으면 정면이다. */
export function AvatarPreview({ items, scale, view = "body", animated = false, scenery = false, turn = 0 }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const key = items.join();
  const [sx, sy, w, h] = scenery ? [0, GROUND_Y - FLOOR - SKY, BACKDROP_W, BACKDROP_H + SKY] : VIEWS[view];

  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    const ids = key.split(",");
    const look = lookFromItems(scenery || view === "wide" ? ids : slimLook(ids)), effects = look.effects ?? [];
    const moving = animated && !matchMedia("(prefers-reduced-motion: reduce)").matches;
    let cancelled = false, raf = 0, last = 0, draw: ((t: number) => void) | undefined;
    const prepare = () => void loadSheets(look).then(() => {
      if (cancelled) return;
      const sheet = composeAvatar(look, { facings: turn ? 3 : 1, frames: moving ? 2 : 1 });
      const back = scenery ? document.createElement("canvas") : null;
      if (back) { back.width = BACKDROP_W; back.height = BACKDROP_H; drawBackdrop(back.getContext("2d")!, backdropOf(ids)); }
      const { row, flip } = TURNS[turn]!, cx = FRAME_W / 2 - sx, floor = GROUND_Y - sy;
      draw = (t) => {
        ctx.setTransform(scale, 0, 0, scale, 0, 0);
        ctx.imageSmoothingEnabled = false;
        ctx.clearRect(0, 0, w, h);
        if (back) {
          ctx.drawImage(back, 0, 0, BACKDROP_W, 1, 0, 0, BACKDROP_W, SKY);
          ctx.drawImage(back, 0, SKY);
          ctx.fillStyle = "rgb(24 14 40 / 0.35)";
          ctx.fillRect(cx - 8, floor - 1, 16, 3);
          ctx.fillRect(cx - 6, floor - 2, 12, 5);
        }
        if (flip) { ctx.translate(w, 0); ctx.scale(-1, 1); }
        const facing = FACINGS[row]!, frame = moving ? Math.floor(t / BREATH_S) % 2 : 0;
        drawEffects(ctx, effects, facing, t, "behind", cx, floor);
        ctx.drawImage(sheet, frame * FRAME_W + Math.max(0, sx), row * FRAME_H + Math.max(0, sy), Math.min(w, FRAME_W - Math.max(0, sx)), Math.min(h, FRAME_H - Math.max(0, sy)), Math.max(0, -sx), Math.max(0, -sy), Math.min(w, FRAME_W - Math.max(0, sx)), Math.min(h, FRAME_H - Math.max(0, sy)));
        drawEffects(ctx, effects, facing, t, "before", cx, floor);
      };
      draw(moving ? performance.now() / 1000 : STILL_T);
      ctx.canvas.dataset.ready = "true";
    });
    // 목록의 작은 그림은 수백 개일 수 있어, 화면에 가까워질 때 그리고 화면 밖에서는 멈춘다.
    let seen = false;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      // 효과가 없으면 숨 쉬는 장면만 바뀐다.
      if (now - last < (effects.length ? STEP_MS : 200)) return;
      last = now;
      draw?.(now / 1000);
    };
    const near = new IntersectionObserver((entries) => {
      const shown = entries.at(-1)!.isIntersecting;
      if (shown && !seen) { seen = true; prepare(); if (!moving) near.disconnect(); }
      cancelAnimationFrame(raf);
      if (shown && moving) raf = requestAnimationFrame(loop);
    }, { rootMargin: animated ? "40px" : "300px" });
    near.observe(ctx.canvas);
    return () => { cancelled = true; near.disconnect(); cancelAnimationFrame(raf); };
  }, [key, scale, view, animated, scenery, turn, sx, sy, w, h]);

  return <canvas ref={ref} width={w * scale} height={h * scale} aria-hidden="true" />;
}

/** 목록에 놓는 아이템 그림. 크게 펼쳐지는 것은 넓게, 나머지는 몸에 맞춰 보여 준다. id가 없으면 그 칸을 비운 모습이다. */
export function ItemPicture({ worn, slot, id }: { worn: readonly string[]; slot: string; id?: string }) {
  const open = slot === "hair" || slot === "face" ? withoutMask(worn) : worn, bare = slimLook(slot === "hair" ? open.filter((e) => findItem(e)?.slot !== "hat") : open), items = id ? wearItem(bare, id) : bare.filter((e) => findItem(e)?.slot !== slot);
  if (slot === "background") return <AvatarPreview items={items} scale={2} scenery />;
  return isWide(slot) ? <AvatarPreview items={items} scale={2} view="wide" animated={slot === "effect"} /> : <AvatarPreview items={items} scale={3} view="tile" />;
}
