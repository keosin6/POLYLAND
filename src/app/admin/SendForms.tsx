"use client";

import { startTransition, useActionState, useState, type ReactNode } from "react";
import ui from "@/ui/controls.module.css";
import { manage } from "./actions";
import styles from "./admin.module.css";

/** 펼칠 때마다 새 id를 만들어 보낸다. 같은 화면에서 두 번 눌러도 한 번만 처리된다. */
function Sheet({ action, target, submit: label, note, children, onDone, onClose }: { action: "notice" | "grant" | "reply" | "reset"; target: string; submit: string; note?: string; children: ReactNode; onDone: (message: string) => void; onClose: () => void }) {
  const [id] = useState(() => crypto.randomUUID());
  const [error, send, pending] = useActionState(async (_: string | null, form: FormData) => {
    const result = await manage(null, form);
    if (result?.ok) onDone(result.message);
    return result?.ok ? null : (result?.message ?? null);
  }, null);
  return (
    // 거절되어도 적은 내용이 지워지지 않게 직접 보낸다.
    <form className={styles.reason} data-wide={action !== "grant" || undefined} onSubmit={(e) => { e.preventDefault(); const form = new FormData(e.currentTarget); startTransition(() => send(form)); }}>
      <input type="hidden" name="action" value={action} />
      <input type="hidden" name="target" value={target} />
      <input type="hidden" name="id" value={id} />
      {children}
      <div>
        <button type="submit" className={ui.primary} disabled={pending}>{label}</button>
        <button type="button" className={ui.secondary} onClick={onClose}>그만두기</button>
      </div>
      {note && <small>{note}</small>}
      {error && <p className={ui.error} role="alert">{error}</p>}
    </form>
  );
}

function useSheet() {
  const [open, setOpen] = useState(false), [done, setDone] = useState("");
  return { open, done, start: () => { setDone(""); setOpen(true); }, close: () => setOpen(false), finish: (message: string) => { setDone(message); setOpen(false); } };
}

const Opener = ({ label, done, onOpen }: { label: string; done: string; onOpen: () => void }) => (
  <div className={styles.opener}>
    {done && <p className={styles.done} role="status">{done}</p>}
    <button type="button" className={ui.secondary} onClick={onOpen}>{label}</button>
  </div>
);

export function GrantForm({ target, title, max, note }: { target: string; title: string; max: number; note: string }) {
  const sheet = useSheet();
  if (!sheet.open) return <Opener label={title} done={sheet.done} onOpen={sheet.start} />;
  return (
    <Sheet action="grant" target={target} submit="보내기" note={note} onDone={sheet.finish} onClose={sheet.close}>
      <label><span>보낼 포인트 (최대 {max.toLocaleString("ko-KR")})</span><input type="number" name="amount" required min={1} max={max} step={1} inputMode="numeric" autoFocus /></label>
      <label><span>함께 보낼 말</span><input type="text" name="reason" required minLength={2} maxLength={200} autoComplete="off" placeholder="예: 점검으로 불편을 드려 죄송해요" /></label>
    </Sheet>
  );
}

/** 건의에 답장한다. 이미 보낸 답장이 있으면 고쳐 보낸다. */
export function ReplyForm({ target, name, max, before }: { target: string; name: string; max: number; before: string | null }) {
  const sheet = useSheet();
  if (!sheet.open) return <Opener label={before ? "답장 고치기" : `${name}에게 답장하기`} done={sheet.done} onOpen={sheet.start} />;
  return (
    <Sheet action="reply" target={target} submit="보내기" note="보내면 상대의 광장에 바로 알려요." onDone={sheet.finish} onClose={sheet.close}>
      <label><span>{name}에게 보낼 답장</span><textarea name="reply" required minLength={2} maxLength={max} rows={4} defaultValue={before ?? ""} autoFocus /></label>
    </Sheet>
  );
}

/** 공개 직전에 한 번 쓰는 초기화. 백업을 확인하고 정해진 말을 적어야 실행된다. */
export function ResetForm({ phrase }: { phrase: string }) {
  const sheet = useSheet();
  if (!sheet.open) return <Opener label="시험 기록 초기화하기" done={sheet.done} onOpen={sheet.start} />;
  return (
    <Sheet action="reset" target="reset" submit="초기화하기" note="누르면 바로 지워지고, 되돌릴 수 없어요." onDone={sheet.finish} onClose={sheet.close}>
      <label className={styles.check}><input type="checkbox" name="backup" value="yes" required /><span>방금 DB 백업을 실행했고, 초록색으로 끝난 것을 봤어요</span></label>
      <label><span>확인을 위해 &ldquo;{phrase}&rdquo;라고 적어 주세요</span><input type="text" name="phrase" required autoComplete="off" /></label>
    </Sheet>
  );
}

export function NoticeForm({ days, title, body }: { days: readonly number[]; title: number; body: number }) {
  const sheet = useSheet();
  if (!sheet.open) return <Opener label="새 공지 쓰기" done={sheet.done} onOpen={sheet.start} />;
  return (
    <Sheet action="notice" target="notice" submit="올리기" onDone={sheet.finish} onClose={sheet.close}>
      <label><span>제목 ({title}자까지)</span><input type="text" name="title" required minLength={2} maxLength={title} autoFocus autoComplete="off" /></label>
      <label><span>내용</span><textarea name="body" required minLength={2} maxLength={body} rows={6} /></label>
      <label><span>광장에 띄워 둘 기간</span><select name="days" defaultValue={7}>{days.map((d) => <option key={d} value={d}>{d === 7 ? "일주일" : d === 30 ? "한 달" : `${d}일`}</option>)}</select></label>
    </Sheet>
  );
}
