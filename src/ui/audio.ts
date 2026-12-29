import { useSyncExternalStore } from "react";

export interface SoundChoice { on: boolean; /** 0~100 */ volume: number }

export function readChoice(saved: string | null, first: SoundChoice): SoundChoice {
  const [on, volume] = (saved ?? "").split(":"), n = Number(volume);
  return volume && Number.isInteger(n) && n >= 0 && n <= 100 && (on === "on" || on === "off") ? { on: on === "on", volume: n } : first;
}
/** 기기에 저장하는 켜고 끄기와 크기. 효과음과 배경음악이 하나씩 쓴다. */
export function dial(key: string, first: SoundChoice) {
  let choice: SoundChoice | undefined;
  const watchers = new Set<() => void>(), watch = (w: () => void) => { watchers.add(w); return () => { watchers.delete(w); }; };
  const get = () => {
    if (!choice) { try { choice = readChoice(localStorage.getItem(key), first); } catch { choice = first; } }
    return choice;
  };
  const set = (next: SoundChoice) => {
    choice = next;
    try { localStorage.setItem(key, `${next.on ? "on" : "off"}:${next.volume}`); } catch { /* 저장할 수 없으면 이 창에서만 바뀐다 */ }
    for (const w of watchers) w();
  };
  return { first, get, set, watch, use: () => useSyncExternalStore(watch, get, () => first) };
}
export const effects = dial("polyland:sound", { on: true, volume: 50 });
/** 음악은 놀이를 가리지 않게 효과음보다 작게 시작한다. */
export const music = dial("polyland:music", { on: true, volume: 40 });

const REST_MS = 20_000;
let ctx: AudioContext | undefined, touched = false, playing = false, timer: ReturnType<typeof setTimeout> | undefined;
const starters = new Set<() => void>();

/** 효과음과 배경음악이 함께 쓰는 소리 장치. 느린 기기에서 지직거리지 않게 여유를 조금 둔다. 브라우저는 사람이 한 번 누른 뒤에만 소리를 허락해서, 그 전에는 만들지 않는다. */
export function device(make = false) {
  if (!ctx && make && touched) { try { ctx = new AudioContext({ latencyHint: "balanced" }); } catch { /* 소리가 없는 기기 */ } }
  if (make) wake();
  return ctx;
}
function wake() {
  if (ctx && ctx.state !== "running") void ctx.resume().catch(() => {});
}
/** 화면을 누를 때마다 부른다. 화면을 껐다 켜면 휴대폰이 소리 장치를 멈춰 두기도 해서 그때도 깨운다. */
export function wakeSound() {
  const first = !touched;
  touched = true;
  if (playing) wake();
  if (first) for (const start of starters) start();
}
/** 처음 눌러 소리를 낼 수 있게 된 때 부른다. */
export const onFirstTouch = (start: () => void) => { starters.add(start); return () => { starters.delete(start); }; };
/** 한동안 조용하면 소리 장치를 쉬게 해 배터리를 아낀다. 음악이 나오는 동안에는 쉬지 않는다. */
export function restLater(music = playing) {
  playing = music;
  clearTimeout(timer);
  timer = setTimeout(() => { if (!playing && ctx?.state === "running") void ctx.suspend(); }, REST_MS);
}
