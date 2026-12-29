"use client";

import { useState } from "react";
import { findBox, WEIGHTS } from "@/modules/avatar/boxes";
import { findItem, RARITY_NAMES } from "@/modules/avatar/catalog";
import type { BoxStatus } from "@/modules/shop/box";
import { ItemPicture } from "@/ui/AvatarPreview";
import { inKind, type KindFilter, KindTabs } from "@/ui/DressingRoom";
import { listView } from "@/ui/views";
import ui from "@/ui/controls.module.css";
import Link from "@/ui/Link";
import { ChestScene } from "./ChestScene";
import styles from "./gacha.module.css";
import { points, useGacha } from "./useGacha";

/** 머리 상자처럼 큰 상자는 하나하나의 확률이 1%보다 작다. */
const percent = (chance: number) => `${Number((chance * 100).toFixed(chance < 0.01 ? 2 : 1))}%`;

export function Gacha({ boxes, equipped, balance }: { boxes: readonly BoxStatus[]; equipped: readonly string[]; balance: number }) {
  const { open, pending, note, opening } = useGacha(boxes, equipped, balance);

  return (
    <>
      <p className={styles.wallet}><strong data-testid="balance">{points(balance)}</strong><Link href="/shop/history">포인트 내역</Link></p>
      <p>게임으로 모은 포인트로만 뽑을 수 있어요. 이미 가진 아이템은 나오지 않아요.</p>
      <p className={styles.enter}><Link href="/gacha/inside">뽑기방 안으로 들어가기</Link></p>
      <nav className={styles.jump} aria-label="상자 고르기">
        {boxes.map((box) => <a key={box.id} href={`#${box.id}`}>{findBox(box.id)!.name.replace(" 상자", "")}<small>{box.odds.length ? `${box.total - box.odds.length} / ${box.total}` : "모두 모음"}</small></a>)}
      </nav>
      <div className={styles.boxes}>
        {boxes.map((box) => {
          const { name, summary } = findBox(box.id)!, left = box.odds.length, short = box.price - balance;
          return (
            <section key={box.id} id={box.id} className={styles.box} aria-label={name}>
              <div className={styles.stage}><ChestScene boxId={box.id} className={styles.backdrop} /></div>
              <div className={styles.body}>
                <h2>{name}</h2>
                <p>{summary}</p>
                <p className={styles.count}>{left ? `${box.total}개 가운데 ${box.total - left}개를 모았어요` : "이 상자의 아이템을 모두 모았어요"}</p>
                {!opening && note(box.id)}
                {left > 0 && (short > 0
                  ? <p>한 번 뽑는 데 {points(box.price)}예요. {points(short)}가 더 필요해요.</p>
                  : <button type="button" className={`${ui.primary} ${styles.pull}`} disabled={pending} onClick={() => open(box)}>{points(box.price)}로 뽑기</button>)}
              </div>
              <Contents box={box} equipped={equipped} />
            </section>
          );
        })}
      </div>
      {opening}
    </>
  );
}

/** 상자에 든 것과 지금 나올 확률. 많은 상자는 수백 가지라 펼쳤을 때만 그린다. */
function Contents({ box, equipped }: { box: BoxStatus; equipped: readonly string[] }) {
  const [open, setOpen] = useState(false), [kind, setKind] = useState<KindFilter>("any");
  const { items, slots } = findBox(box.id)!, view = listView(slots), chances = new Map(box.odds.map((o) => [o.id, o.chance]));
  const shown = open ? items.filter((id) => inKind(id, kind)).map((id) => findItem(id)!).sort((a, b) => WEIGHTS[a.rarity]! - WEIGHTS[b.rarity]!) : [];
  return (
    <details className={styles.detail} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>아이템 {box.total}개와 지금 나올 확률</summary>
      {open && slots.length === 1 && <div className={styles.kinds}><KindTabs slot={slots[0]!} ids={items} value={kind} onChange={setKind} /></div>}
      <ul className={styles.odds} key={kind}>
        {shown.map(({ id, slot, name, rarity }) => {
          const chance = chances.get(id);
          return (
            <li key={id} data-owned={chance === undefined} data-rarity={rarity}>
              <ItemPicture worn={equipped} slot={slot} id={id} view={view} />
              <strong>{name}</strong>
              <small>{RARITY_NAMES[rarity]}</small>
              <b>{chance === undefined ? "보유 중" : percent(chance)}</b>
            </li>
          );
        })}
      </ul>
    </details>
  );
}
