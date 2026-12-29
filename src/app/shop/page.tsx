import type { Metadata } from "next";
import { getDb } from "@/db";
import { requireUser } from "@/modules/auth/session";
import { DRAWN_SLOTS, findItem } from "@/modules/avatar/catalog";
import { getBalance } from "@/modules/points/ledger";
import { getEquippedItems } from "@/modules/profile/profile";
import { dailyWindow } from "@/modules/shop/rotation";
import { getDailyShop, getShopItems } from "@/modules/shop/shop";
import { SectionPage } from "@/ui/SectionPage";
import { Shop } from "./Shop";

export const metadata: Metadata = { title: "상점" };

export default async function ShopPage({ searchParams }: { searchParams: Promise<{ slot?: string | string[] }> }) {
  const user = await requireUser();
  const db = getDb();
  const now = new Date();
  const [items, daily, equipped, balance, { slot }] = await Promise.all([getShopItems(db, user.id, now), getDailyShop(db, user.id, now), getEquippedItems(db, user.id), getBalance(db, user.id), searchParams]);
  return (
    <SectionPage href="/shop">
      <Shop items={items.filter((i) => findItem(i.id))} daily={daily} dailyLeft={dailyWindow(now).until.getTime() - now.getTime()} equipped={equipped} balance={balance} initialSlot={DRAWN_SLOTS.find(([id]) => id === slot)?.[0] ?? "all"} />
    </SectionPage>
  );
}
