"use client";

import { useLayoutEffect } from "react";

/**
 * 서버가 그려 보낸 HTML의 style 속성은 보안 정책(CSP)이 막고, React는 이미 있는 속성이라 다시 넣지 않는다.
 * 그러면 새로고침한 놀이판의 칸 배치와 편의 색이 빠진다. 정책을 풀지 않고, 막힌 것만 스크립트로 다시 넣는다.
 */
export function KeepStyles() {
  useLayoutEffect(() => {
    for (const el of document.querySelectorAll<HTMLElement | SVGElement>("[style]")) if (!el.style.length) el.style.cssText = el.getAttribute("style")!;
  }, []);
  return null;
}
