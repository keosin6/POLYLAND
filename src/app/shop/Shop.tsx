"use client";

import Link from "@/ui/Link";
import { useState } from "react";
import { findItem } from "@/modules/avatar/catalog";
import type { ShopItem } from "@/modules/shop/shop";
import { DressingRoom, itemGrid, ItemTile, SlotTabs, type SlotFilter } from "@/ui/DressingRoom";
import styles from "./shop.module.css";
import { noteOf, points, useShop } from "./useShop";

export function Shop({ items, equipped, balance, initialSlot }: { items: readonly ShopItem[]; equipped: readonly string[]; balance: number; initialSlot: SlotFilter }) {
  const [slot, setSlot] = useState<SlotFilter>(initialSlot);
  const shop = useShop(items, equipped, balance);
  const shown = items.filter((i) => slot === "all" || findItem(i.id)!.slot === slot);
  return (
    <>
      <p className={styles.wallet}>
        <strong data-testid="balance">{points(balance)}</strong>
        <Link href="/shop/history">포인트 내역</Link>
        <Link href="/shop/inside">상점 안으로 들어가기</Link>
      </p>
      <DressingRoom worn={shop.worn} panel={<><h2>{shop.name ?? "무엇을 입어 볼까요?"}</h2>{shop.text}{shop.action}</>}>
        <SlotTabs value={slot} onChange={setSlot} withAll />
        <ul className={itemGrid}>
          {shown.map((item) => (
            <ItemTile key={item.id} id={item.id} worn={findItem(item.id)!.slot === "hair" ? equipped.filter((id) => findItem(id)?.slot !== "hat") : equipped} selected={item.id === shop.selected?.id} note={noteOf(item)} onSelect={() => shop.select(item.id)} />
          ))}
        </ul>
        {!shown.length && <p>지금 파는 아이템이 없어요.</p>}
      </DressingRoom>
    </>
  );
}
