import type { Metadata } from "next";
import { getDb } from "@/db";
import { requireUser } from "@/modules/auth/session";
import { getOwnedItems } from "@/modules/avatar/wardrobe";
import { getEquippedItems } from "@/modules/profile/profile";
import { SectionPage } from "@/ui/SectionPage";
import { Wardrobe } from "./Wardrobe";

export const metadata: Metadata = { title: "의상실" };

export default async function AvatarPage() {
  const user = await requireUser();
  const [owned, equipped] = await Promise.all([getOwnedItems(getDb(), user.id), getEquippedItems(getDb(), user.id)]);
  return <SectionPage href="/avatar"><Wardrobe owned={owned} equipped={equipped} /></SectionPage>;
}
