import type { Metadata } from "next";
import { getDb } from "@/db";
import { requireUser } from "@/modules/auth/session";
import { getEquippedItems } from "@/modules/profile/profile";
import { getHall } from "@/modules/ranking/hall";
import { Dock } from "@/ui/Dock";
import { HallRoom } from "./HallRoom";
import styles from "@/world/inside.module.css";

export const metadata: Metadata = { title: "명예의 전당 안" };

export default async function HallInsidePage() {
  const user = await requireUser(), db = getDb();
  const [items, hall] = await Promise.all([getEquippedItems(db, user.id), getHall(db, user.id)]);
  return (
    <main className={styles.room}>
      <HallRoom items={items} me={user.nickname} hall={hall} />
      <div className={styles.menu}><Dock current="/hall" /></div>
    </main>
  );
}
