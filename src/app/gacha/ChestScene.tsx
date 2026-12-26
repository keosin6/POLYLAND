"use client";

import { useEffect, useRef } from "react";
import type { Rarity } from "@/modules/avatar/catalog";
import { createScene, SCENE, type Phase } from "./scene";

/** 상자가 놓인 등불 사당. 움직임을 줄이도록 설정한 기기에서는 멈춘 그림을 보여 준다. */
export function ChestScene({ boxId, phase = "idle", rarity = null, className }: { boxId: string; phase?: Phase; rarity?: Rarity | null; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null), scene = useRef<ReturnType<typeof createScene> | null>(null);
  useEffect(() => {
    const canvas = ref.current!, made = createScene(canvas, boxId);
    scene.current = made;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { made.draw(performance.now()); return; }
    let frame = 0, seen = true;
    const loop = (now: number) => { made.draw(now); frame = seen ? requestAnimationFrame(loop) : 0; };
    const watch = new IntersectionObserver(([entry]) => { seen = !!entry?.isIntersecting; if (seen && !frame) frame = requestAnimationFrame(loop); });
    watch.observe(canvas);
    frame = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(frame); seen = false; watch.disconnect(); };
  }, [boxId]);
  useEffect(() => {
    scene.current?.set(phase, rarity, performance.now());
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) scene.current?.draw(performance.now() + 1000);
  }, [boxId, phase, rarity]);
  return <canvas ref={ref} className={className} width={SCENE} height={SCENE} aria-hidden="true" />;
}
