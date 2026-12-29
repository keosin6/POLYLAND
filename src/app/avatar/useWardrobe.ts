"use client";

import { useState, useTransition } from "react";
import { DRESS_SLOTS, findItem, ITEMS, type DressSlot } from "@/modules/avatar/catalog";
import { inKind, type KindFilter } from "@/ui/DressingRoom";
import { saveMyLook } from "./actions";

const sameLook = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((id) => b.includes(id));
export type Wardrobe = ReturnType<typeof useWardrobe>;

/** 갈아입고 저장하는 일. 목록 화면과 걸어 다니는 의상실이 함께 쓴다. */
export function useWardrobe(owned: readonly string[], equipped: readonly string[]) {
  const [worn, setWorn] = useState(equipped);
  const [saved, setSaved] = useState(equipped);
  const [slot, setSlot] = useState<DressSlot>("hair");
  const [group, setGroup] = useState<KindFilter>("any");
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);
  const [pending, startSaving] = useTransition();
  const title = DRESS_SLOTS.find(([id]) => id === slot)![1], mine = ITEMS.filter((i) => i.slot === slot && owned.includes(i.id)).map((i) => i.id);
  const change = (next: readonly string[]) => { setWorn(next); setMessage(null); };
  return {
    worn, slot, group, message, pending, change, setGroup,
    dirty: !sameLook(worn, saved),
    /** 이 칸에서 가진 것 전부와, 고른 갈래에 드는 것 */
    mine, choices: mine.filter((id) => inKind(id, group)),
    kind: slot === "title" ? title : `${title} 아이템`,
    show: (next: DressSlot) => { setSlot(next); setGroup("any"); },
    takeOff: () => change(worn.filter((id) => findItem(id)?.slot !== slot)),
    undo: () => change(saved),
    save: () => startSaving(async () => {
      try {
        const result = await saveMyLook(worn);
        if (result.ok) setSaved(worn);
        setMessage(result.ok ? { error: false, text: "저장했어요. 광장에서도 이 모습이에요." } : { error: true, text: result.message });
      } catch {
        setMessage({ error: true, text: "저장하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요." });
      }
    }),
  };
}
