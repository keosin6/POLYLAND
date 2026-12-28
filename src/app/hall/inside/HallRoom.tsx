"use client";

import { useState } from "react";
import type { Hall } from "@/modules/ranking/hall";
import ui from "@/ui/controls.module.css";
import Link from "@/ui/Link";
import { profileHref } from "@/ui/navigation";
import { type Exhibit, RoomWorld } from "@/world/RoomWorld";
import { PODIUM, ROOMS, STAND_SIZE, STANDS } from "@/world/rooms";
import styles from "@/world/inside.module.css";

export function HallRoom({ items, me, hall }: { items: readonly string[]; me: string; hall: Hall }) {
  const [open, setOpen] = useState<string | null>(null);
  const boards = new Map(hall.boards.map((b) => [b.id, b])), board = open ? boards.get(open) : undefined;
  const exhibits: Exhibit[] = [
    { id: "overall", title: "종합 순위", note: boards.get("overall")!.top[0]?.nickname ?? "첫 주인을 기다려요", at: [0, PODIUM.z + PODIUM.d / 2 + 1], tag: [0, 4.6, PODIUM.z] },
    ...STANDS.flatMap(({ id, x, z }): Exhibit[] => { const b = boards.get(id); return b ? [{ id, title: b.title, note: b.top[0]?.nickname ?? "첫 주인을 기다려요", at: [x, z + STAND_SIZE.d / 2 + 0.8], tag: [x, b.top.length ? 3.1 : 2.2, z] }] : []; }),
  ];
  return (
    <RoomWorld room={ROOMS.hall} shared="hall" items={items} exhibits={exhibits} open={open} onOpen={setOpen} fallback={{ href: "/hall", label: "순위표로 보기" }}
      loadPlace={async () => (await import("@/world/stages/hall")).hallPlace(hall)}>
      {board ? (
        <section className={styles.board} data-side={(exhibits.find((e) => e.id === board.id)?.at[0] ?? 0) > 6 ? "left" : "right"} role="dialog" aria-label={board.title}>
          <header>
            <h2>{board.title}</h2>
            <p>{board.about}</p>
          </header>
          {board.top.length ? (
            <ol>
              {board.top.map((l) => (
                <li key={l.nickname} data-rank={l.rank} data-me={l.nickname === me || undefined}><b>{l.rank}</b><Link href={profileHref(l.nickname)}>{l.nickname}</Link><strong>{l.value}</strong></li>
              ))}
            </ol>
          ) : <p className={styles.none}>아직 이 자리의 주인이 없어요. 첫 기록을 남겨 보세요!</p>}
          {board.top.length > 0 && <p className={styles.mine}>{board.mine ? `나는 ${board.mine.rank}위, ${board.mine.value}예요.` : "아직 내 기록이 없어요."}</p>}
          <div className={styles.actions}>
            {board.play && <Link className={ui.primary} href={board.play}>기록에 도전하기</Link>}
            <Link className={ui.secondary} href={board.href}>전체 순위</Link>
            <button type="button" className={ui.secondary} onClick={() => setOpen(null)}>닫기</button>
          </div>
        </section>
      ) : <p className={styles.hint}><span className={styles.keys}>받침대 앞에서 Enter를 누르면 순위가 보여요</span><span className={styles.touch}>이름표를 누르면 순위가 보여요</span></p>}
    </RoomWorld>
  );
}
