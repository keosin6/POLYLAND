"use client";

import Link from "@/ui/Link";
import { useDeferredValue, useState, useTransition } from "react";
import { DRESS_SLOTS, dyeOf, findItem, hairColorOf, HAIR_COLOR, isDye, ITEMS, wearItem, withDye, withHairColor, withoutDyes, type DressSlot, type Dye } from "@/modules/avatar/catalog";
import { ItemPicture } from "@/ui/AvatarPreview";
import { listView } from "@/ui/views";
import ui from "@/ui/controls.module.css";
import { ChoiceTabs, DressingRoom, inKind, itemGrid, ItemTile, type KindFilter, KindTabs, SlotTabs, tileClass } from "@/ui/DressingRoom";
import { ColorPicker } from "@/ui/ColorPicker";
import { saveMyLook } from "./actions";

const DYE_TABS: readonly (readonly [Dye, string])[] = [["main", "주 색상"], ["sub", "부 색상"]];
const sameLook = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((id) => b.includes(id));

export function Wardrobe({ owned, equipped }: { owned: readonly string[]; equipped: readonly string[] }) {
  const [worn, setWorn] = useState(equipped);
  const [saved, setSaved] = useState(equipped);
  const [slot, setSlot] = useState<DressSlot>("hair");
  const [group, setGroup] = useState<KindFilter>("any");
  const [dye, setDye] = useState<Dye>("main");
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);
  const [pending, startSaving] = useTransition();
  const slotTitle = DRESS_SLOTS.find(([id]) => id === slot)![1];
  const kind = slot === "title" ? slotTitle : `${slotTitle} 아이템`;
  const choices = ITEMS.filter((i) => i.slot === slot && owned.includes(i.id)).map((i) => i.id);
  const bare = (slot === "outfit" ? withoutDyes(worn) : worn).filter((id) => findItem(id)?.slot !== slot), dyed = dyeOf(worn, dye);
  // 색을 끄는 동안 큰 그림부터 바꾸고 목록의 작은 그림은 뒤따라 바꾼다.
  const shown = useDeferredValue(worn), shownBare = shown.filter((id) => findItem(id)?.slot !== slot && !(slot === "hair" && findItem(id)?.slot === "hat"));
  const ownColor = worn.some((entry) => HAIR_COLOR.test(entry));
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
      <SlotTabs value={slot} onChange={(next) => { if (next !== "all") { setSlot(next); setGroup("any"); } }} />
      {slot === "hair" && (
        <>
          <ColorPicker label="머리색" value={hairColorOf(worn)} onChange={(color) => change(withHairColor(worn, color))} />
          {ownColor && <button type="button" className={`${ui.secondary} ${ui.fit}`} onClick={() => change(withHairColor(worn, null))}>머리 모양의 원래 색으로</button>}
        </>
      )}
      {slot === "outfit" && dyed && (
        <>
          <ChoiceTabs label="옷에서 바꿀 색" options={DYE_TABS} value={dye} onChange={(next) => setDye(next)} />
          <ColorPicker label={DYE_TABS.find(([id]) => id === dye)![1]} value={dyed} onChange={(color) => change(withDye(worn, dye, color))} />
          {worn.some(isDye) && <button type="button" className={`${ui.secondary} ${ui.fit}`} onClick={() => change(withoutDyes(worn))}>옷의 원래 색으로</button>}
        </>
      )}
      <KindTabs slot={slot} ids={choices} value={group} onChange={setGroup} />
      <ul className={itemGrid}>
        {slot !== "face" && (
          <li>
            <button type="button" className={tileClass} data-text={slot === "title" || undefined} aria-pressed={!worn.some((id) => findItem(id)?.slot === slot)} onClick={() => change(bare)}>
              {slot !== "title" && <ItemPicture worn={shownBare} slot={slot} view={listView([slot])} />}
              <strong>{slot === "background" ? "저녁 하늘" : slot === "title" ? "칭호 없이" : slot === "effect" ? "효과 없이" : "벗기"}</strong>
            </button>
          </li>
        )}
        {choices.filter((id) => inKind(id, group)).map((id) => <ItemTile key={id} id={id} view={listView([slot])} worn={shownBare} selected={worn.includes(id)} onSelect={() => change(wearItem(worn, id))} />)}
      </ul>
      <p>{choices.length ? `${kind} ${choices.length}개를 가지고 있어요.` : `아직 가진 ${kind}${slot === "title" ? "가" : "이"} 없어요.`} {slot === "title" ? <Link href="/collection?tab=achievements">업적에서 칭호 얻기</Link> : <Link href={`/shop?slot=${slot}`}>상점에서 더 보기</Link>}</p>
    </DressingRoom>
  );
}
