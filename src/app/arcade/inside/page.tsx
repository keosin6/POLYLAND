import type { Metadata } from "next";
import { getDb } from "@/db";
import { findGame, formatScore, modesOf, modeTitle } from "@/games/catalog";
import { requireUser } from "@/modules/auth/session";
import { getEquippedItems } from "@/modules/profile/profile";
import { getBoards } from "@/modules/ranking/ranking";
import { getBests, getClosedGames } from "@/modules/runs/runs";
import { Dock } from "@/ui/Dock";
import styles from "@/world/inside.module.css";
import { CABINETS } from "@/world/parlors";
import { standAt } from "@/world/standAt";
import { ArcadeRoom, type Cabinet } from "./ArcadeRoom";

export const metadata: Metadata = { title: "오락실 안" };

export default async function ArcadeInsidePage({ searchParams }: { searchParams: Promise<{ at?: string | string[] }> }) {
  const user = await requireUser(), db = getDb();
  const [items, bests, closed, boards, { at }] = await Promise.all([getEquippedItems(db, user.id), getBests(db, user.id), getClosedGames(db), getBoards(db, "week"), searchParams]);
  const cabinets = CABINETS.map(({ id }): Cabinet => {
    const game = findGame(id)!, modes = modesOf(game).toReversed();
    // 난이도가 여럿이면 기록이 있는 가장 어려운 난이도를 보여 준다.
    const text = (mode: string, score: number) => [modeTitle(game, mode), formatScore(game, score)].filter(Boolean).join(" ");
    const best = modes.flatMap((m) => bests.find((b) => b.gameId === id && b.mode === m.id) ?? [])[0], first = modes.flatMap((m) => boards.find((b) => b.gameId === id && b.mode === m.id && b.rank === 1) ?? [])[0];
    return { id, title: game.title, tagline: game.tagline, closed: closed.has(id), best: best ? text(best.mode, best.score) : null, first: first ? `${first.nickname}, ${text(first.mode, first.score)}` : null };
  });
  return (
    <main className={styles.room}>
      <ArcadeRoom items={items} me={user.nickname} cabinets={cabinets} start={standAt(CABINETS, at)} />
      <div className={styles.menu}><Dock current="/arcade" /></div>
    </main>
  );
}
