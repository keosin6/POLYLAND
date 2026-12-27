import type { Metadata } from "next";
import Link from "@/ui/Link";
import { getDb } from "@/db";
import { requireUser } from "@/modules/auth/session";
import { getMissions, type MissionStatus } from "@/modules/missions/missions";
import { SectionPage } from "@/ui/SectionPage";
import styles from "./missions.module.css";

export const metadata: Metadata = { title: "미션" };

const GROUPS = [["daily", "오늘의 미션", "매일 0시에 새로 시작해요"], ["weekly", "이번 주 미션", "월요일 0시에 새로 시작해요"]] as const;

function Mission({ mission: m }: { mission: MissionStatus }) {
  return (
    <li data-done={m.done || undefined}>
      <strong>{m.title}</strong>
      <b>{m.done ? "받았어요" : `${m.rewardPoints}포인트`}</b>
      <progress value={m.progress} max={m.target} aria-label={`${m.title} 진행도`} />
      <span>{m.done ? "완료" : `${m.progress} / ${m.target}`}</span>
    </li>
  );
}

export default async function MissionsPage() {
  const user = await requireUser();
  const missions = await getMissions(getDb(), user.id);
  return (
    <SectionPage href="/" title="미션" summary="게임을 하며 채우고 포인트를 받는 곳" icon="missions">
      <div className={styles.groups}>
        {GROUPS.map(([period, title, reset]) => {
          const list = missions.filter((m) => m.period === period);
          return (
            <section key={period} aria-label={title}>
              <h2>{title}</h2>
              <p>{reset}</p>
              {list.length ? <ul>{list.map((m) => <Mission key={m.id} mission={m} />)}</ul> : <p>지금은 열린 미션이 없어요.</p>}
            </section>
          );
        })}
      </div>
      <p className={styles.note}>채우면 보상이 바로 들어와요. 포인트를 받을 만큼 잘한 판만 세요. 예를 들어 2048은 500점부터예요. 오늘 받을 포인트를 다 채운 게임도 계속 세요.</p>
      <p><Link href="/events">이벤트 보기</Link> <Link href="/attendance">출석하러 가기</Link> <Link href="/arcade">오락실로 가기</Link></p>
    </SectionPage>
  );
}
