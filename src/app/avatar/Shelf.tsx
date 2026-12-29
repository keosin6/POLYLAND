"use client";

import { useDeferredValue, useState } from "react";
import { dyeOf, findItem, hairColorOf, HAIR_COLOR, isDye, wearItem, withDye, withHairColor, withoutDyes, type Dye } from "@/modules/avatar/catalog";
import { ItemPicture } from "@/ui/AvatarPreview";
import { ColorPicker } from "@/ui/ColorPicker";
import ui from "@/ui/controls.module.css";
import { ChoiceTabs, ItemTile, KindTabs, tileClass } from "@/ui/DressingRoom";
import Link from "@/ui/Link";
import { listView } from "@/ui/views";
import type { Wardrobe } from "./useWardrobe";

const DYE_TABS: readonly (readonly [Dye, string])[] = [["main", "주 색상"], ["sub", "부 색상"]];

/** 머리색과 옷 색 고르기. 색을 정할 수 없는 칸에서는 아무것도 보이지 않는다. */
export function Colors({ wardrobe: { worn, slot, change } }: { wardrobe: Wardrobe }) {
  const [dye, setDye] = useState<Dye>("main"), dyed = dyeOf(worn, dye);
  if (slot === "hair") return (
    <>
      <ColorPicker label="머리색" value={hairColorOf(worn)} onChange={(color) => change(withHairColor(worn, color))} />
      {worn.some((entry) => HAIR_COLOR.test(entry)) && <button type="button" className={`${ui.secondary} ${ui.fit}`} onClick={() => change(withHairColor(worn, null))}>머리 모양의 원래 색으로</button>}
    </>
  );
  if (slot === "outfit" && dyed) return (
    <>
      <ChoiceTabs label="옷에서 바꿀 색" options={DYE_TABS} value={dye} onChange={(next) => setDye(next)} />
      <ColorPicker label={DYE_TABS.find(([id]) => id === dye)![1]} value={dyed} onChange={(color) => change(withDye(worn, dye, color))} />
      {worn.some(isDye) && <button type="button" className={`${ui.secondary} ${ui.fit}`} onClick={() => change(withoutDyes(worn))}>옷의 원래 색으로</button>}
    </>
  );
  return null;
}
export const hasColors = ({ slot, worn }: Wardrobe) => slot === "hair" || (slot === "outfit" && !!dyeOf(worn, "main"));

/** 고른 칸에서 가진 아이템의 목록 */
export function Choices({ wardrobe: { worn, slot, group, setGroup, mine, choices, kind, change, takeOff }, listClass, tabsClass }: { wardrobe: Wardrobe; listClass?: string; tabsClass?: string }) {
  // 색을 끄는 동안 큰 그림부터 바꾸고 목록의 작은 그림은 뒤따라 바꾼다.
  const shown = useDeferredValue(worn), bare = shown.filter((id) => findItem(id)?.slot !== slot && !(slot === "hair" && findItem(id)?.slot === "hat")), view = listView([slot]);
  return (
    <>
      <div className={tabsClass}><KindTabs slot={slot} ids={mine} value={group} onChange={setGroup} /></div>
      <ul className={listClass} key={`${slot}-${group}`}>
        {slot !== "face" && (
          <li>
            <button type="button" className={tileClass} data-text={slot === "title" || undefined} aria-pressed={!worn.some((id) => findItem(id)?.slot === slot)} onClick={takeOff}>
              {slot !== "title" && <ItemPicture worn={bare} slot={slot} view={view} />}
              <strong>{slot === "background" ? "저녁 하늘" : slot === "title" ? "칭호 없이" : slot === "effect" ? "효과 없이" : "벗기"}</strong>
            </button>
          </li>
        )}
        {choices.map((id) => <ItemTile key={id} id={id} view={view} worn={bare} selected={worn.includes(id)} onSelect={() => change(wearItem(worn, id))} />)}
      </ul>
      <p>{mine.length ? `${kind} ${mine.length}개를 가지고 있어요.` : `아직 가진 ${kind}${slot === "title" ? "가" : "이"} 없어요.`} {slot === "title" ? <Link href="/collection?tab=achievements">업적에서 칭호 얻기</Link> : <Link href={`/shop?slot=${slot}`}>상점에서 더 보기</Link>}</p>
    </>
  );
}
