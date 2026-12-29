import { lookFromItems } from "@/modules/avatar/catalog";
import { loadSheets } from "@/modules/avatar/sprite";
import type { ChatNews } from "@/modules/chat/config";
import { chatSince, isTalking, receiveChat, restChat } from "@/ui/chat";
import type { SpaceId } from "./rooms";
import type { WorldPerson } from "./scene";
import { createTrail, type TrailPoint } from "./walker";

interface Reply { wait: number | null; people: { nickname: string; look: string[]; trail: TrailPoint[] }[]; chat?: ChatNews }
/** resting은 오늘 쓸 수 있는 만큼 써서 쉬는 중이다. */
export type TogetherStatus = { others: number; resting: boolean };

const IDLE_MS = 30_000, LONG_IDLE_MS = 300_000, RETRY_MS = 15_000;
/** 나도 남도 이만큼 움직이지 않았으면 조용한 것으로 보고 덜 묻는다. */
const STILL_MS = 2000, QUIET_WAIT_MS = [2500, 5000, 0] as const;
/** 덜 묻던 중에 걷기 시작하면, 앞선 요청에서 이만큼만 지났으면 바로 알린다. */
const HURRY_MS = 800;
/** 이 시간 동안 걸은 길은 늘 함께 보낸다. 받는 쪽이 덜 묻던 중이어도 길이 끊기지 않는다. */
const WINDOW_MS = 7000;

/**
 * 함께 걷기. 연결을 계속 열어 두지 않고 몇 초마다 내가 걸은 길을 보내고 다른 사람의 길을 받는다.
 * 얼마 뒤에 다시 물을지는 서버가 정한다. 화면을 보고 있지 않으면 나간 것으로 알린다.
 */
export function joinPlaza({ room = "plaza", setPeople, onStatus }: { /** 같은 곳에 있는 사람끼리만 보인다. */ room?: SpaceId; setPeople(people: readonly WorldPerson[]): void; onStatus(status: TogetherStatus): void }) {
  const trail = createTrail();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let enter = true, stopped = false, busy = false, movedAt = Date.now(), sentAt = 0, idleSent: 0 | 1 | 2 = 0;
  let waited = 6000, slow = false, seen = "";
  let here: readonly [number, number] | null = null;

  const post = (body: unknown, keepalive = false) => fetch("/api/plaza", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), keepalive });
  const later = (ms: number) => { clearTimeout(timer); timer = setTimeout(sync, ms); };
  /** 두 번의 요청이 겹칠 만큼만 보낸다. 응답이 한 번 빠져도 길이 이어지고, 서 있으면 점 하나만 간다. */
  const recent = () => { const now = Date.now(); return trail.since(now - Math.max(waited * 2.5, WINDOW_MS), now, here![0], here![1]); };
  // 이야기를 나누는 동안에는 서 있어도 자주 묻는다.
  const idle = () => { if (isTalking()) return 0; const still = Date.now() - movedAt; return still > LONG_IDLE_MS ? 2 : still > IDLE_MS ? 1 : 0; };

  async function sync() {
    if (stopped || busy || document.hidden || !trail.points.length) return;
    busy = true;
    sentAt = Date.now();
    idleSent = idle();
    let wait: number | null = RETRY_MS;
    try {
      const response = await post({ room, trail: recent(), enter, idle: idleSent, since: chatSince() });
      if (response.status === 401) wait = null;
      if (response.ok) {
        const reply = (await response.json()) as Reply;
        if (reply.chat) receiveChat(reply.chat);
        restChat(reply.wait === null);
        const people = await Promise.all(reply.people.map(async (p) => {
          const look = lookFromItems(p.look);
          await loadSheets(look);
          return { nickname: p.nickname, key: p.look.join(), look, trail: p.trail };
        }));
        wait = reply.wait;
        enter = false;
        waited = wait ?? waited;
        // 모두 서 있으면 볼 것이 없으니 덜 묻는다. 아낀 만큼 누가 걸을 때 자주 물을 수 있다.
        const last = seen;
        seen = reply.people.map((p) => p.nickname + p.trail.at(-1)?.join()).sort().join();
        const quiet = seen === last && Date.now() - movedAt > STILL_MS && !isTalking();
        slow = quiet || idleSent > 0;
        if (wait !== null && quiet) wait = Math.max(wait, QUIET_WAIT_MS[idleSent]);
        if (!stopped && !document.hidden) { setPeople(people); onStatus({ others: people.length, resting: wait === null }); }
      }
    } catch { /* 연결이 끊기면 잠시 뒤 다시 묻는다. */ }
    busy = false;
    if (wait === null) stopped = true;
    else if (!stopped) later(wait);
  }
  const leave = () => { clearTimeout(timer); if (!stopped && !enter) void post({ leave: true, room }, true).catch(() => {}); enter = true; };
  const onVisibility = () => { if (document.hidden) leave(); else later(0); };
  document.addEventListener("visibilitychange", onVisibility);

  return {
    /** 매 프레임 내 자리를 알린다. */
    move(x: number, z: number) {
      const now = Date.now(), first = !here;
      if (!here || Math.hypot(here[0] - x, here[1] - z) > 0.01) {
        here = [x, z];
        movedAt = now;
        // 덜 묻던 중에 다시 걸으면 기다리지 않고 알린다.
        if (slow && !busy && now - sentAt > HURRY_MS) { slow = false; later(0); }
      }
      trail.add(now, x, z);
      if (first) later(0);
    },
    stop() {
      document.removeEventListener("visibilitychange", onVisibility);
      leave();
      stopped = true;
    },
  };
}
