"use client";

import Link from "@/ui/Link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { lookFromItems } from "@/modules/avatar/catalog";
import { loadSheets } from "@/modules/avatar/sprite";
import { PixelIcon } from "@/ui/PixelIcon";
import { SPOTS, zoneAt } from "./map";
import { PlazaMap } from "./PlazaMap";
import type { World } from "./scene";
import { loadChoice, loadFound, saveChoice, saveFound, type Quality, type QualityChoice } from "./quality";
import { QualityPanel, SoftwareNotice } from "./QualityPanel";
import { joinPlaza, type TogetherStatus } from "./together";
import styles from "./plaza.module.css";

const KEYS: Record<string, readonly [number, number]> = {
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0],
};
const ENTER_DISTANCE = 1.6;
/** 이보다 먼 간판은 숨긴다. 다른 지역의 간판이 지평선에 몰려 겹치지 않게 한다. */
const SIGN_DISTANCE = 17;
/** 이름표가 뜨는 높이 */
const NAME_Y = 2.45;
const PLACE_KEY = "polyland:place";

/** 건물이나 게임에 들어갔다 오면 나갔던 자리에서 다시 시작한다. */
const lastPlace = () => {
  try {
    const [x, z] = JSON.parse(sessionStorage.getItem(PLACE_KEY) ?? "[]") as unknown[];
    return Number.isFinite(x) && Number.isFinite(z) ? { x: x as number, z: z as number } : undefined;
  } catch {
    return undefined;
  }
};

/** items는 장착한 아이템 ID. backdrop이면 조작과 간판 없이 배경으로만 그린다. */
export function PlazaWorld({ items, backdrop = false }: { items?: readonly string[]; backdrop?: boolean }) {
  const itemKey = items?.join();
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const signRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const worldRef = useRef<World | null>(null);
  const namesRef = useRef<HTMLDivElement>(null);
  const nearRef = useRef<string | null>(null);
  /** 누르고 있는 손가락이나 마우스의 자리. 누르는 동안 계속 따라 걷는다. */
  const pointerRef = useRef<{ x: number; y: number } | null>(null);
  const placesRef = useRef<{ me: { x: number; z: number }; others: { x: number; z: number }[] }>({ me: { x: 0, z: 0 }, others: [] });
  const [map, setMap] = useState<typeof placesRef.current | null>(null);
  const [zone, setZone] = useState("광장");
  const [together, setTogether] = useState<TogetherStatus>({ others: 0, resting: false });
  const [near, setNear] = useState<string | null>(null);
  const [quality, setQuality] = useState<{ choice: QualityChoice; now: Quality } | null>(null);
  const [panel, setPanel] = useState<ReturnType<World["report"]> | null>(null);
  const [software, setSoftware] = useState(false);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");

  useEffect(() => {
    const canvas = canvasRef.current!;
    let cancelled = false;
    let observer: ResizeObserver | undefined;
    let plaza: ReturnType<typeof joinPlaza> | undefined;
    const names = new Map<string, HTMLElement>(), nameLayer = namesRef.current;

    void (async () => {
      try {
        const look = itemKey === undefined ? null : lookFromItems(itemKey.split(","));
        const [{ createWorld }] = await Promise.all([import("./scene"), look && loadSheets(look)]);
        if (cancelled) return;
        let first = true;
        let title = "광장";
        const choice = loadChoice(), found = choice === "auto" ? loadFound() : choice, moved = new Map<HTMLElement, string>();
        /** 화면 밖의 이름표는 옮기지 않고, 제자리인 것은 다시 쓰지 않는다. */
        const move = (el: HTMLElement, visible: boolean, x: number, y: number, anchor: string) => {
          const next = visible ? `translate(${Math.round(x)}px, ${Math.round(y)}px) ${anchor}` : "";
          if (moved.get(el) === next) return;
          moved.set(el, next);
          if (next) el.style.transform = next;
          el.style.visibility = next ? "visible" : "hidden";
        };
        const signSpots = backdrop ? [] : SPOTS;
        const world = createWorld({
          canvas,
          look,
          reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
          start: backdrop ? undefined : lastPlace(),
          quality: found,
          adaptive: choice === "auto",
          onQuality(now) { saveFound(now); setQuality({ choice: loadChoice(), now }); },
          onFrame(project, player, people) {
            let closest: string | null = null;
            let best = ENTER_DISTANCE;
            signSpots.forEach(({ href, door: [x, z], signY }, i) => {
              const d = Math.hypot(player.x - x, player.z - z);
              const p = project(x, signY, z);
              const sign = signRefs.current[i];
              if (sign) move(sign, p.visible && d < SIGN_DISTANCE, p.x, p.y, "translate(-50%, -50%)");
              if (d < best) { best = d; closest = href; }
            });
            if (closest !== nearRef.current) { nearRef.current = closest; setNear(closest); }
            const others: { x: number; z: number }[] = [], here = new Set<string>();
            for (const { nickname, x, z } of people) {
              others.push({ x, z });
              here.add(nickname);
              let name = names.get(nickname);
              if (!name) {
                name = document.createElement("span");
                name.textContent = nickname;
                nameLayer?.append(name);
                names.set(nickname, name);
              }
              const p = project(x, NAME_Y, z);
              move(name, p.visible, p.x, p.y, "translate(-50%, -100%)");
            }
            for (const [nickname, name] of names) if (!here.has(nickname)) { name.remove(); moved.delete(name); names.delete(nickname); }
            placesRef.current = { me: { x: player.x, z: player.z }, others };
            const now = zoneAt(player.x, player.z)?.title;
            if (now && now !== title) { title = now; setZone(now); }
            if (pointerRef.current) worldRef.current?.walkTo(pointerRef.current.x, pointerRef.current.y);
            plaza?.move(player.x, player.z);
            if (first) { first = false; setSoftware(world.report().software); setStatus("ready"); }
          },
        });
        worldRef.current = world;
        if (found) setQuality({ choice, now: found });
        if (!backdrop) plaza = joinPlaza({ setPeople: (people) => worldRef.current?.setPeople(people), onStatus: setTogether });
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
      plaza?.stop();
      for (const name of names.values()) name.remove();
      if (plaza) sessionStorage.setItem(PLACE_KEY, JSON.stringify([placesRef.current.me.x, placesRef.current.me.z]));
      worldRef.current?.dispose();
      worldRef.current = null;
    };
  }, [itemKey, backdrop]);

  const choose = (choice: QualityChoice) => {
    saveChoice(choice);
    // 자동으로 돌아가면 보통에서 시작해 필요하면 더 낮춘다.
    const now = choice === "auto" ? (loadFound() ?? "medium") : choice;
    worldRef.current?.setQuality(now, choice === "auto");
    setQuality({ choice, now });
  };
  const openMap = () => { pointerRef.current = null; setMap(placesRef.current); };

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
        aria-label="저녁 햇살이 드는 폴리랜드"
        onPointerDown={(e) => {
          if (backdrop || !e.isPrimary) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          pointerRef.current = { x: e.clientX, y: e.clientY };
          worldRef.current?.walkTo(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => { if (pointerRef.current && e.isPrimary) pointerRef.current = { x: e.clientX, y: e.clientY }; }}
        onPointerUp={() => { pointerRef.current = null; }}
        onPointerCancel={() => { pointerRef.current = null; }}
      />
      <div ref={namesRef} className={styles.names} aria-hidden="true" />
      {!backdrop && status !== "failed" && (
        <nav className={styles.signs} aria-label="둘러볼 곳">
          {SPOTS.map(({ href, title, icon }, i) => (
            <Link key={href} href={href} ref={(el) => { signRefs.current[i] = el; }} className={styles.sign} data-near={near === href}>
              <PixelIcon name={icon} size={24} />
              <span>{title}</span>
              {near === href && <kbd>Enter</kbd>}
            </Link>
          ))}
        </nav>
      )}
      {!backdrop && status === "ready" && (
        <div className={styles.whereabouts}>
          <div className={styles.tools}>
            <button type="button" className={styles.quiet} onClick={() => { pointerRef.current = null; setPanel(worldRef.current!.report()); }}>화질</button>
            <button type="button" onClick={openMap}>지도</button>
          </div>
          <p role="status">{zone}, {together.resting ? "오늘은 함께 걷기를 쉬어요" : together.others ? `${together.others}명과 함께 있어요` : "지금은 혼자예요"}</p>
        </div>
      )}
      {!backdrop && status === "ready" && software && <SoftwareNotice />}
      {panel && quality && <QualityPanel {...quality} report={panel} onChoose={choose} onClose={() => setPanel(null)} />}
      {map && <PlazaMap me={map.me} others={map.others} onTravel={(x, z) => worldRef.current?.travel(x, z)} onClose={() => setMap(null)} />}
      {status === "loading" && <p className={styles.notice} role="status">광장에 불을 켜는 중</p>}
      {!backdrop && status === "failed" && <p className={styles.notice} role="alert">이 브라우저에서는 광장을 그릴 수 없어요. 아래 메뉴로 이동해 주세요.</p>}
    </div>
  );
}
