import type { Sql } from "postgres";

/** 이만큼 쉬었다면 그사이 연결이 끊겼을 수 있다고 보고 새로 맺는다. */
export const IDLE_MS = 10_000;
/** 이만큼 답이 없으면 끊긴 연결로 본다. */
export const STUCK_MS = 15_000;

/**
 * 끊긴 DB 연결을 붙잡고 끝없이 기다리지 않게 한다.
 * 서버리스 서버는 한가할 때 통째로 멈췄다가 깨어나는데, 그사이 끊긴 연결은 아무 신호도 주지 않는다. 그래서 그 연결에 물으면 화면이 영영 뜨지 않는다.
 * 오래 쉬었으면 묻기 전에 새로 맺고, 답이 너무 늦으면 연결을 버려 기다리던 요청은 오류로 끝내고 다음 요청부터 새 연결을 쓴다.
 * 밖에서는 늘 같은 client로 보이므로, 인증처럼 처음 받은 것을 계속 쥐고 있는 곳도 새 연결을 쓴다.
 */
export function reviving(open: () => Sql, { idle = IDLE_MS, stuck = STUCK_MS } = {}): Sql {
  let client = open(), last = Date.now();
  const replace = (old: Sql, grace: number) => {
    if (client !== old) return;
    client = open();
    // 아직 오가는 일이 있으면 grace초까지 기다렸다가 닫는다.
    void old.end({ timeout: grace }).catch(() => undefined);
  };
  const ready = () => {
    // 멈춰 있는 동안 타이머는 함께 멈출 수 있어 시계로 잰다.
    if (Date.now() - last > idle) replace(client, 30);
    last = Date.now();
    return client;
  };
  const watch = <T extends PromiseLike<unknown>>(used: Sql, work: T): T => {
    const timer = setTimeout(() => { console.error("DB가 답하지 않아 연결을 새로 맺습니다"); replace(used, 0); }, stuck);
    timer.unref?.();
    const done = () => { clearTimeout(timer); last = Date.now(); };
    // 질의는 처음 기다릴 때 보내지므로, 부른 쪽이 모양을 다 정한 뒤에 지켜본다.
    queueMicrotask(() => work.then(done, done));
    return work;
  };
  return new Proxy(client, {
    get(_, key) {
      if (key === "unsafe" || key === "begin") {
        return (...args: unknown[]) => { const used = ready(); return watch(used, (used[key] as (...a: unknown[]) => PromiseLike<unknown>)(...args)); };
      }
      const value = Reflect.get(client, key) as unknown;
      return typeof value === "function" ? (value as (...a: unknown[]) => unknown).bind(client) : value;
    },
  });
}
