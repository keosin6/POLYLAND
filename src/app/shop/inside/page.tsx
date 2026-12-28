import type { Metadata } from "next";
import { getDb } from "@/db";
import { kstDate } from "@/lib/time";
import { requireUser } from "@/modules/auth/session";
import { findItem } from "@/modules/avatar/catalog";
import { getBalance } from "@/modules/points/ledger";
import { getEquippedItems } from "@/modules/profile/profile";
import { getShopItems } from "@/modules/shop/shop";
import { Dock } from "@/ui/Dock";
import styles from "@/world/inside.module.css";
import { ShopRoom } from "./ShopRoom";

export const metadata: Metadata = { title: "상점 안" };

export default async function ShopInsidePage() {
  const user = await requireUser(), db = getDb();
  const [items, equipped, balance] = await Promise.all([getShopItems(db, user.id), getEquippedItems(db, user.id), getBalance(db, user.id)]);
  return (
    <main className={styles.room}>
      <ShopRoom items={items.filter((i) => findItem(i.id))} equipped={equipped} balance={balance} today={kstDate(new Date())} />
      <div className={styles.menu}><Dock current="/shop" /></div>
    </main>
  );
}
