import type { Metadata } from "next";
import { getDb } from "@/db";
import { requireUser } from "@/modules/auth/session";
import { playDuel, type DuelNews } from "@/modules/duel/duels";
import { findDuel } from "@/modules/duel/games";
import { DuelError } from "@/modules/duel/room";
import { BackLink, type From } from "@/ui/BackLink";
import { SectionPage } from "@/ui/SectionPage";
import styles from "../duel.module.css";
import { RulesNote } from "../Rules";
import { Duel } from "./Duel";

export const metadata: Metadata = { title: "대결" };
const UUID = /^[0-9a-f-]{36}$/;

export default async function RoomPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: From }) {
  const { id } = await params, user = await requireUser();
  let start: DuelNews | null = null;
  try { if (UUID.test(id)) start = await playDuel(getDb(), user.id, id, { kind: "look", step: -1 }); } catch (error) { if (!(error instanceof DuelError)) throw error; }
  const game = start && findDuel(start.view!.gameId)!;
  return (
    <SectionPage chat href="/duel" title={game ? `${game.title} 대결` : "대결"} summary={game?.tagline ?? "이 방은 닫혔어요"} icon="duel">
      <BackLink from={searchParams} home="/duel" at={game?.id} title="대결장" className={styles.back} />
      {start && game ? <><Duel id={id} me={user.id} start={start} /><RulesNote game={game.id} turn={game.turnMs} /></> : <p>두 사람이 모두 나가서 닫힌 방이에요. 대결장에서 상대를 새로 찾아 주세요.</p>}
    </SectionPage>
  );
}
