"use client";

import { useState, useTransition } from "react";
import { saveMyLook } from "@/app/avatar/actions";
import { findItem, wearItem } from "@/modules/avatar/catalog";
import { loadSheets } from "@/modules/avatar/sprite";
import ui from "@/ui/controls.module.css";
import { ItemTile } from "@/ui/DressingRoom";
import Link from "@/ui/Link";
import card from "@/world/card.module.css";
import { listView } from "@/ui/views";
import styles from "@/world/inside.module.css";
import { beforeBay, type WingSlot, wingOf, wingRoom } from "@/world/library";
import { type Exhibit, RoomWorld } from "@/world/RoomWorld";
import own from "./wing.module.css";
import { sfx } from "@/ui/sound";

export interface WingItem { id: string; owned: boolean; rarity: string; /** 얻은 날이나 얻는 방법 */ text: string; href: string | null }

export interface WingKind { id: string; name: string; total: number; owned: number }

/** 좁은 화면에서 지금 갈래의 단추가 가운데에 오게 한다. */
const showCurrent = (nav: HTMLElement | null) => { const here = nav?.querySelector<HTMLElement>("[aria-current]"); if (nav && here) nav.scrollLeft = here.offsetLeft + here.offsetWidth / 2 - nav.clientWidth / 2; };

export function WingRoom({ slot, title, kind, kinds, goods, worn }: { slot: WingSlot; title: string; /** 갈래로 나눈 전시실이면 지금 갈래와 모든 갈래 */ kind: string | undefined; kinds: readonly WingKind[]; goods: readonly WingItem[]; worn: readonly string[] }) {
  const [open, setOpen] = useState<string | null>(null), [picked, setPicked] = useState<string | null>(null), [turns, setTurns] = useState(0);
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null), [pending, startTransition] = useTransition();
  const wing = wingOf(slot, goods.length), item = goods.find((g) => g.id === picked), trying = item ? wearItem(worn, item.id) : worn;
  const count = (list: readonly WingItem[]) => list.filter((g) => g.owned).length;
  const bays = wing.bays.map((bay, i) => ({ id: `bay-${i + 1}`, title: `${i + 1}번 진열장`, bay, list: goods.slice(bay.from, bay.to) }));
  const exhibits = bays.map(({ id, title, bay, list }): Exhibit => ({ id, title, note: `${count(list)} / ${list.length}`, at: beforeBay(bay), tag: [bay.x - wing.bay.w / 2 + 0.75, 0.12, -6.3] }));
  const here = bays.find((b) => b.id === open), pick = (id: string | null) => { setPicked(id); setMessage(null); };
  const visit = (id: string | null) => { if (id !== open) pick(null); setOpen(id); };
  const wear = () => startTransition(async () => {
    try { const result = await saveMyLook(trying); sfx(result.ok ? "wear" : "wrong"); setMessage(result.ok ? { error: false, text: "입었어요. 광장에서도 이 모습이에요." } : { error: true, text: result.message }); }
    catch { setMessage({ error: true, text: "서버에 연결하지 못했어요. 잠시 뒤 다시 시도해 주세요." }); }
  });
  return (
    <RoomWorld room={wingRoom(wing, title)} exit={{ href: `/collection/inside?from=${slot}`, label: "가운데 홀로 나가기" }} items={worn} trying={open ? trying : undefined} turns={turns} lift={0.17} exhibits={exhibits} open={open} onOpen={visit} fallback={{ href: "/collection", label: "도감 목록으로 보기" }}
      loadPlace={async () => {
        const [{ wingPlace }] = await Promise.all([import("@/world/stages/library"), loadSheets({ parts: goods.flatMap((g) => findItem(g.id)!.part ?? []), colors: { hair: "", eyes: "", skin: "" } })]);
        return wingPlace(wing, title, goods);
      }}>
      {here ? (
        <section className={`${styles.board} ${card.card}`} data-side={here.bay.x > 1 ? "left" : "right"} role="dialog" aria-label={here.title}>
          <header className={card.head}><h2>{here.title}</h2><p>고르면 그 자리에서 걸쳐 볼 수 있어요.</p><b>{count(here.list)} / {here.list.length}</b></header>
          <ul className={card.goods} key={open}>{here.list.map((g) => <ItemTile key={g.id} id={g.id} view={listView([slot])} worn={slot === "hair" ? worn.filter((id) => findItem(id)?.slot !== "hat") : worn} selected={g.id === picked} note={g.owned ? "보유 중" : undefined} onSelect={() => pick(g.id)} />)}</ul>
          <div className={card.chosen} aria-label="고른 물건">
            {item && <h3>{findItem(item.id)!.name}</h3>}
            {message ? <p className={message.error ? ui.error : undefined} role={message.error ? "alert" : "status"}>{message.text}</p> : <p>{item ? item.text : "아직 없는 것도 걸쳐 볼 수 있어요."}</p>}
          </div>
          <div className={`${styles.actions} ${card.actions}`}>
            {item?.owned && !worn.includes(item.id) && <button type="button" className={ui.primary} disabled={pending} onClick={wear}>{pending ? "입는 중" : "지금 입기"}</button>}
            {item?.href && <Link href={item.href} className={ui.primary}>{item.href === "/shop" ? "상점 가기" : "뽑으러 가기"}</Link>}
            <button type="button" className={ui.secondary} onClick={() => setTurns((n) => n + 1)}>돌아보기</button>
            <button type="button" className={ui.secondary} onClick={() => visit(null)}>닫기</button>
          </div>
        </section>
      ) : <>
        {kinds.length > 0 && <nav ref={showCurrent} className={own.kinds} aria-label="갈래">{kinds.map((k) => <Link key={k.id} href={`/collection/inside/${slot}?kind=${k.id}`} aria-current={k.id === kind ? "page" : undefined}>{k.name}<small>{k.owned} / {k.total}</small></Link>)}</nav>}
        <p className={styles.hint}><strong>{goods.length}개 가운데 {count(goods)}개</strong>를 모았어요. <span className={styles.keys}>진열장 앞에서 Enter를 누르면 자세히 볼 수 있어요</span><span className={styles.touch}>이름표를 누르면 자세히 볼 수 있어요</span></p>
      </>}
    </RoomWorld>
  );
}
