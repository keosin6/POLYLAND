"use client";

import Link from "@/ui/Link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { withJosa } from "@/lib/josa";
import { lookFromItems } from "@/modules/avatar/catalog";
import { loadSheets } from "@/modules/avatar/sprite";
import { findResident, RESIDENTS } from "@/modules/folk/catalog";
import type { FolkStatus } from "@/modules/folk/folk";
import { ChatBox } from "@/ui/ChatBox";
import { hearChat } from "@/ui/chat";
import { PixelIcon } from "@/ui/PixelIcon";
import { SoundButton } from "@/ui/SoundButton";
import { SPOTS, zoneAt } from "./map";
import { lastPlace, savePlace } from "./lastPlace";
import { PlazaMap } from "./PlazaMap";
import type { World } from "./scene";
import { loadChoice, loadFound, saveChoice, saveFound, type Quality, type QualityChoice } from "./quality";
import { createFootsteps } from "./footsteps";
import { QualityPanel, SoftwareNotice } from "./QualityPanel";
import { ResidentTalk, whereIs } from "./ResidentTalk";
import { createNames, createTags, ENTER_DISTANCE } from "./tags";
import { joinPlaza, type TogetherStatus } from "./together";
import { useWalkKeys } from "./useWalkKeys";
import styles from "./plaza.module.css";
import { sfx } from "@/ui/sound";

/** 이보다 먼 간판은 숨긴다. 다른 지역의 간판이 지평선에 몰려 겹치지 않게 한다. */
const SIGN_DISTANCE = 17;
/** 주민의 이름표가 뜨는 높이 */
const FOLK_NAME_Y = 2.2;
/** 주민의 이름이 보이는 거리, 심부름으로 찾는 주민의 이름이 보이는 거리, 혼잣말이 들리는 거리, 몸을 눌러 말을 걸 수 있는 거리 */
const FOLK_NAME = 11, FOLK_SOUGHT = 18, MURMUR = 7, REACH = 5;
/** 대화하다가 이만큼 걸어가면 대화가 끝난다. */
const WALK_AWAY = 2.5;
const folkKey = (id: string) => `folk:${id}`;

/** 지금 찾아가야 할 주민: 부탁이 있는 주민(!)과 물건을 기다리는 주민(?) */
const callsOf = (folk: FolkStatus) => folk.errands.flatMap((e) => (e.status === "done" ? [] : [{ ...e, resident: findResident(e.status === "open" ? e.giver : e.receiver)! }])).filter((e) => e.resident);
const markOf = (folk: FolkStatus, id: string) => { const call = callsOf(folk).find((c) => c.resident.id === id); return call && (call.status === "open" ? "!" : "?"); };

/** 오늘의 심부름. 물건을 맡았으면 받을 주민을, 아니면 부탁이 있는 주민을 알려 준다. */
function Errands({ folk }: { folk: FolkStatus }) {
  const calls = callsOf(folk), call = calls.find((c) => c.status === "carrying") ?? calls[0];
  if (!call) return <p>오늘의 심부름을 모두 마쳤어요</p>;
  const { resident, status, parcel } = call;
  return <p>심부름 {folk.errands.length - calls.length} / {folk.errands.length}, {status === "open" ? `${whereIs(resident)}의 ${withJosa(resident.name, "이", "가")} 찾아요` : `${whereIs(resident)}의 ${resident.name}에게 ${parcel} 전하기`}</p>;
}

/** items는 장착한 아이템 ID. backdrop이면 조작과 간판 없이 배경으로만 그린다. */
export function PlazaWorld({ items, folk: firstFolk, backdrop = false }: { items?: readonly string[]; folk?: FolkStatus; backdrop?: boolean }) {
  const itemKey = items?.join();
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const signRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const folkRefs = useRef<(HTMLButtonElement | null)[]>([]);
  /** 화면에 보이는 주민의 자리. 캐릭터를 눌렀는지 알아볼 때 쓴다. */
  const bodiesRef = useRef<{ id: string; x: number; top: number; bottom: number }[]>([]);
  const talkRef = useRef<{ id: string; x: number; z: number } | null>(null);
  const [folk, setFolk] = useState(firstFolk);
  const [talk, setTalk] = useState<string | null>(null);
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

  const endTalk = useCallback(() => {
    talkRef.current = null;
    worldRef.current?.talkTo(null);
    setTalk(null);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current!;
    let cancelled = false;
    let observer: ResizeObserver | undefined;
    let plaza: ReturnType<typeof joinPlaza> | undefined;
    const step = createFootsteps(), move = createTags(), names = createNames(namesRef.current, move);
    const deaf = hearChat((m) => names.say(m.mine ? "" : m.nickname, m.body));

    void (async () => {
      try {
        const look = itemKey === undefined ? null : lookFromItems(itemKey.split(","));
        const [{ createWorld }, { plazaPlace }] = await Promise.all([import("./scene"), import("./stages/plaza"), look && loadSheets(look)]);
        if (cancelled) return;
        let first = true;
        let title = "광장";
        const choice = loadChoice(), found = choice === "auto" ? loadFound() : choice;
        const signSpots = backdrop ? [] : SPOTS;
        const world = createWorld({
          canvas,
          place: plazaPlace,
          look,
          reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
          start: backdrop ? undefined : lastPlace(),
          quality: found,
          adaptive: choice === "auto",
          onQuality(now) { saveFound(now); setQuality({ choice: loadChoice(), now }); },
          onFrame(project, player, people, residents) {
            let closest: string | null = null;
            let best = ENTER_DISTANCE;
            signSpots.forEach(({ href, door: [x, z], signY }, i) => {
              const d = Math.hypot(player.x - x, player.z - z);
              const p = project(x, signY, z);
              const sign = signRefs.current[i];
              if (sign) move(sign, p.visible && d < SIGN_DISTANCE, p.x, p.y, "translate(-50%, -50%)");
              if (d < best) { best = d; closest = href; }
            });
            const bodies: typeof bodiesRef.current = [], clock = performance.now() / 1000;
            if (!backdrop) residents.forEach(({ x, z }, i) => {
              const tag = folkRefs.current[i], { id, murmurs } = RESIDENTS[i]!;
              if (!tag) return;
              const d = Math.hypot(player.x - x, player.z - z), p = project(x, FOLK_NAME_Y, z);
              move(tag, p.visible && d < (tag.dataset.mark ? FOLK_SOUGHT : FOLK_NAME), p.x, p.y, "translate(-50%, -100%)");
              if (d < best) { best = d; closest = folkKey(id); }
              if (p.visible && d < REACH) bodies.push({ id, x: p.x, top: p.y, bottom: project(x, 0, z).y });
              // 혼잣말은 저마다 다른 때에 잠깐씩 떠오른다.
              const beat = clock / 12 + i * 0.37, say = d < MURMUR && beat % 1 < 0.35 && talkRef.current?.id !== id ? murmurs[Math.floor(beat) % murmurs.length]! : "";
              if ((tag.dataset.say ?? "") !== say) { if (say) tag.dataset.say = say; else delete tag.dataset.say; }
            });
            bodiesRef.current = bodies;
            const spoken = talkRef.current;
            if (spoken && Math.hypot(player.x - spoken.x, player.z - spoken.z) > WALK_AWAY) endTalk();
            if (closest !== nearRef.current) { nearRef.current = closest; setNear(closest); }
            const others = names.place(people, project, player);
            placesRef.current = { me: { x: player.x, z: player.z }, others };
            const now = zoneAt(player.x, player.z)?.title;
            if (now && now !== title) { title = now; setZone(now); }
            if (pointerRef.current) worldRef.current?.walkTo(pointerRef.current.x, pointerRef.current.y);
            plaza?.move(player.x, player.z);
            if (!backdrop) step(player.x, player.z);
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
      deaf();
      names.clear();
      if (plaza) savePlace(placesRef.current.me);
      worldRef.current?.dispose();
      worldRef.current = null;
    };
  }, [itemKey, backdrop, endTalk]);

  const choose = (choice: QualityChoice) => {
    saveChoice(choice);
    // 자동으로 돌아가면 보통에서 시작해 필요하면 더 낮춘다.
    const now = choice === "auto" ? (loadFound() ?? "medium") : choice;
    worldRef.current?.setQuality(now, choice === "auto");
    setQuality({ choice, now });
  };
  const startTalk = (id: string) => {
    if (!folk) return;
    pointerRef.current = null;
    talkRef.current = { id, ...placesRef.current.me };
    worldRef.current?.talkTo(id);
    // 주민마다 목소리의 높이가 다르다.
    sfx("talk", { pitch: 0.8 + (RESIDENTS.findIndex((r) => r.id === id) % 7) * 0.1 });
    setTalk(id);
  };
  const openMap = () => { pointerRef.current = null; setMap(placesRef.current); };

  useWalkKeys(!backdrop, (x, z) => worldRef.current?.setDirection(x, z), () => {
    const near = nearRef.current;
    if (!near || talkRef.current) return false;
    if (near.startsWith("folk:")) startTalk(near.slice(5)); else { sfx("door"); router.push(near); }
    return true;
  });

  return (
    <div className={styles.world} data-status={status} data-backdrop={backdrop}>
      <canvas
        ref={canvasRef}
        className={styles.canvas}
        role="img"
        aria-label="저녁 햇살이 드는 폴리랜드"
        onPointerDown={(e) => {
          if (backdrop || !e.isPrimary) return;
          const rect = e.currentTarget.getBoundingClientRect(), px = e.clientX - rect.left, py = e.clientY - rect.top;
          const body = bodiesRef.current.find((b) => py > b.top && py < b.bottom + 6 && Math.abs(px - b.x) < (b.bottom - b.top) * 0.36);
          if (body) { startTalk(body.id); return; }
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
            <Link key={href} href={href} ref={(el) => { signRefs.current[i] = el; }} className={styles.sign} data-door data-near={near === href}>
              <PixelIcon name={icon} size={24} />
              <span>{title}</span>
              {near === href && <kbd>Enter</kbd>}
            </Link>
          ))}
        </nav>
      )}
      {folk && status !== "failed" && (
        <nav className={styles.folk} aria-label="주민">
          {RESIDENTS.map(({ id, name }, i) => (
            <button key={id} type="button" ref={(el) => { folkRefs.current[i] = el; }} data-near={near === folkKey(id)} data-mark={markOf(folk, id)} onClick={() => startTalk(id)}>
              {name}{near === folkKey(id) && <kbd>Enter</kbd>}
            </button>
          ))}
        </nav>
      )}
      {!backdrop && status !== "loading" && <ChatBox walking asks={status === "failed"} />}
      {talk && folk && <ResidentTalk key={talk} resident={findResident(talk)!} status={folk} onStatus={setFolk} onPoints={() => router.refresh()} onClose={endTalk} />}
      {!backdrop && status === "ready" && (
        <div className={styles.whereabouts}>
          <div className={styles.tools}>
            <button type="button" className={styles.quiet} onClick={() => { pointerRef.current = null; setPanel(worldRef.current!.report()); }}>화질</button>
            <SoundButton className={styles.quiet} />
            <button type="button" data-guide="map" onClick={openMap}>지도</button>
          </div>
          <p role="status">{zone}, {together.resting ? "오늘은 함께 걷기를 쉬어요" : together.others ? `${together.others}명과 함께 있어요` : "지금은 혼자예요"}</p>
          {folk && <Errands folk={folk} />}
        </div>
      )}
      {!backdrop && status === "ready" && software && <SoftwareNotice />}
      {panel && quality && <QualityPanel {...quality} report={panel} onChoose={choose} onClose={() => setPanel(null)} />}
      {map && <PlazaMap me={map.me} others={map.others} calls={folk ? callsOf(folk) : []} onTravel={(x, z) => worldRef.current?.travel(x, z)} onClose={() => setMap(null)} />}
      {status === "loading" && <p className={styles.notice} role="status">광장에 불을 켜는 중</p>}
      {!backdrop && status === "failed" && <p className={styles.notice} role="alert">이 브라우저에서는 광장을 그릴 수 없어요. 아래 메뉴로 이동해 주세요.</p>}
    </div>
  );
}
