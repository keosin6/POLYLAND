"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import { CHAT_MAX, type ChatMessage } from "@/modules/chat/config";
import styles from "./chat.module.css";
import { askChat, hearChat, openChat, touchChat, useChat } from "./chat";
import { sfx } from "./sound";

const TIME = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", hour: "numeric", minute: "2-digit" });
/** 접어 두었을 때 새 글이 떠 있는 시간과 줄 수 */
const FLASH_MS = 7000, FLASHES = 3, RETRY_MS = 15_000;

/**
 * 채팅 창. 광장과 함께 걷는 방에서는 위치를 묻는 요청에 새 글이 함께 온다.
 * 그 밖의 화면은 asks를 켠다. 서버 요청을 아끼려고 펼쳐 둔 동안에만 묻는다.
 */
export function ChatBox({ asks = false, walking = false }: { asks?: boolean; /** 걷는 화면이라 Enter나 T로 연다. */ walking?: boolean }) {
  const { messages, unread, open, staff, resting } = useChat();
  const [flashes, setFlashes] = useState<readonly ChatMessage[]>([]), [error, setError] = useState(""), [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null), list = useRef<HTMLOListElement>(null), opener = useRef<HTMLButtonElement>(null), sending = useRef<{ id: string; body: string } | null>(null), wantsFocus = useRef(false);
  // 창이 그려진 다음에 커서를 옮긴다.
  useEffect(() => { if (open && wantsFocus.current) input.current?.focus(); wantsFocus.current = false; }, [open]);

  useEffect(() => {
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const stop = hearChat((m) => {
      if (!m.mine) sfx("chat");
      setFlashes((all) => [...all, m].slice(-FLASHES));
      const timer = setTimeout(() => { timers.delete(timer); setFlashes((all) => all.filter((f) => f.id !== m.id)); }, FLASH_MS);
      timers.add(timer);
    });
    return () => { stop(); for (const t of timers) clearTimeout(t); };
  }, []);

  useEffect(() => {
    if (!asks || !open) return;
    let timer: ReturnType<typeof setTimeout> | undefined, stopped = false;
    const ask = async () => {
      clearTimeout(timer);
      if (document.hidden) return;
      const wait = await askChat().catch(() => RETRY_MS);
      if (!stopped && wait !== null) timer = setTimeout(ask, wait);
    };
    void ask();
    document.addEventListener("visibilitychange", ask);
    return () => { stopped = true; clearTimeout(timer); document.removeEventListener("visibilitychange", ask); };
  }, [asks, open]);

  useEffect(() => {
    if (!walking) return;
    const down = (e: KeyboardEvent) => {
      if ((e.code !== "Enter" && e.code !== "KeyT") || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target instanceof Element && e.target.closest("a, button, input, textarea, select, [role=dialog]")) return;
      // Enter는 가까운 문이나 주민이 먼저 쓴다.
      setTimeout(() => { if (!e.defaultPrevented && !document.querySelector("dialog[open]")) { wantsFocus.current = true; openChat(true); } });
    };
    addEventListener("keydown", down);
    return () => removeEventListener("keydown", down);
  }, [walking]);

  // 맨 아래를 보고 있었으면 새 글을 따라간다. 지난 글을 읽는 중이면 그대로 둔다.
  const bottom = useRef(true), newest = messages.at(-1)?.id;
  useEffect(() => { const el = list.current; if (el && bottom.current) el.scrollTop = el.scrollHeight; }, [newest, open]);

  const run = async (work: () => Promise<unknown>) => {
    setBusy(true);
    setError("");
    try { await work(); return true; } catch (e) { setError((e as Error).message); return false; } finally { setBusy(false); }
  };
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const field = input.current!, body = field.value.trim();
    if (!body || busy) return;
    // 응답을 받지 못해 다시 보내는 같은 글은 같은 번호를 써서 두 번 올라가지 않는다.
    if (sending.current?.body !== body) sending.current = { id: crypto.randomUUID(), body };
    bottom.current = true;
    if (await run(() => askChat({ say: sending.current! }))) { sending.current = null; if (field.value.trim() === body) field.value = ""; }
    field.focus();
  };
  const show = () => { bottom.current = true; openChat(true); wantsFocus.current = matchMedia("(hover: hover)").matches; };
  const hide = () => { openChat(false); requestAnimationFrame(() => opener.current?.focus()); };

  return (
    <div className={styles.chat} data-open={open}>
      {!open && (
        <>
          <ol className={styles.flashes} role="log" aria-label="새 채팅">{flashes.map((m) => <li key={m.id}><b>{m.nickname}</b> {m.body}</li>)}</ol>
          <button type="button" ref={opener} className={styles.opener} aria-label={unread ? `채팅, 새 글 ${unread}개` : "채팅"} onClick={show}>채팅{unread > 0 && <b>{unread > 99 ? "99+" : unread}</b>}</button>
        </>
      )}
      {open && (
        <section className={styles.panel} aria-label="채팅" onKeyDown={(e) => { if (e.key === "Escape" && !e.nativeEvent.isComposing) { e.stopPropagation(); hide(); } }}>
          <header><h2>채팅</h2><button type="button" onClick={hide}>접기</button></header>
          <ol ref={list} role="log" aria-label="대화" tabIndex={0} onScroll={(e) => { const el = e.currentTarget; bottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 24; }}>
            {!messages.length && <li className={styles.empty}>아직 나눈 이야기가 없어요. 먼저 인사해 보세요.</li>}
            {messages.map((m) => (
              <li key={m.id} data-mine={m.mine || undefined}>
                <b>{m.nickname}</b><time dateTime={new Date(m.at).toISOString()}>{TIME.format(m.at)}</time>
                {staff && <button type="button" disabled={busy} aria-label={`${m.nickname}의 글 가리기: ${m.body}`} onClick={() => run(() => askChat({ hide: m.id }))}>가리기</button>}
                <p>{m.body}</p>
              </li>
            ))}
          </ol>
          {error ? <p className={styles.note} role="alert">{error}</p> : resting && <p className={styles.note}>오늘은 새 글을 저절로 받지 못해요. 글을 보내면 그때까지 온 글이 보여요.</p>}
          <form onSubmit={submit}>
            <input ref={input} type="text" aria-label="보낼 말" placeholder="모두에게 말하기" maxLength={CHAT_MAX} autoComplete="off" enterKeyHint="send" onChange={touchChat} />
            <button type="submit" aria-disabled={busy}>보내기</button>
          </form>
        </section>
      )}
    </div>
  );
}
