import type { Metadata } from "next";
import { getDb } from "@/db";
import { ATTENDANCE_REWARDS, getAttendance } from "@/modules/attendance/attendance";
import { requireUser } from "@/modules/auth/session";
import Link from "@/ui/Link";
import { PixelIcon } from "@/ui/PixelIcon";
import { SectionPage } from "@/ui/SectionPage";
import { CheckIn } from "./CheckIn";
import styles from "./attendance.module.css";

export const metadata: Metadata = { title: "출석" };

const WEEKDAYS = ["월", "화", "수", "목", "금", "토", "일"];

export default async function AttendancePage() {
  const user = await requireUser();
  const { today, done, streak, reward, month } = await getAttendance(getDb(), user.id);
  const [year, m, date] = today.split("-").map(Number) as [number, number, number];
  const days = new Date(Date.UTC(year, m, 0)).getUTCDate(), lead = (new Date(Date.UTC(year, m - 1, 1)).getUTCDay() + 6) % 7;
  /** 이번 이레 가운데 오늘이 몇 번째인지. 1부터 7까지 */
  const place = ((streak - 1) % ATTENDANCE_REWARDS.length) + 1;
  const stamped = new Set(month);
  return (
    <SectionPage href="/" title="출석" summary="날마다 도장을 찍고 포인트를 받는 곳" icon="attendance">
      <section className={styles.today} aria-label="오늘의 출석">
        <CheckIn done={done} reward={reward} streak={streak} />
        <ol className={styles.week}>
          {ATTENDANCE_REWARDS.map((points, i) => {
            const got = i + 1 < place || (i + 1 === place && done), now = i + 1 === place && !done;
            return (
              <li key={i} data-got={got || undefined} data-now={now || undefined}>
                <span>{i + 1}일째</span>
                <PixelIcon name={got ? "attendance" : "box"} size={36} />
                <b>{points}포인트</b>
                <small>{got ? "받았어요" : now ? "오늘" : ""}</small>
              </li>
            );
          })}
        </ol>
        <p className={styles.note}>매일 0시(한국 시간)에 새로 찍을 수 있어요. 이레를 채우면 다시 1일째 보상부터 시작하고, 하루를 빠뜨려도 1일째로 돌아가요.</p>
      </section>
      <section aria-label={`${m}월 출석표`}>
        <h2 className={styles.title}>{m}월 출석표 <small>{month.length}일 출석</small></h2>
        <table className={styles.calendar}>
          <thead><tr>{WEEKDAYS.map((d) => <th key={d} scope="col">{d}</th>)}</tr></thead>
          <tbody>
            {Array.from({ length: Math.ceil((lead + days) / 7) }, (_, week) => (
              <tr key={week}>
                {WEEKDAYS.map((_, i) => {
                  const day = week * 7 + i - lead + 1;
                  if (day < 1 || day > days) return <td key={i} />;
                  const got = stamped.has(`${today.slice(0, 8)}${String(day).padStart(2, "0")}`);
                  return <td key={i} data-got={got || undefined} aria-current={day === date ? "date" : undefined}><span>{day}</span>{got && <><PixelIcon name="attendance" size={24} /><span className={styles.hidden}>출석</span></>}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <p className={styles.links}><Link href="/missions">미션 보기</Link><Link href="/shop/history">포인트 내역</Link></p>
    </SectionPage>
  );
}
