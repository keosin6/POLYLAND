"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { DuelSummary, Tally } from "@/modules/duel/duels";
import { type DuelGameId, findDuel } from "@/modules/duel/games";
import { STAKES, stakeText } from "@/modules/duel/room";
import { FROM_INSIDE } from "@/ui/BackLink";
import ui from "@/ui/controls.module.css";
import Link from "@/ui/Link";
import styles from "@/world/inside.module.css";
import { beforeStation, DUEL_TABLES } from "@/world/parlors";
import play from "@/world/play.module.css";
import { type Exhibit, RoomWorld } from "@/world/RoomWorld";
import { ROOMS } from "@/world/rooms";
import { Match } from "../Match";

interface Props { items: readonly string[]; rooms: readonly DuelSummary[]; tallies: Partial<Record<DuelGameId, Tally>>; running: boolean; balance: number; left: number; start?: { x: number; z: number } }

export function DuelRoom({ items, rooms, tallies, running, balance, left, start }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState<string | null>(null), [stake, setStake] = useState(0);
  const at = (id: string) => rooms.filter((r) => r.gameId === id);
  const exhibits: Exhibit[] = DUEL_TABLES.map((s): Exhibit => {
    const here = at(s.id), waiting = here.find((r) => !r.playing && !r.mine);
    return { id: s.id, title: findDuel(s.id)!.title, note: waiting ? `${waiting.names[0]}님이 기다려요` : here.some((r) => r.playing) ? "두는 중" : undefined, at: beforeStation(s), tag: [s.x, s.tag, s.z] };
  });
  const game = open ? findDuel(open) : undefined, here = game ? at(game.id) : [], mine = rooms.find((r) => r.mine), waiting = here.filter((r) => !r.playing && !r.mine), tally = game && tallies[game.id];
  return (
    // 누가 기다리는지는 판을 살펴볼 때 다시 읽는다.
    <RoomWorld room={ROOMS.duel} shared="duel" start={start} items={items} exhibits={exhibits} open={open} lift={0.27} onOpen={(id) => { setOpen(id); if (id) router.refresh(); }} fallback={{ href: "/duel", label: "대결 목록으로 보기" }}
      loadPlace={async () => (await import("@/world/stages/parlor")).duelPlace()}>
      {game ? (
        <section className={styles.board} data-side={(DUEL_TABLES.find((s) => s.id === open)?.x ?? 0) > 5 ? "left" : "right"} role="dialog" aria-label={game.title}>
          <header className={play.closable}><h2>{game.title}</h2><p>{game.tagline}. {tally ? `내 전적 ${tally.win}승 ${tally.draw}무 ${tally.lose}패` : "아직 둔 적이 없어요"}</p><button type="button" className={ui.secondary} onClick={() => setOpen(null)}>닫기</button></header>
          {(mine || here.length > 0) && (
            <ul className={play.links}>
              {mine && <li className={styles.free}><Link href={`/duel/${mine.id}?${FROM_INSIDE}`}><b>내 {mine.title} 방</b><span>돌아가기</span></Link></li>}
              {here.filter((r) => !r.mine).map((r) => <li key={r.id} className={styles.free}><Link href={`/duel/${r.id}?${FROM_INSIDE}`}><b>{r.names.join(" 대 ")}</b><span>{stakeText(r.stake)}, {r.playing ? "구경하기" : "함께 두기"}</span></Link></li>)}
            </ul>
          )}
          {!running && <p className={play.text}>조직원과의 대결은 지금 쉬는 중이에요. AI와는 둘 수 있어요.</p>}
          <div className={play.stakes} role="group" aria-label="걸 포인트">{STAKES.map((n) => <button key={n} type="button" aria-pressed={stake === n} disabled={n > Math.min(balance, left)} onClick={() => setStake(n)}>{n || "안 걸기"}</button>)}</div>
          <p className={play.text}>{stake ? `두 사람이 ${stake}포인트씩 내고 이긴 사람이 모두 받아요.` : `보유 ${balance.toLocaleString("ko-KR")}포인트. AI와는 걸지 않고 둬요.`}</p>
          <div className={play.match}><Match key={game.id} inside game={game.id} title={game.title} stake={stake} waiting={waiting.find((r) => r.stake === stake)?.names[0] ?? null} /></div>
        </section>
      ) : <p className={styles.hint}><span className={styles.keys}>판 앞에서 Enter를 누르면 상대를 찾거나 AI와 둘 수 있어요</span><span className={styles.touch}>이름표를 누르면 상대를 찾거나 AI와 둘 수 있어요</span></p>}
    </RoomWorld>
  );
}
