"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import ui from "@/ui/controls.module.css";
import { readReplies, suggest } from "./actions";
import styles from "./suggestions.module.css";

/** 답장을 실제로 연 화면에서만 읽은 것으로 적는다. */
export function ReadReplies({ until }: { until: number }) {
  useEffect(() => { readReplies(until).catch(() => {}); }, [until]);
  return null;
}

export function SuggestForm({ kinds, max }: { kinds: Readonly<Record<string, string>>; max: number }) {
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null), [pending, start] = useTransition();
  /** 연결이 끊겨 다시 보내도 두 번 남지 않게, 받아들여질 때까지 같은 id를 쓴다. */
  const id = useRef("");
  return (
    <form
      className={styles.form}
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget, data = new FormData(form);
        id.current ||= crypto.randomUUID();
        data.set("id", id.current);
        start(async () => {
          const sent = await suggest(data).catch(() => ({ ok: false, message: "보내지 못했어요. 잠시 뒤 다시 눌러 주세요." }));
          setResult(sent);
          if (sent.ok) { id.current = ""; form.reset(); }
        });
      }}
    >
      <fieldset>
        <legend>어떤 이야기인가요?</legend>
        {Object.entries(kinds).map(([kind, title], i) => <label key={kind}><input type="radio" name="kind" value={kind} defaultChecked={!i} /><span>{title}</span></label>)}
      </fieldset>
      <label className={styles.body}>
        <span>내용</span>
        <textarea name="body" required minLength={5} maxLength={max} rows={7} placeholder="오류라면 어느 화면에서 무엇을 했을 때 생겼는지, 휴대폰인지 컴퓨터인지 함께 적어 주세요." />
      </label>
      <button type="submit" className={ui.primary} disabled={pending}>보내기</button>
      {result && <p className={result.ok ? styles.sent : ui.error} role={result.ok ? "status" : "alert"}>{result.message}</p>}
    </form>
  );
}
