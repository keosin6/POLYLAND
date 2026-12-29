import type { Metadata } from "next";
import { getDb } from "@/db";
import { kstDate } from "@/lib/time";
import { setPieces } from "@/modules/avatar/sets";
import { showcaseOf } from "@/modules/avatar/showcase";
import { requireUser } from "@/modules/auth/session";
import { getBalance } from "@/modules/points/ledger";
import { getEquippedItems } from "@/modules/profile/profile";
import { getBoxes } from "@/modules/shop/box";
import { Dock } from "@/ui/Dock";
import styles from "@/world/inside.module.css";
import { GachaRoom } from "./GachaRoom";

export const metadata: Metadata = { title: "뽑기방" };

export default async function GachaInsidePage() {
  const user = await requireUser(), db = getDb();
  const [boxes, items, balance] = await Promise.all([getBoxes(db, user.id), getEquippedItems(db, user.id), getBalance(db, user.id)]);
  return (
    <main className={styles.room}>
      <GachaRoom boxes={boxes} items={items} balance={balance} models={showcaseOf(kstDate(new Date())).map(({ set, look }) => ({ title: set.name, pieces: setPieces(set), look }))} />
      <div className={styles.menu}><Dock current="/gacha" /></div>
    </main>
  );
}
