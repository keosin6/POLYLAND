"use client";

import { useState } from "react";
import { boxOf, findBox } from "@/modules/avatar/boxes";
import { findItem, RARITY_NAMES, type Rarity } from "@/modules/avatar/catalog";
import type { BoxStatus } from "@/modules/shop/box";
import { ItemPicture } from "@/ui/AvatarPreview";
import { listView } from "@/ui/views";
import ui from "@/ui/controls.module.css";
import Link from "@/ui/Link";
import { type Exhibit, RoomWorld } from "@/world/RoomWorld";
import styles from "@/world/inside.module.css";
import { frontOf, GRAND, MACHINES, MODELS, ROOMS } from "@/world/rooms";
import { points, useGacha } from "../useGacha";
import own from "./gachaRoom.module.css";

const GRADES: readonly Rarity[] = ["mythic", "epic", "rare", "uncommon"];
const PREVIEWS = 2;

export function GachaRoom({ boxes, items, balance, models }: { boxes: readonly BoxStatus[]; items: readonly string[]; balance: number; models: readonly { title: string; pieces: string[]; look: string[] }[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const gacha = useGacha(boxes, items, balance);
  // 마네킹 앞에서는 그 세트의 아이템마다 나오는 상자를 알려 준다.
  const model = models.find((_, i) => open === `model${i}`), box = boxes.find((b) => b.id === open);
  const exhibits: Exhibit[] = [
    ...MACHINES.flatMap((m): Exhibit[] => { const b = boxes.find((o) => o.id === m.id); return b ? [{ id: m.id, title: findBox(m.id)!.name, note: b.odds.length ? `${b.total - b.odds.length} / ${b.total}` : "모두 모음", at: frontOf(m), tag: [m.x, m.id === GRAND.id ? 5.15 : 3.4, m.z] }] : []; }),
    ...models.map(({ title }, i): Exhibit => ({ id: `model${i}`, title, note: "오늘의 세트", at: [MODELS[i]![0], MODELS[i]![1] + 1.5], tag: [MODELS[i]![0], 3.35, MODELS[i]![1]] })),
  ];
  const side = (exhibits.find((e) => e.id === open)?.at[0] ?? 0) > 6 ? "left" : "right";
  return (
    <RoomWorld room={ROOMS.gacha} shared="gacha" items={items} exhibits={exhibits} open={open} onOpen={setOpen} paused={!!gacha.opening} fallback={{ href: "/gacha", label: "상자 목록으로 보기" }}
      loadPlace={async () => (await import("@/world/stages/gacha")).gachaPlace({ models: models.map((m) => m.look) })}>
      {box ? <BoxCard box={box} items={items} balance={balance} side={side} gacha={gacha} onClose={() => setOpen(null)} />
        : model ? <SetCard title={model.title} pieces={model.pieces} boxes={boxes} side={side} onOpen={setOpen} />
        : <p className={styles.hint}><strong>{points(balance)}</strong> 있어요. <span className={styles.keys}>기계 앞에서 Enter를 누르면 뽑을 수 있어요</span><span className={styles.touch}>이름표를 누르면 뽑을 수 있어요</span></p>}
      {gacha.opening}
    </RoomWorld>
  );
}

function BoxCard({ box, items, balance, side, gacha, onClose }: { box: BoxStatus; items: readonly string[]; balance: number; side: string; gacha: ReturnType<typeof useGacha>; onClose(): void }) {
  const { name, summary } = findBox(box.id)!, short = box.price - balance;
  const grades = GRADES.map((rarity) => ({ rarity, chance: box.odds.reduce((sum, o) => sum + (findItem(o.id)!.rarity === rarity ? o.chance : 0), 0) })).filter((g) => g.chance > 0);
  // 아직 없는 것 가운데 가장 귀한 것을 보여 준다.
  const best = [...box.odds].sort((a, b) => GRADES.indexOf(findItem(a.id)!.rarity) - GRADES.indexOf(findItem(b.id)!.rarity)).slice(0, PREVIEWS);
  return (
    <section className={`${styles.board} ${own.card}`} data-side={side} role="dialog" aria-label={name}>
      <header className={box.odds.length ? own.head : undefined}>
        <h2>{name}</h2>
        <p>{summary}</p>
      </header>
      {box.odds.length > 0 ? (
        <>
          <ul className={own.previews} aria-label="아직 없는 아이템">
            {best.map(({ id }) => <li key={id} className={own.piece}><ItemPicture worn={items} slot={findItem(id)!.slot} id={id} view={listView(findBox(box.id)!.slots)} /><span>{findItem(id)!.name}</span></li>)}
          </ul>
          <p className={own.chances}>{grades.map((g) => <span key={g.rarity} data-rarity={g.rarity}>{RARITY_NAMES[g.rarity]} <b>{Math.round(g.chance * 100)}%</b></span>)}</p>
          <p className={own.count}>{box.total}개 가운데 {box.total - box.odds.length}개를 모았어요. 이미 가진 것은 나오지 않아요.</p>
        </>
      ) : <p className={styles.none}>이 상자의 아이템을 모두 모았어요!</p>}
      {!gacha.opening && gacha.note(box.id)}
      <p className={own.wallet}><b data-testid="balance">{points(balance)}</b>{box.odds.length > 0 && short > 0 && <span>{points(short)}가 더 필요해요</span>}</p>
      <div className={styles.actions}>
        {box.odds.length > 0 && short <= 0 && <button type="button" className={ui.primary} disabled={gacha.pending} onClick={() => gacha.open(box)}>{points(box.price)}로 뽑기</button>}
        <Link className={ui.secondary} href={`/gacha#${box.id}`} aria-label={`${name} 목록에서 보기`}>목록</Link>
        <button type="button" className={ui.secondary} onClick={onClose}>닫기</button>
      </div>
    </section>
  );
}

/** 오늘의 세트 한 벌. 아이템을 누르면 그것이 나오는 상자가 열린다. */
function SetCard({ title, pieces, boxes, side, onOpen }: { title: string; pieces: readonly string[]; boxes: readonly BoxStatus[]; side: string; onOpen(id: string | null): void }) {
  return (
    <section className={`${styles.board} ${own.card}`} data-side={side} role="dialog" aria-label={title}>
      <header><h2>{title}</h2><p>오늘의 세트예요. 아이템을 누르면 나오는 상자를 볼 수 있어요.</p></header>
      <ul className={own.pieces}>
        {pieces.map((id) => {
          const box = boxOf(id)!, owned = !boxes.find((b) => b.id === box.id)!.odds.some((o) => o.id === id);
          return <li key={id} className={styles.free}><button type="button" onClick={() => onOpen(box.id)}><span>{findItem(id)!.name}</span><b>{owned ? "보유 중" : box.name}</b></button></li>;
        })}
      </ul>
      <div className={styles.actions}><button type="button" className={ui.secondary} onClick={() => onOpen(null)}>닫기</button></div>
    </section>
  );
}
