"use client";

import { useActionState, useState } from "react";
import ui from "@/ui/controls.module.css";
import { manage } from "./actions";
import styles from "./admin.module.css";

/** 사유를 적어야 실행되는 단추. 한 번 눌러 펼치고, 사유를 적은 뒤 다시 눌러 실행한다. */
export function ReasonForm({ action, target, label, name, note, day }: { action: "suspend" | "restore" | "revoke" | "open" | "close" | "pause" | "resume" | "opening" | "unpost"; target: string; label: string; name: string; note?: string; /** 날짜도 고르게 한다. */ day?: string }) {
  const [open, setOpen] = useState(false);
  const [result, submit, pending] = useActionState(manage, null);
  if (result?.ok) return <p className={styles.done} role="status">{result.message}</p>;
  if (!open) return <button type="button" className={ui.secondary} aria-label={`${name} ${label}`} onClick={() => setOpen(true)}>{label}</button>;
  return (
    <form action={submit} className={styles.reason}>
      <input type="hidden" name="action" value={action} />
      <input type="hidden" name="target" value={target} />
      {day !== undefined && <label><span>새 날짜</span><input type="date" name="day" required defaultValue={day} /></label>}
      <label>
        <span>{name} {label} 사유</span>
        <input type="text" name="reason" required minLength={2} maxLength={200} autoFocus autoComplete="off" />
      </label>
      <div>
        <button type="submit" className={ui.primary} disabled={pending}>{label}</button>
        <button type="button" className={ui.secondary} onClick={() => setOpen(false)}>그만두기</button>
      </div>
      {note && <small>{note}</small>}
      {result && <p className={ui.error} role="alert">{result.message}</p>}
    </form>
  );
}
