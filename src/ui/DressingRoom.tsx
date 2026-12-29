"use client";

import type { ReactNode } from "react";
import { DRAWN_SLOTS, DRESS_SLOTS, findItem, isMasked, RARITY_NAMES, titleOf, type DressSlot } from "@/modules/avatar/catalog";
import { type Kind, kindOf, KINDS } from "@/modules/avatar/kinds";
import { lookPerk, MOST_PERK, perkOf } from "@/modules/avatar/perks";
import { ItemPicture } from "./AvatarPreview";
import { TurnableAvatar } from "./TurnableAvatar";
import type { ListView } from "./views";
import styles from "./dressing.module.css";

/** 의상실과 상점의 공통 배치: 한쪽에 내 캐릭터, 한쪽에 칸별 아이템. */
export function DressingRoom({ worn, panel, children }: { worn: readonly string[]; panel: ReactNode; children: ReactNode }) {
  const title = titleOf(worn), perk = lookPerk(worn);
  return (
    <div className={styles.room}>
      <section className={styles.stage} aria-label="내 모습">
        <TurnableAvatar items={worn} scale={6} scenery />
        <div className={styles.panel}>{title && <strong className={styles.title}>{title}</strong>}{perk > 0 && <p className={styles.perk}>이 차림으로 게임하면 포인트 +{perk}%{perk === MOST_PERK && " (최대)"}</p>}{panel}{isMasked(worn) && <p>탈이 머리와 얼굴을 가리고 있어요. 안경 칸에서 벗을 수 있어요.</p>}</div>
      </section>
      <div className={styles.shelf}>{children}</div>
    </div>
  );
}

export type SlotFilter = DressSlot | "all";
export function SlotTabs({ value, onChange, withAll = false }: { value: SlotFilter; onChange(slot: SlotFilter): void; withAll?: boolean }) {
  const slots: readonly (readonly [SlotFilter, string])[] = withAll ? [["all", "전체"], ...DRAWN_SLOTS] : DRESS_SLOTS;
  return <ChoiceTabs label="아이템 종류" options={slots} value={value} onChange={onChange} />;
}

export function ChoiceTabs<T extends string>({ label, options, value, onChange }: { label: string; options: readonly (readonly [T, string])[]; value: T; onChange(value: T): void }) {
  return (
    <div className={styles.tabs} role="group" aria-label={label}>
      {options.map(([id, title]) => <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}>{title}</button>)}
    </div>
  );
}

/** 머리와 얼굴은 종류가 많아 갈래로 한 번 더 나눈다. ids에 있는 갈래만 보인다. */
export function KindTabs({ slot, ids, value, onChange }: { slot: string; ids: readonly string[]; value: KindFilter; onChange(kind: KindFilter): void }) {
  const here = new Set(ids.map(kindOf)), kinds = (KINDS[slot] ?? []).filter(([id]) => here.has(id));
  return kinds.length > 1 ? <ChoiceTabs label={slot === "hair" ? "머리 갈래" : "얼굴 갈래"} options={[["any", "모두"], ...kinds]} value={value} onChange={onChange} /> : null;
}
export type KindFilter = Kind | "any";
export const inKind = (id: string, kind: KindFilter) => kind === "any" || kindOf(id) === kind;

/** 지금 모습에 이 아이템을 걸친 그림을 보여 준다. */
export function ItemTile({ id, worn, selected, note, view, onSelect }: { id: string; view?: ListView; worn: readonly string[]; selected: boolean; note?: ReactNode; onSelect(): void }) {
  const item = findItem(id)!;
  return (
    <li>
      <button type="button" className={styles.tile} data-text={item.slot === "title" || undefined} aria-pressed={selected} onClick={onSelect}>
        {item.slot !== "title" && <ItemPicture worn={worn} slot={item.slot} id={id} view={view} />}
        <strong>{item.name}</strong>
        <small data-rarity={item.rarity}>{RARITY_NAMES[item.rarity]}</small>
        {perkOf(id) > 0 && <span className={styles.perk}>게임 포인트 +{perkOf(id)}%</span>}
        {note && <span className={styles.note}>{note}</span>}
      </button>
    </li>
  );
}

export const itemGrid = styles.grid;
export const tileClass = styles.tile;
