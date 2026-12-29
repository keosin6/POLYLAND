"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { boxOf } from "@/modules/avatar/boxes";
import { DRAWN_SLOTS, findItem } from "@/modules/avatar/catalog";
import { setPieces, THEME_SETS } from "@/modules/avatar/sets";
import { dressedIn } from "@/modules/avatar/showcase";
import ui from "@/ui/controls.module.css";
import Link from "@/ui/Link";
import styles from "@/world/inside.module.css";
import { BEFORE_LECTERN, beforeDoor, DOOR, isWing, LECTERN, LOBBY, PEDESTALS } from "@/world/library";
import { type Exhibit, RoomWorld } from "@/world/RoomWorld";
import own from "./library.module.css";

export interface LibraryEntry { id: string; /** 얻은 때 */ at: number | null; gone: boolean }
const BOOK = "book";

export function LibraryRoom({ worn, entries, from }: { worn: readonly string[]; entries: readonly LibraryEntry[]; from?: string }) {
  const [open, setOpen] = useState<string | null>(null), router = useRouter();
  const owned = new Set(entries.flatMap((e) => (e.at ? [e.id] : []))), total = entries.filter((e) => e.at || !e.gone).length, rate = owned.size / Math.max(1, total);
  // 많이 모은 세트부터 마네킹이 입는다. 모은 것만 걸친다.
  const sets = THEME_SETS.map((set) => { const ids = setPieces(set); return { set, ids, got: ids.filter((id) => owned.has(id)).length }; })
    .filter((s) => s.got).sort((a, b) => b.got / b.ids.length - a.got / a.ids.length).slice(0, PEDESTALS.length);
  const exhibits: Exhibit[] = [
    { id: BOOK, title: "내 도감", note: `${owned.size} / ${total}`, at: BEFORE_LECTERN, tag: [LECTERN.x, 2.9, LECTERN.z] },
    ...DRAWN_SLOTS.filter(([slot]) => isWing(slot)).map(([slot, title]): Exhibit => {
      const list = entries.filter((e) => findItem(e.id)!.slot === slot), at = beforeDoor(slot as never);
      return { id: slot, title, note: `${list.filter((e) => e.at).length} / ${list.length}`, at, tag: [at[0], DOOR.h + 0.15, -7] };
    }),
    ...sets.map(({ set, got, ids }, i): Exhibit => { const { x, z } = PEDESTALS[i]!; return { id: set.id, title: set.name, note: `${got} / ${ids.length}`, at: [x, z + 1.75], tag: [x, 3.1, z] }; }),
  ];
  const visit = (id: string | null) => { if (id && isWing(id)) router.push(`/collection/inside/${id}`); else setOpen(id); };
  const shown = sets.find((s) => s.set.id === open), side = (exhibits.find((e) => e.id === open)?.at[0] ?? 0) > 6 ? "left" : "right";
  const recent = entries.filter((e) => e.at).sort((a, b) => b.at! - a.at!).slice(0, 3);
  const start = from && isWing(from) ? { x: beforeDoor(from)[0], z: -4.6 } : undefined;
  return (
    <RoomWorld room={LOBBY} items={worn} start={start} exhibits={exhibits} open={open} onOpen={visit} fallback={{ href: "/collection", label: "도감 목록으로 보기" }}
      loadPlace={async () => (await import("@/world/stages/library")).lobbyPlace({ percent: rate, sets: PEDESTALS.map((_, i) => (sets[i] ? dressedIn(sets[i].ids.filter((id) => owned.has(id)), i) : null)) })}>
      {open === BOOK ? (
        <section className={styles.board} data-side={side} role="dialog" aria-label="내 도감">
          <header><h2>내 도감</h2><p>{total}개 가운데 {owned.size}개를 모았어요. {Math.floor(rate * 100)}%예요.</p></header>
          <nav className={own.wings} aria-label="전시실">{DRAWN_SLOTS.map(([slot, title]) => <Link key={slot} href={`/collection/inside/${slot}`}>{title}</Link>)}</nav>
          <h3 className={own.label}>최근에 얻은 것</h3>
          <ul className={own.pieces}>{recent.map((e) => <li key={e.id} data-owned="true">{findItem(e.id)!.name}</li>)}</ul>
          <div className={styles.actions}><Link href="/collection" className={ui.primary}>전체 목록</Link><Link href="/collection?tab=achievements" className={ui.secondary}>업적</Link><button type="button" className={ui.secondary} onClick={() => setOpen(null)}>닫기</button></div>
        </section>
      ) : shown ? (
        <section className={styles.board} data-side={side} role="dialog" aria-label={shown.set.name}>
          <header><h2>{shown.set.name}</h2><p>{shown.got === shown.ids.length ? "한 벌을 다 모았어요!" : `${shown.ids.length}개 가운데 ${shown.got}개를 모았어요. 마네킹은 모은 것만 걸쳐요.`}</p></header>
          <ul className={own.pieces}>{setPieces(shown.set).map((id) => <li key={id} data-owned={owned.has(id)}>{findItem(id)!.name}{!owned.has(id) && ` · ${boxOf(id)!.name}`}</li>)}</ul>
          <div className={styles.actions}>{shown.got < shown.ids.length && <Link href={`/gacha#${boxOf(shown.ids.find((id) => !owned.has(id))!)!.id}`} className={ui.primary}>뽑으러 가기</Link>}<Link href="/collection?tab=sets" className={ui.secondary}>모든 세트</Link><button type="button" className={ui.secondary} onClick={() => setOpen(null)}>닫기</button></div>
        </section>
      ) : <p className={styles.hint}><span className={styles.keys}>문 앞에서 Enter를 누르면 그 전시실로 들어가요</span><span className={styles.touch}>내 도감을 누르면 전시실을 고를 수 있어요</span></p>}
    </RoomWorld>
  );
}
