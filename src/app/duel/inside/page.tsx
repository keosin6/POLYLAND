import type { Metadata } from "next";
import { getDb } from "@/db";
import { requireUser } from "@/modules/auth/session";
import { getCasinoDay } from "@/modules/casino/bank";
import { getDuels, getTallies, isDuelOpen, settleDuels } from "@/modules/duel/duels";
import { getBalance } from "@/modules/points/ledger";
import { getEquippedItems } from "@/modules/profile/profile";
import { Dock } from "@/ui/Dock";
import styles from "@/world/inside.module.css";
import { DUEL_TABLES } from "@/world/parlors";
import { standAt } from "@/world/standAt";
import { DuelRoom } from "./DuelRoom";

export const metadata: Metadata = { title: "대결장 안" };

export default async function DuelInsidePage({ searchParams }: { searchParams: Promise<{ at?: string | string[] }> }) {
  const user = await requireUser(), db = getDb();
  // 두 사람이 모두 나간 대결의 포인트가 잔액에 들어오게 먼저 정리한다.
  await settleDuels(db);
  const [items, rooms, tallies, open, balance, day, { at }] = await Promise.all([getEquippedItems(db, user.id), getDuels(db, user.id), getTallies(db, user.id), isDuelOpen(db), getBalance(db, user.id), getCasinoDay(db, user.id), searchParams]);
  return (
    <main className={styles.room}>
      <DuelRoom items={items} rooms={rooms} tallies={tallies} running={open} balance={balance} left={day.left} start={standAt(DUEL_TABLES, at)} />
      <div className={styles.menu}><Dock current="/duel" /></div>
    </main>
  );
}
