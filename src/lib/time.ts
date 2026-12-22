const KST = 9 * 3_600_000;
const DAY = 86_400_000;

/** 한국 시간으로 그날 0시. 하루 상한과 일일 미션의 기준이다. */
export const startOfKstDay = (now: Date) => new Date(Math.floor((now.getTime() + KST) / DAY) * DAY - KST);

export const formatKst = (date: Date) =>
  date.toLocaleString("ko-KR", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric", hour: "numeric", minute: "2-digit" });
