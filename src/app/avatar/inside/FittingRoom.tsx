"use client";

import { useState } from "react";
import { DRAWN_SLOTS, findItem, isMasked, ITEMS, type DressSlot } from "@/modules/avatar/catalog";
import { lookPerk } from "@/modules/avatar/perks";
import { loadSheets } from "@/modules/avatar/sprite";
import ui from "@/ui/controls.module.css";
import { ChoiceTabs, SlotTabs } from "@/ui/DressingRoom";
import card from "@/world/card.module.css";
import styles from "@/world/inside.module.css";
import { byPride } from "@/world/library";
import { type Exhibit, RoomWorld } from "@/world/RoomWorld";
import { BEFORE_MIRROR, beforeCloset, CLOSETS, MIRROR, MIRROR_ID, WARDROBE } from "@/world/wardrobe";
import { Choices, Colors, hasColors } from "../Shelf";
import { useWardrobe } from "../useWardrobe";
import own from "./fitting.module.css";

const nameOf = (slot: DressSlot) => DRAWN_SLOTS.find(([id]) => id === slot)![1];
const TABS = [["items", "아이템"], ["color", "색"]] as const;

/** 옷장 앞에서 갈아입고 거울에 비춰 보는 방. 옷장은 그 종류만, 거울은 칭호까지 모든 칸을 고를 수 있다. */
export function FittingRoom({ owned, equipped }: { owned: readonly string[]; equipped: readonly string[] }) {
  const [open, setOpen] = useState<string | null>(null), [turns, setTurns] = useState(0), [tab, setTab] = useState<(typeof TABS)[number][0]>("items");
  const wardrobe = useWardrobe(owned, equipped), { worn, slot, dirty, pending, message } = wardrobe;
  const mine = (of: DressSlot) => ITEMS.filter((i) => i.slot === of && owned.includes(i.id));
  const exhibits: Exhibit[] = [
    { id: MIRROR_ID, title: "거울", note: "비춰 보기", at: BEFORE_MIRROR, tag: [MIRROR.x, MIRROR.h + 0.9, MIRROR.z] },
    ...CLOSETS.map((c): Exhibit => ({ id: c.slot, title: nameOf(c.slot), note: `${mine(c.slot).length}개`, at: beforeCloset(c), tag: c.kind === "wall" ? [c.x, 5.55, c.z] : [c.x, 2.4, c.z] })),
  ];
  const show = (next: DressSlot) => { wardrobe.show(next); setTab("items"); };
  const visit = (id: string | null) => { if (id && id !== open && id !== MIRROR_ID) show(id as DressSlot); setOpen(id); };
  const side = (exhibits.find((e) => e.id === open)?.at[0] ?? 0) > 6 ? "left" : "right", colors = hasColors(wardrobe), perk = lookPerk(worn);
  const buttons = (
    <>
      <button type="button" className={ui.primary} onClick={wardrobe.save} disabled={!dirty || pending}>{pending ? "저장하는 중" : "저장하기"}</button>
      {dirty && !pending && <button type="button" className={ui.secondary} onClick={wardrobe.undo}>되돌리기</button>}
    </>
  );
  return (
    <RoomWorld room={WARDROBE} items={equipped} trying={worn} turns={turns} lift={open === MIRROR_ID ? 0.25 : 0.17} exhibits={exhibits} open={open} onOpen={visit} fallback={{ href: "/avatar", label: "의상실 목록으로 보기" }}
      loadPlace={async () => {
        const [{ wardrobePlace }] = await Promise.all([import("@/world/stages/wardrobe"), loadSheets({ parts: owned.flatMap((id) => findItem(id)?.part ?? []), colors: { hair: "", eyes: "", skin: "" } })]);
        // 지금 입은 것과 귀한 것부터 옷장에 건다.
        return wardrobePlace({ goods: Object.fromEntries(CLOSETS.map((c) => [c.slot, byPride(mine(c.slot).map((i) => ({ ...i, owned: equipped.includes(i.id) }))).map((i) => i.id)])) });
      }}>
      {open ? (
        <section className={`${styles.board} ${card.card} ${own.card}`} data-side={side} role="dialog" aria-label={open === MIRROR_ID ? "거울" : `${nameOf(open as DressSlot)} 옷장`}>
          <header className={card.head}>
            <h2>{open === MIRROR_ID ? "거울" : nameOf(open as DressSlot)}</h2>
            <p role={message ? (message.error ? "alert" : "status") : undefined}>{message?.text ?? (dirty ? "아직 저장하지 않았어요." : "지금 광장에서 보이는 모습이에요.")}{perk > 0 && ` 게임 포인트 +${perk}%`}</p>
          </header>
          {open === MIRROR_ID && <div className={own.slots}><SlotTabs value={slot} onChange={(next) => { if (next !== "all") show(next); }} /></div>}
          {colors && <div className={own.modes}><ChoiceTabs label="바꿀 것" options={TABS} value={tab} onChange={(next) => setTab(next as typeof tab)} /></div>}
          {colors && tab === "color" ? <div className={own.colors}><Colors wardrobe={wardrobe} /></div> : <Choices wardrobe={wardrobe} listClass={card.goods} tabsClass={card.kinds} />}
          {isMasked(worn) && <p className={own.masked}>탈이 머리와 얼굴을 가리고 있어요. 안경 칸에서 벗을 수 있어요.</p>}
          <div className={`${styles.actions} ${card.actions}`}>
            {buttons}
            <button type="button" className={ui.secondary} onClick={() => setTurns((n) => n + 1)}>돌아보기</button>
            <button type="button" className={ui.secondary} onClick={() => setOpen(null)}>닫기</button>
          </div>
        </section>
      ) : dirty ? (
        <div className={own.unsaved}><p role="status">갈아입은 모습을 아직 저장하지 않았어요.</p>{buttons}</div>
      ) : <p className={styles.hint}><span className={styles.keys}>옷장 앞에서 Enter를 누르면 갈아입을 수 있어요</span><span className={styles.touch}>이름표를 누르면 갈아입을 수 있어요</span></p>}
    </RoomWorld>
  );
}
