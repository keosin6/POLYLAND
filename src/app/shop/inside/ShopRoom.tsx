"use client";

import { useState } from "react";
import { DRAWN_SLOTS, findItem, isMasked } from "@/modules/avatar/catalog";
import { dummyOf } from "@/modules/avatar/showcase";
import { loadSheets } from "@/modules/avatar/sprite";
import type { ShopItem } from "@/modules/shop/shop";
import ui from "@/ui/controls.module.css";
import { inKind, ItemTile, type KindFilter, KindTabs } from "@/ui/DressingRoom";
import { type Exhibit, RoomWorld } from "@/world/RoomWorld";
import styles from "@/world/inside.module.css";
import { BEFORE_COUNTER, beforeCorner, CORNERS, COUNTER, ROOMS } from "@/world/rooms";
import { listView } from "@/ui/views";
import { DailyClock } from "../DailyClock";
import { noteOf, points, useShop } from "../useShop";
import own from "@/world/card.module.css";

const COUNTER_ID = "counter";
const slotOf = (item: ShopItem) => findItem(item.id)!.slot;
const mineOf = (goods: readonly ShopItem[]) => goods.filter((i) => i.owned).length;

export function ShopRoom({ items, daily, dailyLeft, equipped, balance, today }: { items: readonly ShopItem[]; daily: readonly ShopItem[]; dailyLeft: number; equipped: readonly string[]; balance: number; today: string }) {
  const [open, setOpen] = useState<string | null>(null);
  const [kind, setKind] = useState<KindFilter>("any");
  const shop = useShop([...daily, ...items], equipped, balance), [turns, setTurns] = useState(0);
  const corners = CORNERS.flatMap((corner) => { const goods = items.filter((i) => slotOf(i) === corner.slot); return goods.length ? [{ corner, goods, title: DRAWN_SLOTS.find(([id]) => id === corner.slot)![1] }] : []; });
  const limited = items.filter((i) => findItem(i.id)!.rarity === "limited" && i.left !== 0);
  const dummies = corners.flatMap(({ corner, goods }) => (corner.kind === "wall" && corner.slot !== "background" ? [{ slot: corner.slot, ...dummyOf(today, corner.slot, goods.map((g) => g.id)) }] : []));
  const exhibits: Exhibit[] = [
    { id: COUNTER_ID, title: "오늘의 진열대", note: `오늘만 ${daily.length}가지${limited.length ? `, 한정 ${limited.length}가지` : ""}`, at: BEFORE_COUNTER, tag: [COUNTER.x, 3.35, COUNTER.z - 0.6] },
    ...corners.map(({ corner, goods, title }): Exhibit => ({ id: corner.slot, title, note: `${mineOf(goods)} / ${goods.length}`, at: beforeCorner(corner), tag: corner.kind === "wall" ? [corner.x, 5.65, corner.z] : [corner.x, 2.4, corner.z] })),
  ];
  const here = corners.find((c) => c.corner.slot === open), goods = open === COUNTER_ID ? [...daily, ...limited] : here?.goods;
  const visit = (id: string | null) => { if (id !== open) { shop.select(null); setKind("any"); } setOpen(id); };
  const side = (exhibits.find((e) => e.id === open)?.at[0] ?? 0) > 6 ? "left" : "right";
  const title = here?.title ?? "오늘의 진열대", dummy = dummies.find((d) => d.slot === open);
  return (
    <RoomWorld room={ROOMS.shop} shared="shop" items={equipped} trying={open ? shop.worn : undefined} turns={turns} lift={0.17} exhibits={exhibits} open={open} onOpen={visit} fallback={{ href: "/shop", label: "상점 목록으로 보기" }}
      loadPlace={async () => {
        const [{ shopPlace }] = await Promise.all([import("@/world/stages/shop"), loadSheets({ parts: [...daily, ...items].flatMap((i) => findItem(i.id)!.part ?? []), colors: { hair: "", eyes: "", skin: "" } })]);
        return shopPlace({
          goods: Object.fromEntries(corners.map(({ corner, goods }) => [corner.slot, goods.map((g) => g.id).reverse()])),
          counter: [...daily, ...limited].map((i) => i.id),
          dummies: Object.fromEntries(dummies.map((d) => [d.slot, d.look])),
        });
      }}>
      {goods ? (
        <section className={`${styles.board} ${own.card}`} data-side={side} role="dialog" aria-label={title}>
          <header className={own.head}>
            <h2>{title}</h2>
            <p>{dummy ? `옆의 마네킹은 "${findItem(dummy.id)!.name}" 차림이에요.` : open === COUNTER_ID ? <>나에게만 파는 상자 아이템이에요. <DailyClock left={dailyLeft} /></> : "고르면 그 자리에서 걸쳐 볼 수 있어요."}</p>
            <b data-testid="balance">{points(balance)}</b>
          </header>
          {here && <div className={own.kinds}><KindTabs slot={here.corner.slot} ids={goods.map((g) => g.id)} value={kind} onChange={setKind} /></div>}
          <ul className={own.goods} key={`${open}-${kind}`}>
            {goods.filter((g) => inKind(g.id, kind)).map((item) => <ItemTile key={item.id} id={item.id} view={listView(here ? [here.corner.slot] : [])} worn={slotOf(item) === "hair" ? equipped.filter((id) => findItem(id)?.slot !== "hat") : equipped} selected={item.id === shop.selected?.id} note={noteOf(item)} onSelect={() => shop.select(item.id)} />)}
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
