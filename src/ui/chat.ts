import { useSyncExternalStore } from "react";
import type { ChatMessage, ChatNews } from "@/modules/chat/config";

/** 화면을 옮겨도 대화가 이어지게 창 하나에 하나만 둔다. */
interface ChatState { messages: readonly ChatMessage[]; unread: number; open: boolean; staff: boolean; /** 오늘 몫을 다 써서 새 글을 저절로 받지 못한다. */ resting: boolean }
const EMPTY: ChatState = { messages: [], unread: 0, open: false, staff: false, resting: false };
const KEEP = 100, TALK_MS = 60_000;
let state = EMPTY, last = 0, loaded = false, talkedAt = 0;
const watchers = new Set<() => void>(), hearers = new Set<(m: ChatMessage) => void>();
const change = (next: Partial<ChatState>) => { state = { ...state, ...next }; for (const w of watchers) w(); };

/** 다음에 물을 때 이 뒤의 글을 달라고 한다. */
export const chatSince = () => last;
/** 최근에 새 글이 왔거나 내가 적고 있다. 이때는 가만히 서 있어도 자주 묻는다. */
export const isTalking = () => Date.now() - talkedAt < TALK_MS;
export const touchChat = () => { talkedAt = Date.now(); };
/** 새 글이 올 때마다 부른다. 처음 받은 지난 대화는 부르지 않는다. */
export const hearChat = (hear: (m: ChatMessage) => void) => { hearers.add(hear); return () => { hearers.delete(hear); }; };
export const openChat = (open: boolean) => change({ open, unread: open ? 0 : state.unread });
export const restChat = (resting: boolean) => { if (state.resting !== resting) change({ resting }); };

export function receiveChat(news: ChatNews) {
  const known = new Set(state.messages.map((m) => m.id)), gone = new Set(news.gone), fresh = news.messages.filter((m) => !known.has(m.id) && !gone.has(m.id)), first = !loaded;
  loaded = true;
  last = Math.max(last, news.last);
  if (!fresh.length && !state.messages.some((m) => gone.has(m.id)) && state.staff === news.staff) return;
  const messages = [...state.messages, ...fresh].filter((m) => !gone.has(m.id)).sort((a, b) => a.id - b.id).slice(-KEEP);
  if (!first && fresh.length) touchChat();
  change({ messages, staff: news.staff, unread: state.open || first ? 0 : state.unread + fresh.filter((m) => !m.mine).length });
  if (!first) for (const m of fresh.filter((m) => m.fresh)) for (const hear of hearers) hear(m);
}

const ERRORS: Record<number, string> = { 401: "로그인이 풀렸어요. 다시 로그인해 주세요.", 429: "너무 빨리 보내고 있어요. 잠깐 뒤에 보내 주세요." };
/** 채팅만 묻는다. 돌려주는 값은 다시 물을 때까지의 시간이고, null이면 오늘은 더 묻지 않는다. */
export async function askChat(extra: { say?: { id: string; body: string }; hide?: number } = {}): Promise<number | null> {
  const response = await fetch("/api/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ since: last, ...extra }) }).catch(() => null);
  if (!response?.ok) throw new Error(ERRORS[response?.status ?? 0] ?? "보내지 못했어요. 잠시 뒤 다시 해 주세요.");
  const { wait, chat } = (await response.json()) as { wait: number | null; chat: ChatNews | null };
  if (chat) receiveChat(chat);
  restChat(wait === null);
  return wait;
}

const watch = (w: () => void) => { watchers.add(w); return () => { watchers.delete(w); }; };
export const useChat = () => useSyncExternalStore(watch, () => state, () => EMPTY);
