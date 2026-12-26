"use client";

import Link from "@/ui/Link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { lookFromItems } from "@/modules/avatar/catalog";
import { loadSheets } from "@/modules/avatar/sprite";
import { DESTINATIONS } from "@/ui/navigation";
import { PixelIcon } from "@/ui/PixelIcon";
import type { World } from "./scene";
import styles from "./plaza.module.css";

const KEYS: Record<string, readonly [number, number]> = {
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0],
};
const ENTER_DISTANCE = 1.6;

/** items는 장착한 아이템 ID. backdrop이면 조작과 간판 없이 배경으로만 그린다. */
export function PlazaWorld({ items, backdrop = false }: { items?: readonly string[]; backdrop?: boolean }) {
  const itemKey = items?.join();
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const signRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const worldRef = useRef<World | null>(null);
  const nearRef = useRef<string | null>(null);
  const [near, setNear] = useState<string | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");

  useEffect(() => {
    const canvas = canvasRef.current!;
    let cancelled = false;
    let observer: ResizeObserver | undefined;

    void (async () => {
      try {
        const look = itemKey === undefined ? null : lookFromItems(itemKey.split(","));
        const [{ createWorld }] = await Promise.all([import("./scene"), look && loadSheets(look)]);
        if (cancelled) return;
        let first = true;
        const world = createWorld({
          canvas,
          look,
          reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
          onFrame(project, player) {
            let closest: string | null = null;
            let best = ENTER_DISTANCE;
            DESTINATIONS.forEach(({ href, door: [x, z], signY }, i) => {
              const p = project(x, signY, z);
              const sign = signRefs.current[i];
              if (sign) {
                sign.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px) translate(-50%, -50%)`;
                sign.style.visibility = p.visible ? "visible" : "hidden";
              }
              const d = Math.hypot(player.x - x, player.z - z);
              if (d < best) { best = d; closest = href; }
            });
            if (closest !== nearRef.current) { nearRef.current = closest; setNear(closest); }
            if (first) { first = false; setStatus("ready"); }
          },
        });
        worldRef.current = world;
        const resize = () => world.resize(canvas.clientWidth, canvas.clientHeight);
        observer = new ResizeObserver(resize);
        observer.observe(canvas);
        resize();
      } catch (error) {
        console.error("광장을 그리지 못했습니다", error);
        if (!cancelled) setStatus("failed");
      }
    })();

    return () => {
      cancelled = true;
      observer?.disconnect();
      worldRef.current?.dispose();
      worldRef.current = null;
    };
  }, [itemKey]);

  useEffect(() => {
    if (backdrop) return;
    const held = new Set<string>();
    const sync = () => {
      let x = 0, z = 0;
      for (const code of held) { x += KEYS[code]![0]; z += KEYS[code]![1]; }
      worldRef.current?.setDirection(Math.sign(x), Math.sign(z));
    };
    const down = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const onControl = e.target instanceof Element && e.target.closest("a, button, input, textarea, select");
      if (e.code === "Enter" && !onControl && nearRef.current) router.push(nearRef.current);
      if (!(e.code in KEYS) || (onControl && onControl.matches("input, textarea, select"))) return;
      e.preventDefault();
      held.add(e.code);
      sync();
    };
    const up = (e: KeyboardEvent) => { if (held.delete(e.code)) sync(); };
    const clear = () => { held.clear(); sync(); };
    addEventListener("keydown", down);
    addEventListener("keyup", up);
    addEventListener("blur", clear);
    return () => {
      removeEventListener("keydown", down);
      removeEventListener("keyup", up);
      removeEventListener("blur", clear);
    };
  }, [router, backdrop]);

  return (
    <div className={styles.world} data-status={status} data-backdrop={backdrop}>
      <canvas
        ref={canvasRef}
        className={styles.canvas}
        role="img"
        aria-label="저녁 햇살이 드는 폴리랜드 광장"
        onPointerDown={(e) => !backdrop && worldRef.current?.walkTo(e.clientX, e.clientY)}
      />
      {!backdrop && status !== "failed" && (
        <nav className={styles.signs} aria-label="광장 건물">
          {DESTINATIONS.map(({ href, title, icon }, i) => (
            <Link key={href} href={href} ref={(el) => { signRefs.current[i] = el; }} className={styles.sign} data-near={near === href}>
              <PixelIcon name={icon} size={24} />
              <span>{title}</span>
              {near === href && <kbd>Enter</kbd>}
            </Link>
          ))}
        </nav>
      )}
      {status === "loading" && <p className={styles.notice} role="status">광장에 불을 켜는 중</p>}
      {!backdrop && status === "failed" && <p className={styles.notice} role="alert">이 브라우저에서는 광장을 그릴 수 없어요. 아래 메뉴로 이동해 주세요.</p>}
    </div>
  );
}
