const KST = 9 * 3_600_000;
const DAY = 86_400_000;

/** 한국 시간으로 그날 0시. 하루 상한과 일일 미션의 기준이다. */
export const startOfKstDay = (now: Date) => new Date(Math.floor((now.getTime() + KST) / DAY) * DAY - KST);

export const formatKst = (date: Date) =>
  date.toLocaleString("ko-KR", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric", hour: "numeric", minute: "2-digit" });

/** 한국 시간으로 그 주 월요일 0시. */
export function startOfKstWeek(now: Date): Date {
  const day = startOfKstDay(now);
  const weekday = new Date(day.getTime() + KST).getUTCDay();
  return new Date(day.getTime() - ((weekday + 6) % 7) * DAY);
}

/** 한국 시간으로 그달 1일 0시. */
export function startOfKstMonth(now: Date): Date {
  const local = new Date(now.getTime() + KST);
  return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), 1) - KST);
}

/** 한국 날짜. 예: "2027-01-04" */
export const kstDate = (date: Date) => new Date(date.getTime() + KST).toISOString().slice(0, 10);

/** ISO 주 번호. 한 주는 그 주의 목요일이 속한 해에 센다. 예: "2027-W01" */
export function kstWeek(date: Date): string {
  const thursday = kstDate(new Date(startOfKstWeek(date).getTime() + 3 * DAY));
  const year = Number(thursday.slice(0, 4));
  const week = Math.floor((Date.parse(thursday) - Date.UTC(year, 0, 1)) / (7 * DAY)) + 1;
  return `${year}-W${String(week).padStart(2, "0")}`;
}
