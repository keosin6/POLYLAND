"use client";

import { useRef, useState, useTransition } from "react";
import { saveMyLook } from "@/app/avatar/actions";
import { findBox } from "@/modules/avatar/boxes";
import { findItem, RARITY_NAMES, wearItem } from "@/modules/avatar/catalog";
import type { BoxStatus } from "@/modules/shop/box";
import { AvatarPreview } from "@/ui/AvatarPreview";
import { TurnableAvatar } from "@/ui/TurnableAvatar";
import ui from "@/ui/controls.module.css";
import Link from "@/ui/Link";
import shop from "../shop.module.css";
import { ShopTabs } from "../ShopTabs";
import { openMyBox } from "./actions";
import styles from "./boxes.module.css";

const points = (n: number) => `${n.toLocaleString("ko-KR")}포인트`;
const percent = (chance: number) => `${(chance * 100).toFixed(1).replace(".0", "")}%`;

/** 점으로 그린 보물 상자 */
function Chest({ open }: { open: boolean }) {
  const rects: readonly (readonly [string, number, number, number, number])[] = [
    ...(open ? [["#33202a", 2, 2, 20, 8], ["#a8653f", 3, 1, 18, 6], ["#d08c58", 3, 1, 18, 1], ["#ffe6a4", 4, 8, 16, 3], ["#fff8dc", 8, 7, 8, 3]] as const : [["#33202a", 2, 5, 20, 7], ["#a8653f", 3, 5, 18, 6], ["#d08c58", 4, 5, 16, 1], ["#74402f", 3, 10, 18, 1]] as const),
    ["#33202a", 1, 11, 22, 11], ["#8f5236", 2, 12, 20, 9], ["#b87448", 2, 12, 20, 1], ["#74402f", 2, 16, 20, 1], ["#5a2f2a", 2, 20, 20, 1],
    ["#d9a441", 4, 12, 2, 9], ["#d9a441", 18, 12, 2, 9], ["#fff0b8", 4, 12, 1, 3], ["#fff0b8", 18, 12, 1, 3], ["#d9a441", 10, 11, 4, 5], ["#fff0b8", 10, 11, 3, 1], ["#33202a", 11, 13, 2, 2],
  ];
  return <svg className={styles.chest} viewBox="0 0 24 23" shapeRendering="crispEdges" aria-hidden="true">{rects.map(([fill, x, y, width, height], i) => <rect key={i} fill={fill} x={x} y={y} width={width} height={height} />)}</svg>;
}

export function Boxes({ boxes, equipped, balance }: { boxes: readonly BoxStatus[]; equipped: readonly string[]; balance: number }) {
  const [won, setWon] = useState<{ boxId: string; itemId: string } | null>(null);
  const [message, setMessage] = useState<{ boxId: string; error: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();
  // 응답을 못 받았을 때 다시 눌러도 같은 요청으로 보내, 포인트가 두 번 빠지지 않게 한다.
  const request = useRef<{ boxId: string; id: string } | null>(null);

  const run = (boxId: string, work: () => Promise<void>) => startTransition(async () => {
    try {
      await work();
    } catch {
      setMessage({ boxId, error: true, text: "서버에 연결하지 못했어요. 다시 누르면 이어서 확인해요." });
    }
  });
  const open = (box: BoxStatus) => run(box.id, async () => {
    if (request.current?.boxId !== box.id) request.current = { boxId: box.id, id: crypto.randomUUID() };
    const result = await openMyBox(box.id, request.current.id, box.price);
    request.current = null;
    if (result.ok) setWon({ boxId: box.id, itemId: result.itemId });
    setMessage(result.ok ? (result.achievements.length ? { boxId: box.id, error: false, text: result.achievements.map((a) => `업적 달성: ${a.title}.`).join(" ") } : null) : { boxId: box.id, error: true, text: result.message });
  });
  const wear = (boxId: string, itemId: string) => run(boxId, async () => {
    const result = await saveMyLook(wearItem(equipped, itemId));
    setMessage(result.ok ? { boxId, error: false, text: "입었어요. 광장에서도 이 모습이에요." } : { boxId, error: true, text: result.message });
  });

  return (
    <>
      <ShopTabs current="/shop/boxes" />
      <p className={shop.wallet}><strong data-testid="balance">{points(balance)}</strong><Link href="/shop/history">포인트 내역</Link></p>
      <p>게임으로 모은 포인트로만 열 수 있어요. 이미 가진 아이템은 나오지 않아요.</p>
      <div className={styles.boxes}>
        {boxes.map((box) => {
          const { name, summary, items } = findBox(box.id)!;
          const prize = won?.boxId === box.id ? findItem(won.itemId)! : null, left = box.odds.length, short = box.price - balance;
          const base = equipped.filter((id) => findItem(id)?.slot !== "hat");
          return (
            <section key={box.id} className={styles.box} aria-label={name}>
              <div className={styles.stage}>
                {prize ? <TurnableAvatar key={prize.id} items={wearItem(prize.slot === "hair" ? base : equipped, prize.id)} scale={6} /> : <Chest open={pending} />}
              </div>
              <div className={styles.body}>
                <h2>{name}</h2>
                <p>{summary}</p>
                <div role="status">
                  {prize && <p className={styles.won}><b>{prize.name}</b> <small>{RARITY_NAMES[prize.rarity]}</small> 나왔어요!</p>}
                </div>
                {message?.boxId === box.id && <p className={message.error ? ui.error : undefined} role={message.error ? "alert" : undefined}>{message.text}</p>}
                <div className={styles.buttons}>
                  {left > 0 && short <= 0 && <button type="button" className={ui.primary} disabled={pending} onClick={() => open(box)}>{pending ? "여는 중" : `${points(box.price)}로 ${prize ? "또 열기" : "열기"}`}</button>}
                  {prize && !equipped.includes(prize.id) && <button type="button" className={ui.secondary} disabled={pending} onClick={() => wear(box.id, prize.id)}>지금 입기</button>}
                </div>
                {left > 0 && short > 0 && <p>한 번 여는 데 {points(box.price)}예요. {points(short)}가 더 필요해요.</p>}
                <p className={styles.count}>{left ? `${box.total}개 가운데 ${box.total - left}개를 모았어요` : "이 상자의 아이템을 모두 모았어요"}</p>
              </div>
              <h3>지금 나올 확률</h3>
              <ul className={styles.odds}>
                {items.map((id) => {
                  const item = findItem(id)!, chance = box.odds.find((o) => o.id === id)?.chance;
                  return (
                    <li key={id} data-owned={chance === undefined}>
                      <AvatarPreview items={wearItem(item.slot === "hair" ? base : equipped, id)} scale={3} />
                      <strong>{item.name}</strong>
                      <small>{RARITY_NAMES[item.rarity]}</small>
                      <b>{chance === undefined ? "보유 중" : percent(chance)}</b>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </>
  );
}
