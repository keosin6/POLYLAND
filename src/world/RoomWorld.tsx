"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useEffectEvent, useRef, useState } from "react";
import { lookFromItems } from "@/modules/avatar/catalog";
import { loadSheets } from "@/modules/avatar/sprite";
import { ChatBox } from "@/ui/ChatBox";
import { hearChat } from "@/ui/chat";
import Link from "@/ui/Link";
import { savePlace } from "./lastPlace";
import { loadChoice, loadFound, saveFound } from "./quality";
import type { Room, SpaceId } from "./rooms";
import type { World } from "./scene";
import type { Place } from "./stage";
import { createNames, createTags, ENTER_DISTANCE } from "./tags";
import { joinPlaza, type TogetherStatus } from "./together";
import { useWalkKeys } from "./useWalkKeys";
import plaza from "./plaza.module.css";
import styles from "./room.module.css";
import { sfx } from "@/ui/sound";
import { SoundButton } from "@/ui/SoundButton";
import { createFootsteps } from "./footsteps";

/** 방 안에서 다가가 볼 수 있는 것 */
export interface Exhibit { id: string; title: string; note?: string; /** 다가서는 자리 */ at: readonly [x: number, z: number]; /** 이름표가 뜨는 자리 */ tag: readonly [x: number, y: number, z: number] }

const PLAZA = { href: "/", label: "광장으로 나가기" };
const EXIT = "exit", TAG_DISTANCE = 13, EXIT_TAG = 2.6, REACH = 2.1, WALK_AWAY = 3.4;

/**
 * 건물 안을 걸어 다니는 화면. 캐릭터와 함께 걷기는 광장과 같고, 방의 그림은 loadPlace가 가져온다.
 * loadPlace와 exhibits는 방에 있는 동안 바뀌지 않는다.
 */
export function RoomWorld({ room, shared, start, exit = PLAZA, items, trying, turns = 0, lift, exhibits, loadPlace, open, onOpen, paused = false, fallback, children }: {
  room: Room;
  /** 같은 방에 있는 사람을 서로 보여 준다. 없으면 나만의 방이고 서버에 위치를 보내지 않는다. */
  shared?: SpaceId;
  /** 처음 서는 자리. 없으면 방의 문 앞이다. */
  start?: { x: number; z: number };
  /** 문으로 나가면 가는 곳 */
  exit?: { href: string; label: string };
  items: readonly string[];
  /** 걸쳐 보는 모습. 내 화면에서만 보이고, 없으면 입고 있는 모습이다. */
  trying?: readonly string[];
  /** 하나 늘 때마다 내 캐릭터가 제자리에서 돌아선다. */
  turns?: number;
  /** 좁은 화면에서 전시를 볼 때 캐릭터를 더 올려 보이는 정도(화면 높이의 비율) */
  lift?: number;
  exhibits: readonly Exhibit[];
  loadPlace(): Promise<Place>;
  /** 보고 있는 전시. 멀어지면 저절로 닫힌다. */
  open: string | null;
  onOpen(id: string | null): void;
  /** 화면을 덮는 연출이 나오는 동안 방을 그리지 않는다. */
  paused?: boolean;
  /** 걷지 않고 한눈에 보는 화면. 3D를 그릴 수 없을 때도 이리로 안내한다. */
  fallback: { href: string; label: string };
  children?: ReactNode;
}) {
  const roomId = room.id, wornKey = (trying ?? items).join();
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement>(null), namesRef = useRef<HTMLDivElement>(null), tagRefs = useRef<(HTMLElement | null)[]>([]);
  const worldRef = useRef<World | null>(null), nearRef = useRef<string | null>(null), pointerRef = useRef<{ x: number; y: number } | null>(null), openRef = useRef(open), dressedRef = useRef(""), pausedRef = useRef(paused), lastRef = useRef(start);
  const [near, setNear] = useState<string | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [together, setTogether] = useState<TogetherStatus>({ others: 0, resting: false });
  useEffect(() => {
    openRef.current = open;
    // 좁은 화면에서는 전시의 글이 아래쪽 절반을 덮는다.
    worldRef.current?.talkTo(open && matchMedia("(max-width: 720px)").matches ? open : null, lift);
  }, [open, lift]);
  /** 그림을 내려받는 사이에 또 갈아입었으면 마지막 모습만 입힌다. */
  const dress = useEffectEvent(async (key: string) => {
    if (!worldRef.current || dressedRef.current === key) return;
    dressedRef.current = key;
    const look = lookFromItems(key.split(","));
    await loadSheets(look);
    if (dressedRef.current === key) worldRef.current?.wear(look);
  });
  useEffect(() => { pausedRef.current = paused; worldRef.current?.setPaused(paused); }, [paused]);

  const spots = [...exhibits, { id: EXIT, title: exit.label, at: room.exit, tag: [room.exit[0], 0.9, room.exit[1]] as const }];
  const getWorn = useEffectEvent(() => wornKey), getPlace = useEffectEvent(loadPlace), close = useEffectEvent(() => onOpen(null)), getSpots = useEffectEvent(() => spots), getOutside = useEffectEvent(() => room.outside);
  useEffect(() => {
    const step = createFootsteps(), outside = getOutside(), canvas = canvasRef.current!, move = createTags(), names = createNames(namesRef.current, move), deaf = hearChat((m) => names.say(m.mine ? "" : m.nickname, m.body));
    let cancelled = false, observer: ResizeObserver | undefined, group: ReturnType<typeof joinPlaza> | undefined;
    void (async () => {
      try {
        const wornAt = getWorn(), look = lookFromItems(wornAt.split(",")), all = getSpots();
        const [{ createWorld }, place] = await Promise.all([import("./scene"), getPlace(), loadSheets(look)]);
        if (cancelled) return;
        const choice = loadChoice(), found = choice === "auto" ? loadFound() : choice;
        let first = true;
        const world = createWorld({
          canvas, place, look, start: lastRef.current, quality: found, adaptive: choice === "auto", onQuality: saveFound,
          reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
          onFrame(project, player, people) {
            lastRef.current = { x: player.x, z: player.z };
            let closest: string | null = null, best = REACH;
            all.forEach(({ id, at, tag }, i) => {
              const el = tagRefs.current[i], d = Math.hypot(player.x - at[0], player.z - at[1]), p = project(...tag);
              if (el) move(el, p.visible && (id === EXIT ? d < EXIT_TAG : Math.abs(player.x - at[0]) < TAG_DISTANCE), p.x, p.y, "translate(-50%, -100%)");
              if (d < best && (id !== EXIT || d < ENTER_DISTANCE)) { best = d; closest = id; }
              if (openRef.current === id && d > WALK_AWAY) { openRef.current = null; close(); }
            });
            if (closest !== nearRef.current) { nearRef.current = closest; setNear(closest); }
            names.place(people, project, player);
            if (pointerRef.current) worldRef.current?.walkTo(pointerRef.current.x, pointerRef.current.y);
            group?.move(player.x, player.z);
            step(player.x, player.z);
            if (first) { first = false; setStatus("ready"); }
          },
        });
        worldRef.current = world;
        world.setPaused(pausedRef.current);
        dressedRef.current = wornAt;
        void dress(getWorn());
        if (shared) group = joinPlaza({ room: shared, setPeople: (people) => worldRef.current?.setPeople(people), onStatus: setTogether });
        const resize = () => world.resize(canvas.clientWidth, canvas.clientHeight);
        observer = new ResizeObserver(resize);
        observer.observe(canvas);
        resize();
      } catch (error) {
        console.error("방을 그리지 못했습니다", error);
        if (!cancelled) setStatus("failed");
      }
    })();
    return () => {
      cancelled = true;
      observer?.disconnect();
      group?.stop();
      deaf();
      names.clear();
      // 광장으로 돌아가면 이 건물 문 앞에 선다.
      savePlace(outside);
      worldRef.current?.dispose();
      worldRef.current = null;
    };
  }, [roomId, shared]);
  // 갈아입어도 방을 다시 짓지 않고 캐릭터만 바꾼다.
  useEffect(() => { void dress(wornKey); }, [wornKey]);
  useEffect(() => { if (turns) worldRef.current?.spin(); }, [turns]);

  /** 멀리 있는 것을 누르면 그 앞으로 걸어가지 않고 바로 옮겨 선다. */
  const visit = (id: string) => {
    const spot = exhibits.find((e) => e.id === id)!;
    pointerRef.current = null;
    if (nearRef.current !== id) worldRef.current?.travel(spot.at[0], spot.at[1]);
    onOpen(id);
  };
  useWalkKeys(!paused, (x, z) => worldRef.current?.setDirection(x, z), () => {
    const near = nearRef.current;
    if (!near || near === openRef.current) return false;
    if (near === EXIT) { sfx("door"); router.push(exit.href); } else visit(near);
    return true;
  });

  return (
    <div className={plaza.world} data-status={status} data-room={roomId}>
      <canvas
        ref={canvasRef}
        className={plaza.canvas}
        role="img"
        aria-label={`${room.title} 안`}
        onPointerDown={(e) => {
          if (!e.isPrimary) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          pointerRef.current = { x: e.clientX, y: e.clientY };
          worldRef.current?.walkTo(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => { if (pointerRef.current && e.isPrimary) pointerRef.current = { x: e.clientX, y: e.clientY }; }}
        onPointerUp={() => { pointerRef.current = null; }}
        onPointerCancel={() => { pointerRef.current = null; }}
      />
      <div ref={namesRef} className={plaza.names} aria-hidden="true" />
      {status !== "failed" && (
        <nav className={`${plaza.folk} ${styles.tags}`} aria-label="전시">
          {exhibits.map(({ id, title, note }, i) => (
            <button key={id} type="button" ref={(el) => { tagRefs.current[i] = el; }} data-near={near === id} aria-expanded={open === id} onClick={() => visit(id)}>
              <b>{title}</b>{note && <span>{note}</span>}
            </button>
          ))}
          <Link href={exit.href} ref={(el) => { tagRefs.current[exhibits.length] = el; }} data-near={near === EXIT} data-exit data-door><b>{exit.label}</b></Link>
        </nav>
      )}
      <header className={styles.top}>
        <h1>{room.title}</h1>
        {status === "ready" && shared && <p role="status">{together.resting ? "오늘은 함께 걷기를 쉬어요" : together.others ? `${together.others}명과 함께 있어요` : "지금은 혼자예요"}</p>}
        {status !== "failed" && <Link href={fallback.href} data-list>목록</Link>}
        <SoundButton className={styles.sound} />
        <Link href={exit.href} data-door>나가기</Link>
      </header>
      {status !== "loading" && !paused && <ChatBox walking asks={!shared || status === "failed"} />}
      {children}
      {status === "loading" && <p className={plaza.notice} role="status">{room.title}의 문을 여는 중</p>}
      {status === "failed" && <p className={plaza.notice} role="alert">이 브라우저에서는 방 안을 그릴 수 없어요. <Link href={fallback.href}>{fallback.label}</Link></p>}
    </div>
  );
}
