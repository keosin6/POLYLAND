"use client";

import { useEffect, useRef } from "react";
import { BACKDROP_H, BACKDROP_W, drawBackdrop, FLOOR } from "@/modules/avatar/backdrops";
import { backdropOf, lookFromItems } from "@/modules/avatar/catalog";
import { composeAvatar, FRAME_H, FRAME_W, loadSheets } from "@/modules/avatar/sprite";

interface Props {
  /** 입은 아이템 ID. */
  items: readonly string[];
  scale: number;
  /** 숨 쉬는 동작을 반복한다. */
  animated?: boolean;
  /** 배경까지 그린다. 배경 아이템이 없으면 저녁 하늘을 그린다. */
  scenery?: boolean;
}

/** 정면 캐릭터. */
export function AvatarPreview({ items, scale, animated = false, scenery = false }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const key = items.join();
  const [w, h] = scenery ? [BACKDROP_W, BACKDROP_H] : [FRAME_W, FRAME_H];

  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    const ids = key.split(",");
    const look = lookFromItems(ids);
    let cancelled = false;
    let timer: ReturnType<typeof setInterval> | undefined;
    void loadSheets(look).then(() => {
      if (cancelled) return;
      const sheet = composeAvatar(look);
      let frame = 0;
      const draw = () => {
        ctx.setTransform(scale, 0, 0, scale, 0, 0);
        ctx.imageSmoothingEnabled = false;
        ctx.clearRect(0, 0, w, h);
        const x = (w - FRAME_W) / 2, y = scenery ? FLOOR - FRAME_H + 2 : 0;
        if (scenery) {
          drawBackdrop(ctx, backdropOf(ids));
          ctx.fillStyle = "rgb(24 14 40 / 0.35)";
          ctx.fillRect(x + 8, FLOOR - 1, 16, 3);
          ctx.fillRect(x + 10, FLOOR - 2, 12, 5);
        }
        ctx.drawImage(sheet, frame * FRAME_W, 0, FRAME_W, FRAME_H, x, y, FRAME_W, FRAME_H);
      };
      draw();
      if (!animated || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      timer = setInterval(() => { frame = 1 - frame; draw(); }, 620);
    });
    return () => { cancelled = true; clearInterval(timer); };
  }, [key, scale, animated, scenery, w, h]);

  return <canvas ref={ref} width={w * scale} height={h * scale} aria-hidden="true" />;
}
