"use client";

import Link from "@/ui/Link";
import { useState, useTransition } from "react";
import { saveMyLook } from "@/app/avatar/actions";
import { findItem, wearItem } from "@/modules/avatar/catalog";
import type { ShopItem } from "@/modules/shop/shop";
import ui from "@/ui/controls.module.css";
import { DressingRoom, itemGrid, ItemTile, SlotTabs, type SlotFilter } from "@/ui/DressingRoom";
import { buyItem } from "./actions";
import styles from "./shop.module.css";

const points = (n: number) => `${n.toLocaleString("ko-KR")}포인트`;

export function Shop({ items, equipped, balance, initialSlot }: { items: readonly ShopItem[]; equipped: readonly string[]; balance: number; initialSlot: SlotFilter }) {
  const [slot, setSlot] = useState<SlotFilter>(initialSlot);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const selected = items.find((i) => i.id === selectedId);
  const shown = items.filter((i) => slot === "all" || findItem(i.id)!.slot === slot);

  const act = (work: () => Promise<{ ok: true; achievements?: readonly { title: string }[] } | { ok: false; message: string }>, success: string) => startTransition(async () => {
    try {
      const result = await work();
      setMessage(result.ok ? { error: false, text: [success, ...(result.achievements ?? []).map((a) => `업적 달성: ${a.title}.`)].join(" ") } : { error: true, text: result.message });
    } catch {
      setMessage({ error: true, text: "서버에 연결하지 못했어요. 새로 고쳐서 샀는지 먼저 확인해 주세요." });
    }
  });

  return (
    <>
      <p className={styles.wallet}>
        <strong data-testid="balance">{points(balance)}</strong>
        <Link href="/shop/history">포인트 내역</Link>
      </p>
      <p className={styles.boxes}><Link href="/shop/boxes">랜덤 상자 열기</Link><span>여기서 팔지 않는 머리와 옷이 나와요</span></p>
      <DressingRoom
        worn={selected ? wearItem(equipped, selected.id) : equipped}
        panel={
          <>
            <h2>{selected ? findItem(selected.id)!.name : "무엇을 입어 볼까요?"}</h2>
            {message ? <p className={message.error ? ui.error : undefined} role={message.error ? "alert" : "status"}>{message.text}</p> : <p>{describe(selected, balance)}</p>}
            {selected && !selected.owned && selected.left !== 0 && balance >= selected.price && (
              <button type="button" className={ui.primary} disabled={pending} onClick={() => act(() => buyItem(selected.id, selected.price), "샀어요. 바로 입을 수 있어요.")}>
                {pending ? "사는 중" : `${points(selected.price)}로 사기`}
              </button>
            )}
            {selected?.owned && !equipped.includes(selected.id) && (
              <button type="button" className={ui.primary} disabled={pending} onClick={() => act(() => saveMyLook(wearItem(equipped, selected.id)), "입었어요. 광장에서도 이 모습이에요.")}>
                {pending ? "입는 중" : "지금 입기"}
              </button>
            )}
          </>
        }
      >
        <SlotTabs value={slot} onChange={setSlot} withAll />
        <ul className={itemGrid}>
          {shown.map((item) => (
            <ItemTile key={item.id} id={item.id} worn={findItem(item.id)!.slot === "hair" ? equipped.filter((id) => findItem(id)?.slot !== "hat") : equipped} selected={item.id === selectedId} note={noteOf(item)} onSelect={() => { setSelectedId(item.id); setMessage(null); }} />
          ))}
        </ul>
        {!shown.length && <p>지금 파는 아이템이 없어요.</p>}
      </DressingRoom>
    </>
  );
}

const noteOf = (item: ShopItem) => (item.owned ? "보유 중" : item.left === 0 ? "품절" : `${points(item.price)}${item.left === null ? "" : `, ${item.left}개 남음`}${item.saleEndsAt ? `, ${lastDay(item.saleEndsAt)}까지` : ""}`);

/** 판매가 끝나는 시각 직전의 날짜. 0시에 끝나면 그 전날까지 파는 셈이다. */
const lastDay = (end: Date) => new Date(end.getTime() - 1).toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul", month: "long", day: "numeric" });

function describe(item: ShopItem | undefined, balance: number): string {
  if (!item) return "아이템을 고르면 내 캐릭터에 걸쳐 볼 수 있어요.";
  if (item.owned) return "이미 가지고 있어요.";
  if (item.left === 0) return "준비한 수량이 모두 팔렸어요.";
  if (balance < item.price) return `${points(item.price)}예요. ${points(item.price - balance)}가 더 필요해요. 게임을 하면 모을 수 있어요.`;
  if (item.saleEndsAt) return `계절 한정 아이템이에요. ${lastDay(item.saleEndsAt)}까지 팔아요.`;
  return item.left === null ? "걸쳐 본 모습이에요." : `한정 아이템이에요. ${item.left}개 남았어요.`;
}
