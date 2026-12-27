"use client";

import { useEffect, useRef } from "react";
import { BACKDROP_H, BACKDROP_W, drawBackdrop, FLOOR } from "@/modules/avatar/backdrops";
import { backdropOf, findItem, lookFromItems, slimLook, wearItem, withoutMask } from "@/modules/avatar/catalog";
import { composeAvatar, FACINGS, FRAME_H, FRAME_W, GROUND_Y, loadSheets } from "@/modules/avatar/sprite";
import { play, queue } from "./animator";
import { drawEffects } from "./effectCanvas";
import { pictureView, VIEWS, type View } from "./pictureView";

export type { View };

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
/** 크게 그린 그림은 부드럽게, 여럿이 함께 움직이는 작은 그림은 조금 성기게 그린다. */
const STEP_MS = 50, SMALL_STEP_MS = 80, BREATH_S = 0.62, STILL_T = 1.7;

/** 크게 그린 캐릭터. 방향을 주지 않으면 정면이다. */
export function AvatarPreview({ items, scale, view = "body", animated = false, scenery = false, turn = 0 }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const key = items.join();
  const [sx, sy, w, h] = scenery ? [0, GROUND_Y - FLOOR - SKY, BACKDROP_W, BACKDROP_H + SKY] : VIEWS[view];

  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    const ids = key.split(",");
    const look = lookFromItems(scenery || view === "wide" || view === "aura" ? ids : slimLook(ids)), effects = look.effects ?? [];
    const moving = animated && !matchMedia("(prefers-reduced-motion: reduce)").matches;
    const large = scale > 3;
    let cancelled = false, stop: (() => void) | undefined, draw: ((t: number) => void) | undefined, shown = false;
    const run = () => { if (shown && moving && draw && !stop) stop = play({ every: large ? STEP_MS : SMALL_STEP_MS, draw }); };
    const prepare = () => void loadSheets(look).then(() => queue(() => {
      if (cancelled) return;
      const sheet = composeAvatar(look, { facings: turn ? 3 : 1, frames: moving ? 2 : 1 });
      const back = scenery ? document.createElement("canvas") : null;
      if (back) { back.width = BACKDROP_W; back.height = BACKDROP_H; drawBackdrop(back.getContext("2d")!, backdropOf(ids)); }
      const { row, flip } = TURNS[turn]!, cx = FRAME_W / 2 - sx, floor = GROUND_Y - sy;
      let breath = -1;
      draw = (t) => {
        const frame = moving ? Math.floor(t / BREATH_S) % 2 : 0;
        // 효과가 없으면 숨 쉬는 장면이 바뀔 때만 다시 그린다.
        if (!effects.length && frame === breath) return;
        breath = frame;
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
        const facing = FACINGS[row]!;
        drawEffects(ctx, effects, facing, t, "behind", cx, floor);
        ctx.drawImage(sheet, frame * FRAME_W + Math.max(0, sx), row * FRAME_H + Math.max(0, sy), Math.min(w, FRAME_W - Math.max(0, sx)), Math.min(h, FRAME_H - Math.max(0, sy)), Math.max(0, -sx), Math.max(0, -sy), Math.min(w, FRAME_W - Math.max(0, sx)), Math.min(h, FRAME_H - Math.max(0, sy)));
        drawEffects(ctx, effects, facing, t, "before", cx, floor);
      };
      draw(moving ? performance.now() / 1000 : STILL_T);
      ctx.canvas.dataset.ready = "true";
      run();
    }, large));
    // 목록의 작은 그림은 수백 개일 수 있어, 화면에 가까워질 때 준비하고 화면에 보이는 동안만 움직인다.
    const near = new IntersectionObserver((entries) => { if (entries.at(-1)!.isIntersecting) { near.disconnect(); prepare(); } }, { rootMargin: "300px" });
    const seen = new IntersectionObserver((entries) => {
      shown = entries.at(-1)!.isIntersecting;
      if (shown) run(); else { stop?.(); stop = undefined; }
    });
    near.observe(ctx.canvas);
    if (moving) seen.observe(ctx.canvas);
    return () => { cancelled = true; near.disconnect(); seen.disconnect(); stop?.(); };
  }, [key, scale, view, animated, scenery, turn, sx, sy, w, h]);

  return <canvas ref={ref} width={w * scale} height={h * scale} aria-hidden="true" />;
}

/** 목록에 놓는 아이템 그림. 광장에서 보는 것처럼 숨 쉬고 효과도 움직인다. 크게 펼쳐지는 것은 넓게, 나머지는 몸에 맞춰 보여 준다. id가 없으면 그 칸을 비운 모습이다. */
export function ItemPicture({ worn, slot, id }: { worn: readonly string[]; slot: string; id?: string }) {
  const open = slot === "hair" || slot === "face" ? withoutMask(worn) : worn, bare = slimLook(slot === "hair" ? open.filter((e) => findItem(e)?.slot !== "hat") : open), items = id ? wearItem(bare, id) : bare.filter((e) => findItem(e)?.slot !== slot);
  if (slot === "background") return <AvatarPreview items={items} scale={2} scenery animated />;
  const view = pictureView(slot, id);
  return <AvatarPreview items={items} scale={view === "wide" || view === "aura" ? 2 : 3} view={view} animated />;
}
