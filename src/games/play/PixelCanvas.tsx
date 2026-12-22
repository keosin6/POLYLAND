"use client";

import { useEffect, useRef, useState } from "react";
import { lookFromItems } from "@/modules/avatar/catalog";
import { composeAvatar, loadSheets } from "@/modules/avatar/sprite";
import styles from "./play.module.css";

export type Paint = (color: string, x: number, y: number, w: number, h: number) => void;

/** 작은 그림을 그려 점이 살아 있게 키워 보여 준다. 좌표는 정수로 맞춘다. */
export function PixelCanvas({ width, height, label, draw }: { width: number; height: number; label: string; draw(ctx: CanvasRenderingContext2D, paint: Paint): void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, width, height);
    draw(ctx, (color, x, y, w, h) => {
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    });
  });
  return <canvas ref={ref} className={styles.canvas} width={width} height={height} role="img" aria-label={label} />;
}

/** 내 캐릭터의 동작 그림. 준비되기 전에는 null. */
export function useAvatarSheet(items: readonly string[]) {
  const [sheet, setSheet] = useState<HTMLCanvasElement | null>(null);
  const key = items.join();
  useEffect(() => {
    let cancelled = false;
    const look = lookFromItems(key.split(","));
    void loadSheets(look).then(() => { if (!cancelled) setSheet(composeAvatar(look)); });
    return () => { cancelled = true; };
  }, [key]);
  return sheet;
}
