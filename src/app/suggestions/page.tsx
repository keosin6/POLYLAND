import type { Metadata } from "next";
import { getDb } from "@/db";
import { formatKst } from "@/lib/time";
import { requireUser } from "@/modules/auth/session";
import { DAILY_LIMIT, getMySuggestions, KINDS, SUGGESTION_MAX } from "@/modules/suggestions/suggestions";
import { SectionPage } from "@/ui/SectionPage";
import { ReadReplies, SuggestForm } from "./SuggestForm";
import styles from "./suggestions.module.css";

export const metadata: Metadata = { title: "건의함" };

export default async function SuggestionsPage() {
  const user = await requireUser(), now = new Date(), mine = await getMySuggestions(getDb(), user.id);
  return (
    <SectionPage href="/" title="건의함" summary="오류와 바라는 점을 운영실에 알리는 곳" icon="mail">
      {mine.some((s) => s.reply && !s.readAt) && <ReadReplies until={now.getTime()} />}
      <p className={styles.note}>운영자에게 닉네임과 함께 보여요. 다른 조직원은 볼 수 없어요. 하루에 {DAILY_LIMIT}개까지 보낼 수 있어요.</p>
      <SuggestForm kinds={KINDS} max={SUGGESTION_MAX} />
      {mine.length > 0 && (
        <section className={styles.mine} aria-label="내가 보낸 건의">
          <h2>내가 보낸 건의</h2>
          <ul>
            {mine.map((s) => (
              <li key={s.id}>
                <small>{KINDS[s.kind]} · {formatKst(s.createdAt)}</small>
                <p>{s.body}</p>
                {s.reply ? <div className={styles.reply}><small>운영실의 답장 · {formatKst(s.repliedAt!)}</small><p>{s.reply}</p></div> : <small>답장을 기다리고 있어요</small>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </SectionPage>
  );
}
