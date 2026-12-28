import Link from "./Link";

/** 건물 안에서 온 사람은 떠난 자리로, 목록에서 온 사람은 목록으로 돌려보낸다. */
export const FROM_INSIDE = "from=inside";
export type From = Promise<{ from?: string | string[] }>;
export async function BackLink({ from, home, list = home, at, title, className }: { from: From; home: string; list?: string; /** 다시 설 자리 */ at?: string; title: string; className?: string }) {
  return (await from).from === "inside" ? <Link href={`${home}/inside${at ? `?at=${at}` : ""}`} className={className}>{title} 안으로 돌아가기</Link> : <Link href={list} className={className}>{title}으로</Link>;
}
