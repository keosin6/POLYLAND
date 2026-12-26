"use client";

import type { ReactNode } from "react";
import { DRAWN_SLOTS, DRESS_SLOTS, findItem, RARITY_NAMES, titleOf, wearItem, type DressSlot } from "@/modules/avatar/catalog";
import { AvatarPreview } from "./AvatarPreview";
import styles from "./dressing.module.css";

/** 의상실과 상점의 공통 배치: 한쪽에 내 캐릭터, 한쪽에 칸별 아이템. */
export function DressingRoom({ worn, panel, children }: { worn: readonly string[]; panel: ReactNode; children: ReactNode }) {
  const title = titleOf(worn);
  return (
    <div className={styles.room}>
      <section className={styles.stage} aria-label="내 모습">
        <AvatarPreview items={worn} scale={8} animated scenery />
        <div className={styles.panel}>{title && <strong className={styles.title}>{title}</strong>}{panel}</div>
      </section>
      <div className={styles.shelf}>{children}</div>
    </div>
  );
}

export type SlotFilter = DressSlot | "all";
export function SlotTabs({ value, onChange, withAll = false }: { value: SlotFilter; onChange(slot: SlotFilter): void; withAll?: boolean }) {
  const slots: readonly (readonly [SlotFilter, string])[] = withAll ? [["all", "전체"], ...DRAWN_SLOTS] : DRESS_SLOTS;
  return (
    <div className={styles.tabs} role="group" aria-label="아이템 종류">
      {slots.map(([slot, title]) => <button key={slot} type="button" aria-pressed={value === slot} onClick={() => onChange(slot)}>{title}</button>)}
    </div>
  );
}

/** 지금 모습에 이 아이템을 걸친 그림을 보여 준다. */
export function ItemTile({ id, worn, selected, note, onSelect }: { id: string; worn: readonly string[]; selected: boolean; note?: ReactNode; onSelect(): void }) {
  const item = findItem(id)!;
  const background = item.slot === "background";
  return (
    <li>
      <button type="button" className={styles.tile} data-text={item.slot === "title" || undefined} aria-pressed={selected} onClick={onSelect}>
        {item.slot !== "title" && <AvatarPreview items={wearItem(worn, id)} scale={background ? 2 : 3} scenery={background} />}
        <strong>{item.name}</strong>
        <small data-rarity={item.rarity}>{RARITY_NAMES[item.rarity]}</small>
        {note && <span className={styles.note}>{note}</span>}
      </button>
    </li>
  );
}

export const itemGrid = styles.grid;
export const tileClass = styles.tile;
