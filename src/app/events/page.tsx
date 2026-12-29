import type { Metadata } from "next";
import Link from "@/ui/Link";
import { getDb } from "@/db";
import { requireUser } from "@/modules/auth/session";
import { findItem, titleOf, wearItem } from "@/modules/avatar/catalog";
import { findEvent, prizesOf } from "@/modules/events/catalog";
import { getEvents, type EventView, type MissionView } from "@/modules/events/events";
import { getEquippedItems } from "@/modules/profile/profile";
import { AvatarPreview } from "@/ui/AvatarPreview";
import { SectionPage } from "@/ui/SectionPage";
import { Claim } from "./Claim";
import { daysLeft, daysUntil, eventDates, PHASES } from "./labels";
import styles from "./events.module.css";

export const metadata: Metadata = { title: "이벤트" };

/** 펼치지 않아도 보이는 다가오는 이벤트의 수 */
const SOON = 4;
const nameOf = (id: string) => { const item = findItem(id)!; return item.slot === "title" ? `칭호 '${item.name}'` : item.name; };

/** 내 캐릭터가 이 이벤트의 선물을 걸친 모습 */
function Scene({ event, worn, scale }: { event: EventView; worn: readonly string[]; scale: number }) {
  const prizes = prizesOf(findEvent(event.id)!), items = [event.scene, ...prizes.filter((id) => titleOf([id]) === undefined)].reduce<string[]>(wearItem, [...worn]);
  return <div className={styles.scene}><AvatarPreview items={items} scale={scale} scenery animated={event.phase !== "past"} /></div>;
}

function Mission({ mission: m }: { mission: MissionView }) {
  const ready = !m.done && m.progress >= m.target;
  return (
    <li data-done={m.done || undefined} data-ready={ready || undefined}>
      <strong>{m.title}</strong>
      <b>{m.points}포인트{m.items?.map((id) => <span key={id}>{nameOf(id)}</span>)}</b>
      <progress value={m.progress} max={m.target} aria-label={`${m.title} 진행도`} />
      <small>{m.done ? "받았어요" : ready ? "받을 수 있어요" : `${m.progress} / ${m.target}`}</small>
    </li>
  );
}

function Coming({ event: e, worn, now }: { event: EventView; worn: readonly string[]; now: Date }) {
  return (
    <li>
      <Scene event={e} worn={worn} scale={2} />
      <div>
        <h3>{e.title}</h3>
        <p className={styles.when}>{eventDates(e)} <b>{e.paused ? "쉬어요" : daysUntil(e.start, now)}</b></p>
        <p>{e.summary}</p>
        <p className={styles.prizes}>선물: {prizesOf(findEvent(e.id)!).map(nameOf).join(", ")}</p>
      </div>
    </li>
  );
}

export default async function EventsPage() {
  const user = await requireUser(), db = getDb(), now = new Date();
  const [events, worn] = await Promise.all([getEvents(db, user.id, now), getEquippedItems(db, user.id)]);
  const open = events.filter((e) => e.phase === "live" || (e.phase === "closing" && (e.ready > 0 || e.paused))), coming = events.filter((e) => e.phase === "upcoming"), past = events.filter((e) => !open.includes(e) && !coming.includes(e)).reverse();
  return (
    <SectionPage href="/" title="이벤트" summary="날짜마다 열리는 잔치에서 미션을 채우고 선물을 받는 곳" icon="event">
      {open.map((e) => (
        <section key={e.id} className={styles.event} aria-label={e.title}>
          <Scene event={e} worn={worn} scale={4} />
          <div>
            <h2>{e.title}</h2>
            <p className={styles.when}>{eventDates(e)} <b>{e.phase === "live" ? daysLeft(e.end, now) : PHASES[e.phase]}</b></p>
            <p>{e.summary}</p>
            {e.paused ? <p role="status">운영진이 잠시 멈췄어요. 그동안 한 일은 다시 열리면 함께 세어요.</p> : <Claim id={e.id} title={e.title} ready={e.ready} />}
          </div>
          <ul className={styles.missions}>{e.missions.map((m) => <Mission key={m.id} mission={m} />)}</ul>
        </section>
      ))}
      {!open.length && <p className={styles.none}>지금 열린 이벤트가 없어요. 다음 이벤트는 날짜가 되면 저절로 시작해요.</p>}
      <p className={styles.note}>시작한 뒤에 한 일만 세어요. 받지 않은 보상은 이벤트가 끝난 다음 날 새벽에 저절로 들어와요. 게임 기록은 포인트를 받을 만큼 잘한 판만 세요.</p>
      {coming.length > 0 && (
        <section aria-label="다가오는 이벤트">
          <h2 className={styles.title}>다가오는 이벤트</h2>
          {[coming.slice(0, SOON), coming.slice(SOON)].map((list, i) => {
            const cards = <ul className={styles.coming}>{list.map((e) => <Coming key={e.id} event={e} worn={worn} now={now} />)}</ul>;
            return i === 0 ? <div key={i}>{cards}</div> : list.length > 0 && <details key={i} className={styles.later}><summary>그다음 이벤트 {list.length}개 더 보기</summary>{cards}</details>;
          })}
        </section>
      )}
      {past.length > 0 && (
        <section aria-label="지난 이벤트">
          <h2 className={styles.title}>지난 이벤트</h2>
          <ul className={styles.past}>{past.map((e) => <li key={e.id}><strong>{e.title}</strong> <span>{eventDates(e)}</span> <b>{e.missions.filter((m) => m.done).length} / {e.missions.length} 완료</b></li>)}</ul>
        </section>
      )}
      <p className={styles.links}><Link href="/gacha">상자 열러 가기</Link><Link href="/missions">미션 보기</Link><Link href="/attendance">출석하러 가기</Link></p>
    </SectionPage>
  );
}
