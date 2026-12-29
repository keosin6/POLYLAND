import type { Metadata } from "next";
import { getDb } from "@/db";
import { requireUser } from "@/modules/auth/session";
import { getOwnedItems } from "@/modules/avatar/wardrobe";
import { getEquippedItems } from "@/modules/profile/profile";
import { Dock } from "@/ui/Dock";
import styles from "@/world/inside.module.css";
import { FittingRoom } from "./FittingRoom";

export const metadata: Metadata = { title: "의상실 안" };

export default async function FittingRoomPage() {
  const user = await requireUser(), db = getDb();
  const [owned, equipped] = await Promise.all([getOwnedItems(db, user.id), getEquippedItems(db, user.id)]);
  return (
    <main className={styles.room}>
      <FittingRoom owned={owned} equipped={equipped} />
      <div className={styles.menu}><Dock current="/avatar" /></div>
    </main>
  );
}
