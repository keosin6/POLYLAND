"use client";

import Link from "@/ui/Link";
import { useState } from "react";
import { findItem } from "@/modules/avatar/catalog";
import type { ShopItem } from "@/modules/shop/shop";
import { DressingRoom, inKind, itemGrid, ItemTile, KindTabs, SlotTabs, type KindFilter, type SlotFilter } from "@/ui/DressingRoom";
import { listView, type ListView } from "@/ui/views";
import { DailyClock } from "./DailyClock";
import styles from "./shop.module.css";
import { noteOf, points, useShop } from "./useShop";

export function Shop({ items, daily, dailyLeft, equipped, balance, initialSlot }: { items: readonly ShopItem[]; daily: readonly ShopItem[]; dailyLeft: number; equipped: readonly string[]; balance: number; initialSlot: SlotFilter }) {
  const [slot, setSlot] = useState<SlotFilter>(initialSlot);
  const [kind, setKind] = useState<KindFilter>("any");
  const shop = useShop([...daily, ...items], equipped, balance);
  const inSlot = items.filter((i) => slot === "all" || findItem(i.id)!.slot === slot), shown = inSlot.filter((i) => inKind(i.id, kind));
  const tile = (item: ShopItem, view: ListView) => <ItemTile key={item.id} id={item.id} view={view} worn={findItem(item.id)!.slot === "hair" ? equipped.filter((id) => findItem(id)?.slot !== "hat") : equipped} selected={item.id === shop.selected?.id} note={noteOf(item)} onSelect={() => shop.select(item.id)} />;
  return (
    <>
      <p className={styles.wallet}>
        <strong data-testid="balance">{points(balance)}</strong>
        <Link href="/shop/history">포인트 내역</Link>
        <Link href="/shop/inside">상점 안으로 들어가기</Link>
      </p>
      <DressingRoom worn={shop.worn} panel={<><h2>{shop.name ?? "무엇을 입어 볼까요?"}</h2>{shop.text}{shop.action}</>}>
        <SlotTabs value={slot} onChange={(next) => { setSlot(next); setKind("any"); }} withAll />
        {slot === "all" && <section className={styles.daily} aria-labelledby="daily">
          <h2 id="daily">오늘의 진열대</h2>
          <p>상자에서만 나오는 아이템을 골라서 살 수 있어요. 사람마다 다른 물건이 나와요. <DailyClock left={dailyLeft} /></p>
          <ul className={itemGrid}>{daily.map((i) => tile(i, "item"))}</ul>
          {!daily.length && <p>상자 아이템을 모두 모았어요.</p>}
        </section>}
        <KindTabs slot={slot} ids={inSlot.map((i) => i.id)} value={kind} onChange={setKind} />
        <ul className={itemGrid}>{shown.map((i) => tile(i, listView([slot])))}</ul>
        {!shown.length && <p>지금 파는 아이템이 없어요.</p>}
      </DressingRoom>
    </>
  );
}
