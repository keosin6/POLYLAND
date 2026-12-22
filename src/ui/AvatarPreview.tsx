"use client";

import { useEffect, useRef } from "react";
import { composeAvatar, FRAME_H, FRAME_W, type AvatarPart } from "@/modules/avatar/sprite";

/** 정면 캐릭터. animated면 숨 쉬는 동작을 반복한다. */
export function AvatarPreview({ look, scale, animated = false }: { look: readonly AvatarPart[]; scale: number; animated?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const key = look.map((p) => p.id).join();

  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    const sheet = composeAvatar(look);
    let frame = 0;
    const draw = () => {
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, FRAME_W * scale, FRAME_H * scale);
      ctx.drawImage(sheet, frame * FRAME_W, 0, FRAME_W, FRAME_H, 0, 0, FRAME_W * scale, FRAME_H * scale);
    };
    draw();
    if (!animated || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => { frame = 1 - frame; draw(); }, 620);
    return () => clearInterval(timer);
    // look은 렌더마다 새 배열이므로 파츠 ID로 비교한다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, scale, animated]);

  return <canvas ref={ref} width={FRAME_W * scale} height={FRAME_H * scale} aria-hidden="true" />;
}
