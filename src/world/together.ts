import { lookFromItems } from "@/modules/avatar/catalog";
import { loadSheets } from "@/modules/avatar/sprite";
import type { WorldPerson } from "./scene";
import { createTrail, type TrailPoint } from "./walker";

interface Reply { wait: number | null; people: { nickname: string; look: string[]; trail: TrailPoint[] }[] }
/** resting은 오늘 쓸 수 있는 만큼 써서 쉬는 중이다. */
export type TogetherStatus = { others: number; resting: boolean };

const IDLE_MS = 30_000, LONG_IDLE_MS = 300_000, RETRY_MS = 15_000, HURRY_MS = 2000;

/**
 * 함께 걷기. 연결을 계속 열어 두지 않고 몇 초마다 내가 걸은 길을 보내고 다른 사람의 길을 받는다.
 * 얼마 뒤에 다시 물을지는 서버가 정한다. 화면을 보고 있지 않으면 나간 것으로 알린다.
 */
export function joinPlaza({ setPeople, onStatus }: { setPeople(people: readonly WorldPerson[]): void; onStatus(status: TogetherStatus): void }) {
  const trail = createTrail();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let enter = true, stopped = false, busy = false, movedAt = Date.now(), sentAt = 0, idleSent = 0;
  let waited = 6000;
  let here: readonly [number, number] | null = null;

  const post = (body: unknown, keepalive = false) => fetch("/api/plaza", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), keepalive });
  const later = (ms: number) => { clearTimeout(timer); timer = setTimeout(sync, ms); };
  /** 두 번의 요청이 겹칠 만큼만 보낸다. 응답이 한 번 빠져도 길이 이어지고, 서 있으면 점 하나만 간다. */
  const recent = () => { const from = Date.now() - waited * 2.5; return trail.points.filter((p, i, all) => p[0] >= from || i === all.length - 1); };
  const idle = () => { const still = Date.now() - movedAt; return still > LONG_IDLE_MS ? 2 : still > IDLE_MS ? 1 : 0; };

  async function sync() {
    if (stopped || busy || document.hidden || !trail.points.length) return;
    busy = true;
    sentAt = Date.now();
    idleSent = idle();
    let wait: number | null = RETRY_MS;
    try {
      const response = await post({ trail: recent(), enter, idle: idleSent });
      if (response.status === 401) wait = null;
      if (response.ok) {
        const reply = (await response.json()) as Reply;
        const people = await Promise.all(reply.people.map(async (p) => {
          const look = lookFromItems(p.look);
          await loadSheets(look);
          return { nickname: p.nickname, key: p.look.join(), look, trail: p.trail };
        }));
        wait = reply.wait;
        enter = false;
        waited = wait ?? waited;
        if (!stopped && !document.hidden) { setPeople(people); onStatus({ others: people.length, resting: wait === null }); }
      }
    } catch { /* 연결이 끊기면 잠시 뒤 다시 묻는다. */ }
    busy = false;
    if (wait === null) stopped = true;
    else if (!stopped) later(wait);
  }
  const leave = () => { clearTimeout(timer); if (!stopped && !enter) void post({ leave: true }, true).catch(() => {}); enter = true; };
  const onVisibility = () => { if (document.hidden) leave(); else later(0); };
  document.addEventListener("visibilitychange", onVisibility);

  return {
    /** 매 프레임 내 자리를 알린다. */
    move(x: number, z: number) {
      const now = Date.now(), first = !here;
      if (!here || Math.hypot(here[0] - x, here[1] - z) > 0.01) {
        here = [x, z];
        movedAt = now;
        // 쉬다가 다시 걸으면 기다리지 않고 알린다.
        if (idleSent && now - sentAt > HURRY_MS) { idleSent = 0; later(0); }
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
