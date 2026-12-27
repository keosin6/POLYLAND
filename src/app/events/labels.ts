import { startOfKstDay } from "@/lib/time";
import type { EventPhase } from "@/modules/events/catalog";

export const PHASES: Readonly<Record<EventPhase, string>> = { upcoming: "예정", live: "진행 중", closing: "끝남, 보상 받는 중", past: "끝남" };
const WEEKDAYS = "일월화수목금토";
const label = (day: string) => { const [, m, d] = day.split("-").map(Number); return `${m}월 ${d}일(${WEEKDAYS[new Date(day).getUTCDay()]})`; };
export const eventDates = ({ first, last }: { first: string; last: string }) => `${label(first)}부터 ${label(last)}까지`;
const days = (from: Date, to: Date) => Math.round((startOfKstDay(to).getTime() - startOfKstDay(from).getTime()) / 86_400_000);
export const daysUntil = (start: Date, now: Date) => (days(now, start) > 1 ? `${days(now, start)}일 뒤 시작` : "내일 시작");
/** end는 마지막 날이 끝나는 0시다. */
export const daysLeft = (end: Date, now: Date) => (days(now, end) > 1 ? `${days(now, end)}일 남았어요` : "오늘까지예요");
