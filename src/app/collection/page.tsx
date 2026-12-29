import type { Metadata } from "next";
import Link from "@/ui/Link";
import { getDb } from "@/db";
import { findGame, GAME_CATALOG } from "@/games/catalog";
import { getAchievements, type AchievementStatus } from "@/modules/achievements/achievements";
import { requireUser } from "@/modules/auth/session";
import { DRAWN_SLOTS, findItem, RARITY_NAMES } from "@/modules/avatar/catalog";
import { BOXES_WITH_SETS, setPieces } from "@/modules/avatar/sets";
import { completion, getDex, type DexEntry } from "@/modules/collection/collection";
import { getEquippedItems } from "@/modules/profile/profile";
import { ItemPicture } from "@/ui/AvatarPreview";
import { listView } from "@/ui/views";
import { SetPicture } from "@/ui/SetPicture";
import { SectionPage } from "@/ui/SectionPage";
import styles from "./collection.module.css";

export const metadata: Metadata = { title: "도감 서고" };

const day = (date: Date) => date.toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul", year: "numeric", month: "long", day: "numeric" });

function Meter({ label, owned, total, unit = "개" }: { label: string; owned: number; total: number; unit?: string }) {
  return (
    <div className={styles.meter}>
      <strong>{Math.floor((owned / Math.max(total, 1)) * 100)}%</strong>
      <span>{total}{unit} 가운데 {owned}{unit === "벌" ? "벌을" : "개를"} {label}</span>
      <progress value={owned} max={total} aria-label="달성률" />
    </div>
  );
}

function ItemDex({ entries, worn }: { entries: readonly DexEntry[]; worn: readonly string[] }) {
  return (
    <>
      <Meter label="모았어요" {...completion(entries)} />
      {DRAWN_SLOTS.map(([slot, title]) => {
        const list = entries.filter((e) => findItem(e.id)?.slot === slot);
        return (
          <section key={slot} aria-label={title}>
            <h2 className={styles.heading}>{title} <small>{list.filter((e) => e.acquiredAt).length} / {list.length}</small></h2>
            <ul className={styles.items}>
              {list.map((e) => {
                const item = findItem(e.id)!;
                return (
                  <li key={e.id} data-owned={!!e.acquiredAt}>
                    <ItemPicture worn={worn} slot={slot} id={e.id} view={listView([slot])} />
                    <strong>{item.name}</strong>
                    <small>{RARITY_NAMES[item.rarity]}</small>
                    <span>{e.acquiredAt ? `${day(e.acquiredAt)}에 얻음` : e.source}</span>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </>
  );
}

function SetDex({ owned, worn }: { owned: ReadonlySet<string>; worn: readonly string[] }) {
  const sets = BOXES_WITH_SETS.flatMap((b) => b.sets);
  return (
    <>
      <Meter label="다 모았어요" owned={sets.filter((s) => setPieces(s).every((id) => owned.has(id))).length} total={sets.length} unit="벌" />
      <p className={styles.note}>내 캐릭터가 한 벌을 갖춰 입은 모습이에요. 세트의 아이템은 <Link href="/gacha">뽑기</Link>에서만 나오고, 하나씩 따로 입을 수도 있어요.</p>
      {BOXES_WITH_SETS.map((box) => (
        <section key={box.id} aria-label={box.name}>
          <h2 className={styles.heading}>{box.name} <Link href={`/gacha#${box.id}`}>뽑으러 가기</Link></h2>
          <ul className={styles.sets}>
            {box.sets.map((set) => {
              const ids = setPieces(set), got = ids.filter((id) => owned.has(id)).length;
              return (
                <li key={set.id} data-done={got === ids.length}>
                  <SetPicture set={set} worn={worn} scale={3} />
                  <div>
                    <strong>{set.name}</strong> <b>{got} / {ids.length}</b>
                    <ul>{set.pieces.map(([part, name]) => <li key={part.id} data-owned={owned.has(part.id)}>{name}{owned.has(part.id) && <span className={styles.hidden}> 보유 중</span>}</li>)}</ul>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </>
  );
}

function Achievement({ a }: { a: AchievementStatus }) {
  // 숨은 업적은 달성할 때까지 이름과 조건을 보내지 않는다.
  const secret = a.hidden && !a.unlockedAt;
  return (
    <li data-done={!!a.unlockedAt}>
      <strong>{secret ? "숨은 업적" : a.title}</strong>
      <b>{a.unlockedAt ? "달성" : secret ? "???" : `${a.rewardPoints}포인트`}</b>
      <span>{secret ? "달성하면 무엇이었는지 알 수 있어요" : a.description}</span>
      {!secret && a.reward && <span className={styles.reward}>{findItem(a.reward.id)?.slot === "title" ? "칭호" : "아이템"}: {a.reward.name}</span>}
      {a.unlockedAt ? <span>{day(a.unlockedAt)}에 달성</span> : !secret && a.target > 1 && (
        <span className={styles.progress}>
          <progress value={a.progress} max={a.target} aria-label={`${a.title} 진행도`} />
          {a.progress.toLocaleString("ko-KR")} / {a.target.toLocaleString("ko-KR")}
        </span>
      )}
    </li>
  );
}

function AchievementList({ list }: { list: readonly AchievementStatus[] }) {
  const groups = [null, ...GAME_CATALOG.map((g) => g.id)];
  return (
    <>
      <Meter label="달성했어요" owned={list.filter((a) => a.unlockedAt).length} total={list.length} />
      <p className={styles.note}>채우면 보상이 바로 들어와요. 이미 조건을 채운 업적은 다음에 기록을 남기거나 아이템을 살 때 받아요. 칭호는 <Link href="/avatar">의상실</Link>에서 달 수 있어요.</p>
      {groups.map((id) => {
        const group = list.filter((a) => a.gameId === id).sort((a, b) => Number(a.hidden) - Number(b.hidden) || a.rewardPoints - b.rewardPoints);
        if (!group.length) return null;
        const title = id ? findGame(id)!.title : "폴리랜드 생활";
        return (
          <section key={title} aria-label={title}>
            <h2 className={styles.heading}>{title}</h2>
            <ul className={styles.achievements}>{group.map((a) => <Achievement key={a.id} a={a} />)}</ul>
          </section>
        );
      })}
    </>
  );
}

export default async function CollectionPage({ searchParams }: { searchParams: Promise<{ tab?: string | string[] }> }) {
  const user = await requireUser();
  const db = getDb();
  const { tab } = await searchParams, achievements = tab === "achievements", sets = tab === "sets";
  return (
    <SectionPage href="/collection">
      <nav className={styles.tabs} aria-label="도감 종류">
        <Link href="/collection" aria-current={achievements || sets ? undefined : "true"}>아이템</Link>
        <Link href="/collection?tab=sets" aria-current={sets ? "true" : undefined}>세트</Link>
        <Link href="/collection?tab=achievements" aria-current={achievements ? "true" : undefined}>업적</Link>
        <Link href="/collection/inside" data-enter>서고 안으로 들어가기</Link>
      </nav>
      {achievements
        ? <AchievementList list={await getAchievements(db, user.id)} />
        : sets
        ? <SetDex owned={new Set((await getDex(db, user.id)).filter((e) => e.acquiredAt).map((e) => e.id))} worn={await getEquippedItems(db, user.id)} />
        : <ItemDex entries={(await getDex(db, user.id)).filter((e) => findItem(e.id))} worn={await getEquippedItems(db, user.id)} />}
    </SectionPage>
  );
}
