import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDb } from "@/db";
import { requireUser } from "@/modules/auth/session";
import { boxOf } from "@/modules/avatar/boxes";
import { DRAWN_SLOTS, findItem } from "@/modules/avatar/catalog";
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

export default async function WingPage({ params }: { params: Promise<{ slot: string }> }) {
  const user = await requireUser(), { slot } = await params;
  if (!isWing(slot)) notFound();
  const db = getDb(), [dex, worn] = await Promise.all([getDex(db, user.id), getEquippedItems(db, user.id)]);
  const goods = byPride(dex.flatMap((e) => {
    const item = findItem(e.id);
    if (item?.slot !== slot) return [];
    const box = boxOf(e.id);
    return [{ id: e.id, owned: !!e.acquiredAt, rarity: item.rarity, text: e.acquiredAt ? `${day(e.acquiredAt)}에 얻었어요.` : e.source, href: e.acquiredAt ? null : box ? `/gacha#${box.id}` : e.source.startsWith("상점") ? "/shop" : null }];
  }));
  return (
    <main className={styles.room}>
      <WingRoom slot={slot} title={titleOf(slot)!} goods={goods} worn={worn} />
      <div className={styles.menu}><Dock current="/collection" /></div>
    </main>
  );
}
