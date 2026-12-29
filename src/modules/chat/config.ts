/** 한 번에 보낼 수 있는 글자 수 */
export const CHAT_MAX = 120;
/** 이 시간 안에 이만큼까지 보낼 수 있다. */
export const BURST = { count: 5, ms: 10_000 } as const;
/** 처음 열었을 때 보여 주는 지난 대화 */
export const RECENT = { count: 50, ms: 86_400_000 } as const;
/** 대화를 보관하는 기간. 지나면 매일 점검이 지운다. */
export const KEEP_DAYS = 7;

export interface ChatMessage { id: number; nickname: string; body: string; /** 보낸 때(ms) */ at: number; mine: boolean; /** 방금 한 말. 지난 글은 말풍선으로 띄우지 않는다. */ fresh: boolean }
export interface ChatNews {
  messages: ChatMessage[];
  /** 방금 운영자가 가린 글. 이미 받은 화면에서도 지운다. */
  gone: number[];
  /** 지금까지 나온 가장 새 글. 다음에는 이 뒤부터 묻는다. */
  last: number;
  /** 글을 가릴 수 있는 운영자다. */
  staff: boolean;
}

/** 한 줄로 만들고, 보이지 않는 글자와 겹겹이 쌓은 부호를 뺀다. 이모지를 잇는 글자(U+200D)는 남긴다. */
export const cleanChat = (raw: string) => raw.normalize("NFC").replace(/\s+/g, " ").replace(/[^\P{C}\u200d]/gu, "").replace(/(\p{M}{2})\p{M}+/gu, "$1").trim();
