"use client";

import { type ReactNode, useState, useTransition } from "react";
import { saveMyLook } from "@/app/avatar/actions";
import { findItem, wearItem } from "@/modules/avatar/catalog";
import type { ShopItem } from "@/modules/shop/shop";
import ui from "@/ui/controls.module.css";
import { buyItem } from "./actions";
import styles from "./shop.module.css";
import { sfx } from "@/ui/sound";

export const points = (n: number) => `${n.toLocaleString("ko-KR")}포인트`;

/** 물건을 골라 걸쳐 보고, 사고, 입는 일. 목록 화면과 걸어 다니는 상점이 함께 쓴다. */
export function useShop(items: readonly ShopItem[], equipped: readonly string[], balance: number) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const selected = items.find((i) => i.id === selectedId);

  const act = (work: () => Promise<{ ok: true; achievements?: readonly { title: string }[] } | { ok: false; message: string }>, success: string, sound: "buy" | "wear") => startTransition(async () => {
    try {
      const result = await work();
      sfx(result.ok ? sound : "wrong");
      setMessage(result.ok ? { error: false, text: [success, ...(result.achievements ?? []).map((a) => `업적 달성: ${a.title}.`)].join(" ") } : { error: true, text: result.message });
    } catch {
      setMessage({ error: true, text: "서버에 연결하지 못했어요. 새로 고쳐서 샀는지 먼저 확인해 주세요." });
    }
  });

  return {
    selected,
    select(id: string | null) { setSelectedId(id); setMessage(null); },
    /** 고른 물건을 걸친 모습 */
    worn: selected ? wearItem(equipped, selected.id) : equipped,
    name: selected && findItem(selected.id)!.name,
    text: message ? <p className={message.error ? ui.error : undefined} role={message.error ? "alert" : "status"}>{message.text}</p> : <p>{describe(selected, balance)}</p>,
    action: (
      <>
        {selected && !selected.owned && selected.left !== 0 && balance >= selected.price && (
          <button type="button" className={ui.primary} disabled={pending} onClick={() => act(() => buyItem(selected.id, selected.price), "샀어요. 바로 입을 수 있어요.", "buy")}>
            {pending ? "사는 중" : `${points(selected.price)}로 사기`}
          </button>
        )}
        {selected?.owned && !equipped.includes(selected.id) && (
          <button type="button" className={ui.primary} disabled={pending} onClick={() => act(() => saveMyLook(wearItem(equipped, selected.id)), "입었어요. 광장에서도 이 모습이에요.", "wear")}>
            {pending ? "입는 중" : "지금 입기"}
          </button>
        )}
      </>
    ),
  };
}

/** 할인할 때는 원래 값에 줄을 긋고 할인율과 함께 보여 준다. */
export const noteOf = (item: ShopItem): ReactNode => (item.sale && !item.owned ? <><b className={styles.sale}>오늘의 할인 {item.sale.off}%</b><s>{points(item.sale.was)}</s> {points(item.price)}</> : plainNote(item));
const plainNote = (item: ShopItem) => (item.owned ? "보유 중" : item.left === 0 ? "품절" : `${points(item.price)}${item.left === null ? "" : `, ${item.left}개 남음`}${item.saleEndsAt ? `, ${lastDay(item.saleEndsAt)}까지` : ""}`);

/** 판매가 끝나는 시각 직전의 날짜. 0시에 끝나면 그 전날까지 파는 셈이다. */
const lastDay = (end: Date) => new Date(end.getTime() - 1).toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul", month: "long", day: "numeric" });

function describe(item: ShopItem | undefined, balance: number): string {
  if (!item) return "아이템을 고르면 내 캐릭터에 걸쳐 볼 수 있어요.";
  if (item.owned) return "이미 가지고 있어요.";
  if (item.left === 0) return "준비한 수량이 모두 팔렸어요.";
  if (balance < item.price) return `${points(item.price)}예요. ${points(item.price - balance)}가 더 필요해요. 게임을 하면 모을 수 있어요.`;
  if (item.sale) return `오늘만 ${item.sale.off}% 할인해요. ${points(item.sale.was - item.price)}를 아낄 수 있어요.`;
  if (item.daily) return "상자에서만 나오는 아이템을 오늘만 골라서 살 수 있어요.";
  if (item.saleEndsAt) return `계절 한정 아이템이에요. ${lastDay(item.saleEndsAt)}까지 팔아요.`;
  return item.left === null ? "걸쳐 본 모습이에요." : `한정 아이템이에요. ${item.left}개 남았어요.`;
}
