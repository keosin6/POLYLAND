"use client";

import ui from "@/ui/controls.module.css";
import { DressingRoom, itemGrid, SlotTabs } from "@/ui/DressingRoom";
import Link from "@/ui/Link";
import { Choices, Colors } from "./Shelf";
import { useWardrobe } from "./useWardrobe";
import styles from "./avatar.module.css";

export function Wardrobe({ owned, equipped }: { owned: readonly string[]; equipped: readonly string[] }) {
  const wardrobe = useWardrobe(owned, equipped), { message, dirty, pending } = wardrobe;
  return (
    <>
      <p className={styles.enter}><Link href="/avatar/inside">의상실 안으로 들어가기</Link></p>
      <DressingRoom
        worn={wardrobe.worn}
        panel={
          <>
            {message ? <p className={message.error ? ui.error : undefined} role={message.error ? "alert" : "status"}>{message.text}</p> : <p>{dirty ? "아직 저장하지 않았어요." : "지금 광장에서 보이는 모습이에요."}</p>}
            <button type="button" className={ui.primary} onClick={wardrobe.save} disabled={!dirty || pending}>{pending ? "저장하는 중" : "저장하기"}</button>
            {dirty && !pending && <button type="button" className={ui.secondary} onClick={wardrobe.undo}>되돌리기</button>}
          </>
        }
      >
        <SlotTabs value={wardrobe.slot} onChange={(next) => { if (next !== "all") wardrobe.show(next); }} />
        <Colors wardrobe={wardrobe} />
        <Choices wardrobe={wardrobe} listClass={itemGrid} />
      </DressingRoom>
    </>
  );
}
