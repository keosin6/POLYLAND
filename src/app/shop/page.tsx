import type { Metadata } from "next";
import { getDb } from "@/db";
import { requireUser } from "@/modules/auth/session";
import { DRESS_SLOTS, findItem } from "@/modules/avatar/catalog";
import { getBalance } from "@/modules/points/ledger";
import { getEquippedItems } from "@/modules/profile/profile";
import { getShopItems } from "@/modules/shop/shop";
import { SectionPage } from "@/ui/SectionPage";
import { Shop } from "./Shop";

export const metadata: Metadata = { title: "상점" };

export default async function ShopPage({ searchParams }: { searchParams: Promise<{ slot?: string | string[] }> }) {
  const user = await requireUser();
  const db = getDb();
  const [items, equipped, balance, { slot }] = await Promise.all([getShopItems(db, user.id), getEquippedItems(db, user.id), getBalance(db, user.id), searchParams]);
  return (
    <SectionPage href="/shop">
      <Shop items={items.filter((i) => findItem(i.id))} equipped={equipped} balance={balance} initialSlot={DRESS_SLOTS.find(([id]) => id === slot)?.[0] ?? "all"} />
    </SectionPage>
  );
}
