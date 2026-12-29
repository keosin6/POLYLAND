import type { Metadata } from "next";
import { getDb } from "@/db";
import { kstDate } from "@/lib/time";
import { requireUser } from "@/modules/auth/session";
import { findItem } from "@/modules/avatar/catalog";
import { getBalance } from "@/modules/points/ledger";
import { getEquippedItems } from "@/modules/profile/profile";
import { dailyWindow } from "@/modules/shop/rotation";
import { getDailyShop, getShopItems } from "@/modules/shop/shop";
import { Dock } from "@/ui/Dock";
import styles from "@/world/inside.module.css";
import { ShopRoom } from "./ShopRoom";

export const metadata: Metadata = { title: "상점 안" };

export default async function ShopInsidePage() {
  const user = await requireUser(), db = getDb(), now = new Date();
  const [items, daily, equipped, balance] = await Promise.all([getShopItems(db, user.id, now), getDailyShop(db, user.id, now), getEquippedItems(db, user.id), getBalance(db, user.id)]);
  return (
    <main className={styles.room}>
      <ShopRoom items={items.filter((i) => findItem(i.id))} daily={daily} dailyLeft={dailyWindow(now).until.getTime() - now.getTime()} equipped={equipped} balance={balance} today={kstDate(now)} />
      <div className={styles.menu}><Dock current="/shop" /></div>
    </main>
  );
}
