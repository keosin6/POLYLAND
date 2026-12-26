import type { Metadata } from "next";
import { getDb } from "@/db";
import { requireUser } from "@/modules/auth/session";
import { getBalance } from "@/modules/points/ledger";
import { getEquippedItems } from "@/modules/profile/profile";
import { getBoxes } from "@/modules/shop/box";
import { SectionPage } from "@/ui/SectionPage";
import { Boxes } from "./Boxes";

export const metadata: Metadata = { title: "랜덤 상자" };

export default async function BoxesPage() {
  const user = await requireUser();
  const db = getDb();
  const [boxes, equipped, balance] = await Promise.all([getBoxes(db, user.id), getEquippedItems(db, user.id), getBalance(db, user.id)]);
  return <SectionPage href="/shop" title="랜덤 상자" summary="포인트로 열어 새 머리와 옷을 얻는 곳"><Boxes boxes={boxes} equipped={equipped} balance={balance} /></SectionPage>;
}
