"use client";

import { useState } from "react";
import { DRAWN_SLOTS, findItem, isMasked } from "@/modules/avatar/catalog";
import { dummyOf } from "@/modules/avatar/showcase";
import { loadSheets } from "@/modules/avatar/sprite";
import type { ShopItem } from "@/modules/shop/shop";
import ui from "@/ui/controls.module.css";
import { ItemTile } from "@/ui/DressingRoom";
import { type Exhibit, RoomWorld } from "@/world/RoomWorld";
import styles from "@/world/inside.module.css";
import { BEFORE_COUNTER, beforeCorner, CORNERS, COUNTER, ROOMS } from "@/world/rooms";
import { noteOf, points, useShop } from "../useShop";
import own from "@/world/card.module.css";

const COUNTER_ID = "counter";
const slotOf = (item: ShopItem) => findItem(item.id)!.slot;
const mineOf = (goods: readonly ShopItem[]) => goods.filter((i) => i.owned).length;

export function ShopRoom({ items, equipped, balance, today }: { items: readonly ShopItem[]; equipped: readonly string[]; balance: number; today: string }) {
  const [open, setOpen] = useState<string | null>(null);
  const shop = useShop(items, equipped, balance), [turns, setTurns] = useState(0);
  const corners = CORNERS.flatMap((corner) => { const goods = items.filter((i) => slotOf(i) === corner.slot); return goods.length ? [{ corner, goods, title: DRAWN_SLOTS.find(([id]) => id === corner.slot)![1] }] : []; });
  const limited = items.filter((i) => findItem(i.id)!.rarity === "limited" && i.left !== 0);
  const dummies = corners.flatMap(({ corner, goods }) => (corner.kind === "wall" && corner.slot !== "background" ? [{ slot: corner.slot, ...dummyOf(today, corner.slot, goods.map((g) => g.id)) }] : []));
  const exhibits: Exhibit[] = [
    ...(limited.length ? [{ id: COUNTER_ID, title: "계산대", note: `한정 ${limited.length}가지`, at: BEFORE_COUNTER, tag: [COUNTER.x, 3.35, COUNTER.z - 0.6] as const }] : []),
    ...corners.map(({ corner, goods, title }): Exhibit => ({ id: corner.slot, title, note: `${mineOf(goods)} / ${goods.length}`, at: beforeCorner(corner), tag: corner.kind === "wall" ? [corner.x, 5.65, corner.z] : [corner.x, 2.4, corner.z] })),
  ];
  const here = corners.find((c) => c.corner.slot === open), goods = open === COUNTER_ID ? limited : here?.goods;
  const visit = (id: string | null) => { if (id !== open) shop.select(null); setOpen(id); };
  const side = (exhibits.find((e) => e.id === open)?.at[0] ?? 0) > 6 ? "left" : "right";
  const title = here?.title ?? "한정 아이템", dummy = dummies.find((d) => d.slot === open);
  return (
    <RoomWorld room={ROOMS.shop} shared="shop" items={equipped} trying={open ? shop.worn : undefined} turns={turns} lift={0.17} exhibits={exhibits} open={open} onOpen={visit} fallback={{ href: "/shop", label: "상점 목록으로 보기" }}
      loadPlace={async () => {
        const [{ shopPlace }] = await Promise.all([import("@/world/stages/shop"), loadSheets({ parts: items.flatMap((i) => findItem(i.id)!.part ?? []), colors: { hair: "", eyes: "", skin: "" } })]);
        return shopPlace({
          goods: Object.fromEntries(corners.map(({ corner, goods }) => [corner.slot, goods.map((g) => g.id).reverse()])),
          counter: limited.map((i) => i.id),
          dummies: Object.fromEntries(dummies.map((d) => [d.slot, d.look])),
        });
      }}>
      {goods ? (
        <section className={`${styles.board} ${own.card}`} data-side={side} role="dialog" aria-label={title}>
          <header className={own.head}>
            <h2>{title}</h2>
            <p>{dummy ? `옆의 마네킹은 "${findItem(dummy.id)!.name}" 차림이에요.` : open === COUNTER_ID ? "지금만 살 수 있는 물건이에요." : "고르면 그 자리에서 걸쳐 볼 수 있어요."}</p>
            <b data-testid="balance">{points(balance)}</b>
          </header>
          <ul className={own.goods} key={open}>
            {goods.map((item) => <ItemTile key={item.id} id={item.id} worn={slotOf(item) === "hair" ? equipped.filter((id) => findItem(id)?.slot !== "hat") : equipped} selected={item.id === shop.selected?.id} note={noteOf(item)} onSelect={() => shop.select(item.id)} />)}
          </ul>
          <div className={own.chosen} aria-label="고른 물건">
            {shop.name && <h3>{shop.name}</h3>}
            {shop.text}
            {shop.selected && slotOf(shop.selected) === "background" && <p>배경은 게임 화면과 프로필에서 내 뒤에 보여요.</p>}
            {shop.selected && isMasked(shop.worn) && <p>탈이 머리와 얼굴을 가리고 있어요.</p>}
          </div>
          <div className={`${styles.actions} ${own.actions}`}>
            {shop.action}
            <button type="button" className={ui.secondary} onClick={() => setTurns((n) => n + 1)}>돌아보기</button>
            <button type="button" className={ui.secondary} onClick={() => visit(null)}>닫기</button>
          </div>
        </section>
      ) : <p className={styles.hint}><strong>{points(balance)}</strong> 있어요. <span className={styles.keys}>진열대 앞에서 Enter를 누르면 입어 볼 수 있어요</span><span className={styles.touch}>이름표를 누르면 입어 볼 수 있어요</span></p>}
    </RoomWorld>
  );
}
