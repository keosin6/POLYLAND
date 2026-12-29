import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDb } from "@/db";
import { requireUser } from "@/modules/auth/session";
import { boxOf } from "@/modules/avatar/boxes";
import { DRAWN_SLOTS, findItem } from "@/modules/avatar/catalog";
import { kindOf, KINDS } from "@/modules/avatar/kinds";
import { getDex } from "@/modules/collection/collection";
import { getEquippedItems } from "@/modules/profile/profile";
import { Dock } from "@/ui/Dock";
import styles from "@/world/inside.module.css";
import { byPride, isWing } from "@/world/library";
import { WingRoom } from "./WingRoom";

const titleOf = (slot: string) => DRAWN_SLOTS.find(([id]) => id === slot)?.[1];
export async function generateMetadata({ params }: { params: Promise<{ slot: string }> }): Promise<Metadata> {
  return { title: `${titleOf((await params).slot) ?? "도감"} 전시실` };
}
const day = (date: Date) => date.toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul", year: "numeric", month: "long", day: "numeric" });

export default async function WingPage({ params, searchParams }: { params: Promise<{ slot: string }>; searchParams: Promise<{ kind?: string | string[] }> }) {
  const user = await requireUser(), { slot } = await params, asked = (await searchParams).kind;
  if (!isWing(slot)) notFound();
  const db = getDb(), [dex, worn] = await Promise.all([getDex(db, user.id), getEquippedItems(db, user.id)]);
  const goods = byPride(dex.flatMap((e) => {
    const item = findItem(e.id);
    if (item?.slot !== slot) return [];
    const box = boxOf(e.id);
    return [{ id: e.id, owned: !!e.acquiredAt, rarity: item.rarity, text: e.acquiredAt ? `${day(e.acquiredAt)}에 얻었어요.` : e.source, href: e.acquiredAt ? null : box ? `/gacha#${box.id}` : e.source.startsWith("상점") ? "/shop" : null }];
  }));
  // 머리와 얼굴은 수백 가지라 한 방에 걸면 끝까지 걷기 멀다. 갈래마다 방을 나눈다.
  const kinds = (KINDS[slot] ?? []).map(([id, name]) => { const list = goods.filter((g) => kindOf(g.id) === id); return { id, name, total: list.length, owned: list.filter((g) => g.owned).length }; });
  const mine = kindOf(worn.find((id) => id.startsWith(`${slot}.`)) ?? ""), kind = kinds.find((k) => k.id === asked) ?? kinds.find((k) => k.id === mine) ?? kinds[0];
  return (
    <main className={styles.room}>
      <WingRoom key={kind?.id} slot={slot} title={kind?.name ?? titleOf(slot)!} kind={kind?.id} kinds={kinds} goods={kind ? goods.filter((g) => kindOf(g.id) === kind.id) : goods} worn={worn} />
      <div className={styles.menu}><Dock current="/collection" /></div>
    </main>
  );
}
