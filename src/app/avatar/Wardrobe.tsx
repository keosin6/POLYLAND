"use client";

import Link from "@/ui/Link";
import { useState, useTransition } from "react";
import { DRESS_SLOTS, findItem, wearItem, type DressSlot } from "@/modules/avatar/catalog";
import { AvatarPreview } from "@/ui/AvatarPreview";
import ui from "@/ui/controls.module.css";
import { DressingRoom, itemGrid, ItemTile, SlotTabs, tileClass } from "@/ui/DressingRoom";
import { saveMyLook } from "./actions";

const sameLook = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((id) => b.includes(id));

export function Wardrobe({ owned, equipped }: { owned: readonly string[]; equipped: readonly string[] }) {
  const [worn, setWorn] = useState(equipped);
  const [saved, setSaved] = useState(equipped);
  const [slot, setSlot] = useState<DressSlot>("hair");
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);
  const [pending, startSaving] = useTransition();
  const slotTitle = DRESS_SLOTS.find(([id]) => id === slot)![1];
  const kind = slot === "title" ? slotTitle : `${slotTitle} 아이템`;
  const choices = owned.filter((id) => findItem(id)?.slot === slot);
  const bare = worn.filter((id) => findItem(id)?.slot !== slot);
  const dirty = !sameLook(worn, saved);

  const change = (next: readonly string[]) => { setWorn(next); setMessage(null); };
  const save = () => startSaving(async () => {
    try {
      const result = await saveMyLook(worn);
      if (result.ok) setSaved(worn);
      setMessage(result.ok ? { error: false, text: "저장했어요. 광장에서도 이 모습이에요." } : { error: true, text: result.message });
    } catch {
      setMessage({ error: true, text: "저장하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요." });
    }
  });

  return (
    <DressingRoom
      worn={worn}
      panel={
        <>
          {message ? <p className={message.error ? ui.error : undefined} role={message.error ? "alert" : "status"}>{message.text}</p> : <p>{dirty ? "아직 저장하지 않았어요." : "지금 광장에서 보이는 모습이에요."}</p>}
          <button type="button" className={ui.primary} onClick={save} disabled={!dirty || pending}>{pending ? "저장하는 중" : "저장하기"}</button>
          {dirty && !pending && <button type="button" className={ui.secondary} onClick={() => change(saved)}>되돌리기</button>}
        </>
      }
    >
      <SlotTabs value={slot} onChange={(next) => next !== "all" && setSlot(next)} />
      <ul className={itemGrid}>
        {slot !== "face" && (
          <li>
            <button type="button" className={tileClass} data-text={slot === "title" || undefined} aria-pressed={bare.length === worn.length} onClick={() => change(bare)}>
              {slot !== "title" && <AvatarPreview items={bare} scale={2} scenery={slot === "background"} />}
              <strong>{slot === "background" ? "저녁 하늘" : slot === "title" ? "칭호 없이" : "벗기"}</strong>
            </button>
          </li>
        )}
        {choices.map((id) => <ItemTile key={id} id={id} worn={worn} selected={worn.includes(id)} onSelect={() => change(wearItem(worn, id))} />)}
      </ul>
      <p>{choices.length ? `${kind} ${choices.length}개를 가지고 있어요.` : `아직 가진 ${kind}${slot === "title" ? "가" : "이"} 없어요.`} {slot === "title" ? <Link href="/collection?tab=achievements">업적에서 칭호 얻기</Link> : <Link href={`/shop?slot=${slot}`}>상점에서 더 보기</Link>}</p>
    </DressingRoom>
  );
}
