"use client";

import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { findGame } from "@/games/catalog";
import { GameShell } from "@/games/GameShell";
import { HOW_TO } from "@/games/howTo";
import { AvatarPreview } from "@/ui/AvatarPreview";
import ui from "@/ui/controls.module.css";
import Link from "@/ui/Link";
import styles from "@/world/inside.module.css";
import { ARCADE_YARD, beforeStation, CABINETS, OUTDOOR_GAMES } from "@/world/parlors";
import play from "@/world/play.module.css";
import { type Exhibit, RoomWorld } from "@/world/RoomWorld";
import { ROOMS } from "@/world/rooms";

export interface Cabinet { id: string; title: string; tagline: string; closed: boolean; best: string | null; /** 이번 주 1위 */ first: string | null }

export function ArcadeRoom({ items, me, cabinets, start }: { items: readonly string[]; me: string; cabinets: readonly Cabinet[]; start?: { x: number; z: number } }) {
  const router = useRouter();
  const [open, setOpen] = useState<string | null>(null), [playing, setPlaying] = useState<Cabinet | null>(null);
  const chosen = cabinets.find((c) => c.id === open), side = (CABINETS.find((c) => c.id === open)?.x ?? (open ? ARCADE_YARD.x : 0)) > 5 ? "left" : "right";
  const exhibits: Exhibit[] = [
    ...CABINETS.map((s): Exhibit => { const c = cabinets.find((o) => o.id === s.id)!; return { id: s.id, title: c.title, note: c.closed ? "쉬는 중" : (c.best ?? "첫 도전"), at: beforeStation(s), tag: [s.x, s.tag, s.z] }; }),
    { id: ARCADE_YARD.id, title: "바깥 놀이", note: "게시판", at: beforeStation(ARCADE_YARD), tag: [ARCADE_YARD.x, ARCADE_YARD.tag, ARCADE_YARD.z] },
  ];
  // 새 기록이 이름표와 카드에 바로 보이게 다시 읽는다.
  const stop = () => { setPlaying(null); router.refresh(); };
  return (
    <RoomWorld room={ROOMS.arcade} shared="arcade" start={start} items={items} exhibits={exhibits} open={open} onOpen={setOpen} paused={!!playing} fallback={{ href: "/arcade", label: "게임 목록으로 보기" }}
      loadPlace={async () => (await import("@/world/stages/parlor")).arcadePlace()}>
      {chosen ? (
        <section className={styles.board} data-side={side} role="dialog" aria-label={chosen.title}>
          <header><h2>{chosen.title}</h2><p>{chosen.tagline}</p></header>
          <dl className={play.facts}>
            <div><dt>내 최고 기록</dt><dd>{chosen.best ?? "아직 없음"}</dd></div>
            <div><dt>이번 주 1위</dt><dd>{chosen.first ?? "비어 있어요"}</dd></div>
          </dl>
          <div className={styles.actions}>
            {chosen.closed ? <p className={styles.none}>지금은 쉬는 중이에요.</p> : <button type="button" className={ui.primary} onClick={() => setPlaying(chosen)}>여기서 하기</button>}
            <Link className={ui.secondary} href={`/arcade/${chosen.id}`}>기록과 보상</Link>
            <button type="button" className={ui.secondary} onClick={() => setOpen(null)}>닫기</button>
          </div>
        </section>
      ) : open === ARCADE_YARD.id ? (
        <section className={styles.board} data-side="left" role="dialog" aria-label="바깥 놀이">
          <header><h2>바깥 놀이</h2><p>바람을 맞으며 하는 놀이는 광장에 있어요.</p></header>
          <ul className={play.links}>
            {OUTDOOR_GAMES.map((id) => <li key={id} className={styles.free}><Link href={`/arcade/${id}`}><b>{findGame(id)!.title}</b><span>{findGame(id)!.tagline}</span></Link></li>)}
            <li className={styles.free}><Link href="/yut"><b>윷놀이</b><span>편을 갈라 다 함께</span></Link></li>
          </ul>
          <div className={styles.actions}><button type="button" className={ui.secondary} onClick={() => setOpen(null)}>닫기</button></div>
        </section>
      ) : <p className={styles.hint}><span className={styles.keys}>기계 앞에서 Enter를 누르면 놀 수 있어요</span><span className={styles.touch}>이름표를 누르면 놀 수 있어요</span></p>}
      {playing && <Play game={playing} items={items} me={me} onStop={stop} />}
    </RoomWorld>
  );
}

/** 기계 앞에 선 채로 노는 화면 */
function Play({ game, items, me, onStop }: { game: Cabinet; items: readonly string[]; me: string; onStop(): void }) {
  const box = useRef<HTMLDivElement>(null), back = useRef<HTMLElement | null>(null);
  const restore = useEffectEvent(() => back.current?.focus());
  useEffect(() => { back.current = document.activeElement as HTMLElement | null; box.current?.focus(); return () => restore(); }, []);
  return (
    <div ref={box} className={play.play} role="dialog" aria-modal="true" aria-label={`${game.title} 하기`} tabIndex={-1}>
      <header><h2>{game.title}</h2><button type="button" className={ui.secondary} onClick={onStop}>기계에서 물러나기</button></header>
      <div className={play.ground}>
        {/* 반응속도는 재는 동안 화면이 조용해야 해서 멈춘 모습을 보인다. */}
        <section className={play.me} aria-label="내 캐릭터"><AvatarPreview items={items} scale={3} scenery animated={game.id !== "reaction"} /><p>{me}</p></section>
        <GameShell gameId={game.id} howTo={HOW_TO[game.id] ?? []} avatar={items} />
      </div>
    </div>
  );
}
