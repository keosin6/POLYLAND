"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { BUY_IN, casinoGame, SEATS, TABLE_GROUPS, TABLES } from "@/modules/casino/config";
import { FROM_INSIDE } from "@/ui/BackLink";
import ui from "@/ui/controls.module.css";
import Link from "@/ui/Link";
import styles from "@/world/inside.module.css";
import { beforeStation, CASINO_STATIONS, YARD } from "@/world/parlors";
import play from "@/world/play.module.css";
import { type Exhibit, RoomWorld } from "@/world/RoomWorld";
import { ROOMS } from "@/world/rooms";

interface Table { id: string; people: readonly string[]; mine: boolean }
interface Props { items: readonly string[]; balance: number; left: number; running: boolean; tables: readonly Table[]; start?: { x: number; z: number } }

export function CasinoRoom({ items, balance, left, running, tables, start }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState<string | null>(null);
  const groupOf = (id: string | null) => TABLE_GROUPS.find((g) => g.id === id);
  const seated = (id: string) => TABLES.filter((t) => t.group === id).reduce((sum, t) => sum + (tables.find((x) => x.id === t.id)?.people.length ?? 0), 0);
  const exhibits: Exhibit[] = CASINO_STATIONS.map((s): Exhibit => {
    const place = { id: s.id, at: beforeStation(s), tag: [s.x, s.tag, s.z] as const }, group = groupOf(s.id);
    if (s.id === YARD) return { ...place, title: "마당 놀이", note: "게시판" };
    if (group) return { ...place, title: group.title, note: seated(s.id) ? `${seated(s.id)}명 앉아 있어요` : "빈자리 많아요" };
    return { ...place, title: casinoGame(s.id)!.title };
  });
  const group = groupOf(open), game = open && !group && open !== YARD ? casinoGame(open) : undefined, side = (CASINO_STATIONS.find((s) => s.id === open)?.x ?? 0) > 5 ? "left" : "right";
  // 탁자에 누가 앉았는지는 살펴볼 때 다시 읽는다.
  const look = (id: string | null) => { setOpen(id); if (groupOf(id)) router.refresh(); };
  const close = <button type="button" className={ui.secondary} onClick={() => setOpen(null)}>닫기</button>;
  const purse = <dl className={play.facts}><div><dt>보유</dt><dd data-testid="balance">{balance.toLocaleString("ko-KR")}포인트</dd></div><div><dt>오늘 더 걸 수 있는 포인트</dt><dd>{left}</dd></div></dl>;
  return (
    <RoomWorld room={ROOMS.casino} shared="casino" start={start} items={items} exhibits={exhibits} open={open} onOpen={look} fallback={{ href: "/casino", label: "도박장 목록으로 보기" }}
      loadPlace={async () => (await import("@/world/stages/parlor")).casinoPlace()}>
      {game ? (
        <section className={styles.board} data-side={side} role="dialog" aria-label={game.title}>
          <header><h2>{game.title}</h2><p>{game.tagline}</p></header>
          {purse}
          <p className={play.text}>{running ? "포인트를 걸지 않고 연습할 수도 있어요." : "도박장은 지금 쉬는 중이에요. 이미 시작한 판은 끝까지 할 수 있어요."}</p>
          <div className={styles.actions}><Link className={ui.primary} href={`${game.href}?${FROM_INSIDE}`}>자리 잡기</Link><Link className={ui.secondary} href="/casino">도박장 약속</Link>{close}</div>
        </section>
      ) : group ? (
        <section className={styles.board} data-side={side} role="dialog" aria-label={group.title}>
          <header><h2>{group.title}</h2><p>{group.tagline}</p></header>
          <ul className={play.links}>
            {TABLES.filter((t) => t.group === group.id).map((t) => { const now = tables.find((x) => x.id === t.id); return <li key={t.id} className={styles.free}><Link href={`/casino/table/${t.id}?${FROM_INSIDE}`}><b>{t.title.replace(`${group.title} `, "")}</b><span>{now?.mine ? "내 자리로" : `${t.real ? `${BUY_IN}포인트` : "연습"}, ${now?.people.length ?? 0}/${SEATS}명`}</span></Link></li>; })}
          </ul>
          {purse}
          {!running && <p className={play.text}>도박장은 지금 쉬는 중이에요.</p>}
          <div className={styles.actions}>{close}</div>
        </section>
      ) : open === YARD ? (
        <section className={styles.board} data-side="left" role="dialog" aria-label="마당 놀이">
          <header><h2>마당 놀이</h2><p>풍등과 경주는 도박장 앞마당에서 해요.</p></header>
          <ul className={play.links}>{["crash", "race"].map((id) => { const g = casinoGame(id)!; return <li key={id} className={styles.free}><Link href={`${g.href}?${FROM_INSIDE}`}><b>{g.title}</b><span>{g.tagline}</span></Link></li>; })}</ul>
          <div className={styles.actions}>{close}</div>
        </section>
      ) : <p className={styles.hint}><strong>{balance.toLocaleString("ko-KR")}포인트</strong> 있어요. <span className={styles.keys}>놀이 앞에서 Enter를 누르세요</span><span className={styles.touch}>이름표를 눌러 보세요</span></p>}
    </RoomWorld>
  );
}
