"use client";

import { findBox } from "@/modules/avatar/boxes";
import { findItem, RARITY_NAMES } from "@/modules/avatar/catalog";
import { BOXES_WITH_SETS, setPieces } from "@/modules/avatar/sets";
import type { BoxStatus } from "@/modules/shop/box";
import { ItemPicture } from "@/ui/AvatarPreview";
import { listView } from "@/ui/views";
import ui from "@/ui/controls.module.css";
import Link from "@/ui/Link";
import { SetPicture } from "@/ui/SetPicture";
import { ChestScene } from "./ChestScene";
import styles from "./gacha.module.css";
import { points, useGacha } from "./useGacha";

const percent = (chance: number) => `${(chance * 100).toFixed(1).replace(".0", "")}%`;

export function Gacha({ boxes, equipped, balance }: { boxes: readonly BoxStatus[]; equipped: readonly string[]; balance: number }) {
  const { open, pending, note, opening } = useGacha(boxes, equipped, balance);

  return (
    <>
      <p className={styles.wallet}><strong data-testid="balance">{points(balance)}</strong><Link href="/shop/history">포인트 내역</Link></p>
      <p>게임으로 모은 포인트로만 뽑을 수 있어요. 이미 가진 아이템은 나오지 않아요.</p>
      <p className={styles.enter}><Link href="/gacha/inside">뽑기방 안으로 들어가기</Link></p>
      <nav className={styles.jump} aria-label="상자 고르기">
        {boxes.map((box) => <a key={box.id} href={`#${box.id}`}>{findBox(box.id)!.name}<small>{box.odds.length ? `${box.total - box.odds.length} / ${box.total}` : "모두 모음"}</small></a>)}
      </nav>
      <div className={styles.boxes}>
        {boxes.map((box) => {
          const { name, summary, items } = findBox(box.id)!, left = box.odds.length, short = box.price - balance, sets = BOXES_WITH_SETS.find((s) => s.id === box.id)?.sets;
          const view = listView(items.map((id) => findItem(id)!.slot));
          const missing = new Set(box.odds.map((o) => o.id));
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
              {sets && (
                <ul className={styles.sets} aria-label="세트">
                  {sets.map((set) => { const ids = setPieces(set); return <li key={set.id}><SetPicture set={set} worn={equipped} scale={2} /><strong>{set.name}</strong><small>{ids.filter((id) => !missing.has(id)).length} / {ids.length}</small></li>; })}
                </ul>
              )}
              <details className={styles.detail}>
              <summary>아이템 {box.total}개와 지금 나올 확률</summary>
              <ul className={styles.odds}>
                {items.map((id) => {
                  const item = findItem(id)!, chance = box.odds.find((o) => o.id === id)?.chance;
                  return (
                    <li key={id} data-owned={chance === undefined} data-rarity={item.rarity}>
                      <ItemPicture worn={equipped} slot={item.slot} id={id} view={view} />
                      <strong>{item.name}</strong>
                      <small>{RARITY_NAMES[item.rarity]}</small>
                      <b>{chance === undefined ? "보유 중" : percent(chance)}</b>
                    </li>
                  );
                })}
              </ul>
              </details>
            </section>
          );
        })}
      </div>
      {opening}
    </>
  );
}
