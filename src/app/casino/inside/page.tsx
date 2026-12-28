import type { Metadata } from "next";
import { getDb } from "@/db";
import { requireUser } from "@/modules/auth/session";
import { getCasinoDay, isCasinoOpen } from "@/modules/casino/bank";
import { getTables } from "@/modules/casino/tables";
import { getBalance } from "@/modules/points/ledger";
import { getEquippedItems } from "@/modules/profile/profile";
import { Dock } from "@/ui/Dock";
import styles from "@/world/inside.module.css";
import { CASINO_STATIONS } from "@/world/parlors";
import { standAt } from "@/world/standAt";
import { CasinoRoom } from "./CasinoRoom";

export const metadata: Metadata = { title: "도박장 안" };

export default async function CasinoInsidePage({ searchParams }: { searchParams: Promise<{ at?: string | string[] }> }) {
  const user = await requireUser(), db = getDb();
  // 탁자를 먼저 정리해야 자리를 비운 사이에 돌아온 칩이 잔액에 들어 있다.
  const tables = await getTables(db, user.id);
  const [balance, day, open, items, { at }] = await Promise.all([getBalance(db, user.id), getCasinoDay(db, user.id), isCasinoOpen(db), getEquippedItems(db, user.id), searchParams]);
  return (
    <main className={styles.room}>
      <CasinoRoom items={items} balance={balance} left={day.left} running={open} tables={tables.map(({ id, people, mine }) => ({ id, people, mine: !!mine }))} start={standAt(CASINO_STATIONS, at)} />
      <div className={styles.menu}><Dock current="/casino" /></div>
    </main>
  );
}
