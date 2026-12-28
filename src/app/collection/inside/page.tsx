import type { Metadata } from "next";
import { getDb } from "@/db";
import { requireUser } from "@/modules/auth/session";
import { findItem } from "@/modules/avatar/catalog";
import { getDex } from "@/modules/collection/collection";
import { getEquippedItems } from "@/modules/profile/profile";
import { Dock } from "@/ui/Dock";
import styles from "@/world/inside.module.css";
import { isWing } from "@/world/library";
import { LibraryRoom } from "./LibraryRoom";

export const metadata: Metadata = { title: "도감 서고 안" };

export default async function LibraryPage({ searchParams }: { searchParams: Promise<{ from?: string | string[] }> }) {
  const user = await requireUser(), db = getDb(), { from } = await searchParams;
  const [dex, worn] = await Promise.all([getDex(db, user.id), getEquippedItems(db, user.id)]);
  return (
    <main className={styles.room}>
      <LibraryRoom worn={worn} from={typeof from === "string" && isWing(from) ? from : undefined} entries={dex.filter((e) => findItem(e.id)).map(({ id, acquiredAt, gone }) => ({ id, at: acquiredAt?.getTime() ?? null, gone }))} />
      <div className={styles.menu}><Dock current="/collection" /></div>
    </main>
  );
}
