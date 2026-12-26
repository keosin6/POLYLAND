import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getEquippedItems } from "@/modules/profile/profile";
import { getDb } from "@/db";
import { requireUser } from "@/modules/auth/session";
import { findDuel } from "@/modules/duel/games";
import Link from "@/ui/Link";
import { SectionPage } from "@/ui/SectionPage";
import styles from "../../duel.module.css";
import { RulesNote } from "../../Rules";
import { Practice } from "./Practice";

type Props = { params: Promise<{ game: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> { return { title: `${findDuel((await params).game)?.title ?? ""} AI 대결` }; }
export default async function PracticePage({ params }: Props) {
  const game = findDuel((await params).game);
  if (!game) notFound();
  const user = await requireUser();
  return (
    <SectionPage href="/duel" title={`${game.title}, AI와 한 판`} summary={game.tagline} icon="duel">
      <Link href="/duel" className={styles.back}>대결장으로</Link>
      <Practice game={game.id} items={await getEquippedItems(getDb(), user.id)} />
      <RulesNote game={game.id} />
    </SectionPage>
  );
}
