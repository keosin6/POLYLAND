"use client";

import { useRef, useState, useTransition } from "react";
import { saveMyLook } from "@/app/avatar/actions";
import { findBox } from "@/modules/avatar/boxes";
import { findItem, RARITY_NAMES, wearItem } from "@/modules/avatar/catalog";
import { BOXES_WITH_SETS, setPieces } from "@/modules/avatar/sets";
import type { BoxStatus } from "@/modules/shop/box";
import { ItemPicture } from "@/ui/AvatarPreview";
import ui from "@/ui/controls.module.css";
import Link from "@/ui/Link";
import { SetPicture } from "@/ui/SetPicture";
import { openMyBox } from "./actions";
import { ChestScene } from "./ChestScene";
import styles from "./gacha.module.css";
import { Opening } from "./Opening";

const points = (n: number) => `${n.toLocaleString("ko-KR")}포인트`;
const percent = (chance: number) => `${(chance * 100).toFixed(1).replace(".0", "")}%`;

export function Gacha({ boxes, equipped, balance }: { boxes: readonly BoxStatus[]; equipped: readonly string[]; balance: number }) {
  const [draw, setDraw] = useState<{ key: number; boxId: string; itemId: string | null } | null>(null);
  const [message, setMessage] = useState<{ boxId: string; error: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();
  // 응답을 못 받았을 때 다시 눌러도 같은 요청으로 보내, 포인트가 두 번 빠지지 않게 한다.
  const request = useRef<{ boxId: string; id: string } | null>(null);

  const open = (box: BoxStatus) => {
    if (request.current?.boxId !== box.id) request.current = { boxId: box.id, id: crypto.randomUUID() };
    const { id } = request.current;
    setMessage(null);
    setDraw((d) => ({ key: (d?.key ?? 0) + 1, boxId: box.id, itemId: null }));
    startTransition(async () => {
      try {
        const result = await openMyBox(box.id, id, box.price);
        request.current = null;
        if (!result.ok) { setDraw(null); setMessage({ boxId: box.id, error: true, text: result.message }); return; }
        setDraw((d) => d && { ...d, itemId: result.itemId });
        if (result.achievements.length) setMessage({ boxId: box.id, error: false, text: result.achievements.map((a) => `업적 달성: ${a.title}.`).join(" ") });
      } catch {
        setDraw(null);
        setMessage({ boxId: box.id, error: true, text: "서버에 연결하지 못했어요. 다시 누르면 이어서 확인해요." });
      }
    });
  };
  const wear = (boxId: string, itemId: string) => startTransition(async () => {
    try {
      const result = await saveMyLook(wearItem(equipped, itemId));
      setMessage(result.ok ? { boxId, error: false, text: "입었어요. 광장에서도 이 모습이에요." } : { boxId, error: true, text: result.message });
    } catch {
      setMessage({ boxId, error: true, text: "서버에 연결하지 못했어요. 다시 눌러 주세요." });
    }
  });
  const looking = (id: string) => wearItem(findItem(id)!.slot === "hair" ? equipped.filter((e) => findItem(e)?.slot !== "hat") : equipped, id);
  const note = (boxId: string) => message?.boxId === boxId && <p className={message.error ? ui.error : undefined} role={message.error ? "alert" : undefined}>{message.text}</p>;
  const drawn = draw && boxes.find((b) => b.id === draw.boxId);

  return (
    <>
      <p className={styles.wallet}><strong data-testid="balance">{points(balance)}</strong><Link href="/shop/history">포인트 내역</Link></p>
      <p>게임으로 모은 포인트로만 뽑을 수 있어요. 이미 가진 아이템은 나오지 않아요.</p>
      <nav className={styles.jump} aria-label="상자 고르기">
        {boxes.map((box) => <a key={box.id} href={`#${box.id}`}>{findBox(box.id)!.name}<small>{box.odds.length ? `${box.total - box.odds.length} / ${box.total}` : "모두 모음"}</small></a>)}
      </nav>
      <div className={styles.boxes}>
        {boxes.map((box) => {
          const { name, summary, items } = findBox(box.id)!, left = box.odds.length, short = box.price - balance, sets = BOXES_WITH_SETS.find((s) => s.id === box.id)?.sets;
          const missing = new Set(box.odds.map((o) => o.id));
          return (
            <section key={box.id} id={box.id} className={styles.box} aria-label={name}>
              <div className={styles.stage}><ChestScene boxId={box.id} className={styles.backdrop} /></div>
              <div className={styles.body}>
                <h2>{name}</h2>
                <p>{summary}</p>
                <p className={styles.count}>{left ? `${box.total}개 가운데 ${box.total - left}개를 모았어요` : "이 상자의 아이템을 모두 모았어요"}</p>
                {!draw && note(box.id)}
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
                      <ItemPicture worn={equipped} slot={item.slot} id={id} />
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
      {draw && drawn && (
        <Opening
          key={draw.key} boxId={draw.boxId} prizeId={draw.itemId} look={draw.itemId ? looking(draw.itemId) : equipped} note={note(draw.boxId)} onClose={() => setDraw(null)}
          actions={draw.itemId && (
            <>
              {drawn.odds.length > 0 && balance >= drawn.price && <button type="button" className={ui.primary} disabled={pending} onClick={() => open(drawn)}>{points(drawn.price)}로 또 뽑기</button>}
              {!equipped.includes(draw.itemId) && <button type="button" className={ui.secondary} disabled={pending} onClick={() => wear(draw.boxId, draw.itemId!)}>지금 입기</button>}
            </>
          )}
        />
      )}
    </>
  );
}
