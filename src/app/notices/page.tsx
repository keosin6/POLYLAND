import type { Metadata } from "next";
import Link from "@/ui/Link";
import { getDb } from "@/db";
import { formatKst } from "@/lib/time";
import { requireUser } from "@/modules/auth/session";
import { getNews, getNotices, getReceived } from "@/modules/notices/notices";
import { SectionPage } from "@/ui/SectionPage";
import { Seen } from "./Seen";
import styles from "./notices.module.css";

export const metadata: Metadata = { title: "공지" };

export default async function NoticesPage() {
  const user = await requireUser();
  const db = getDb(), now = new Date();
  const [{ live, old }, received, news] = await Promise.all([getNotices(db, now), getReceived(db, user.id), getNews(db, user.id, now)]);
  return (
    <SectionPage href="/" title="공지" summary="운영실에서 알리는 소식을 모아 둔 곳" icon="flag">
      {(news.notice?.unread || news.received > 0) && <Seen until={now.getTime()} />}
      {live.length ? live.map((n) => (
        <article key={n.id} className={styles.notice}>
          <h2>{n.title}</h2>
          <time dateTime={n.createdAt.toISOString()}>{formatKst(n.createdAt)}</time>
          <p>{n.body}</p>
        </article>
      )) : <p>지금은 새 공지가 없어요.</p>}
      {received.length > 0 && (
        <section className={styles.section} aria-label="운영실에서 받은 선물">
          <h2>운영실에서 받은 선물</h2>
          <ul>{received.map((r) => <li key={r.id}><span>{r.message}</span><b>+{r.amount.toLocaleString("ko-KR")}</b><small>{formatKst(new Date(r.createdAt))}</small></li>)}</ul>
          <p><Link href="/shop/history">포인트 내역 보기</Link></p>
        </section>
      )}
      {old.length > 0 && (
        <section className={styles.section} aria-label="지난 공지">
          <h2>지난 공지</h2>
          {old.map((n) => <details key={n.id}><summary>{n.title}<small>{formatKst(n.createdAt)}</small></summary><p>{n.body}</p></details>)}
        </section>
      )}
    </SectionPage>
  );
}
