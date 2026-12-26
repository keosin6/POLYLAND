import type { Metadata } from "next";
import { getDb } from "@/db";
import { requireUser } from "@/modules/auth/session";
import { getBalance } from "@/modules/points/ledger";
import { getEquippedItems } from "@/modules/profile/profile";
import { getBoxes } from "@/modules/shop/box";
import { SectionPage } from "@/ui/SectionPage";
import { Gacha } from "./Gacha";

export const metadata: Metadata = { title: "뽑기" };

export default async function GachaPage() {
  const user = await requireUser();
  const db = getDb();
  const [boxes, equipped, balance] = await Promise.all([getBoxes(db, user.id), getEquippedItems(db, user.id), getBalance(db, user.id)]);
  return <SectionPage href="/gacha" title="뽑기" summary="포인트로 상자를 열어 여기서만 나오는 머리와 옷, 날개와 친구를 얻는 곳" icon="box"><Gacha boxes={boxes} equipped={equipped} balance={balance} /></SectionPage>;
}
