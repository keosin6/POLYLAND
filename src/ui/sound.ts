import { useSyncExternalStore } from "react";
import { levelOf, mixer, perform, SOUNDS, type SoundName } from "./sounds";

export { stair, type SoundName } from "./sounds";

const KEY = "polyland:sound", DEFAULT = 70, REST_MS = 20_000;
/** 한꺼번에 나는 음의 수와, 같은 소리를 다시 낼 수 있는 간격(초) */
const MAX_NOTES = 40, GAP = 0.045;
export interface SoundChoice { on: boolean; /** 0~100 */ volume: number }
const FIRST: SoundChoice = { on: true, volume: DEFAULT };

export function readChoice(saved: string | null): SoundChoice {
  const [on, volume] = (saved ?? "").split(":"), n = Number(volume);
  return volume && Number.isInteger(n) && n >= 0 && n <= 100 && (on === "on" || on === "off") ? { on: on === "on", volume: n } : FIRST;
}

let choice: SoundChoice | undefined, ctx: AudioContext | undefined, out: ReturnType<typeof mixer> | undefined, touched = false, rest: ReturnType<typeof setTimeout> | undefined;
/** 예약한 소리마다 끝나는 시각과 음의 수 */
let busy: { end: number; notes: number }[] = [];
const last = new Map<SoundName, number>(), watchers = new Set<() => void>();
/** 마지막으로 소리를 낸 때. 누르는 소리와 게임 소리가 겹치지 않게 한다. */
let playedAt = -Infinity;

function current() {
  if (!choice) { try { choice = readChoice(localStorage.getItem(KEY)); } catch { choice = FIRST; } }
  return choice;
}
const loudness = () => levelOf(current().volume);

export function setSound(next: SoundChoice) {
  choice = next;
  try { localStorage.setItem(KEY, `${next.on ? "on" : "off"}:${next.volume}`); } catch { /* 저장할 수 없으면 이 창에서만 바뀐다 */ }
  if (ctx && out) out.volume.setTargetAtTime(loudness(), ctx.currentTime, 0.01);
  if (!next.on) void ctx?.suspend();
  for (const w of watchers) w();
}
const watch = (w: () => void) => { watchers.add(w); return () => { watchers.delete(w); }; };
export const useSound = () => useSyncExternalStore(watch, current, () => FIRST);

/** 브라우저는 사람이 한 번 누른 뒤에만 소리를 허락한다. 그 전에는 아무것도 만들지 않는다. */
export function wakeSound() {
  touched = true;
  if (current().on && ctx && ctx.state !== "running") void ctx.resume().catch(() => {});
}

interface Options { /** 높이의 배수. 이어지는 일은 stair로 올린다. */ pitch?: number; /** 크기의 배수 */ loud?: number; /** 늦게 내기(초) */ wait?: number; /** 다른 창을 보고 있어도 낸다. */ always?: boolean }
/** 효과음을 낸다. 꾸미는 일이라 소리를 낼 수 없으면 조용히 넘어간다. */
export function sfx(name: SoundName, { pitch = 1, loud = 1, wait = 0, always = false }: Options = {}) {
  if (typeof window === "undefined" || !touched || (document.hidden && !always)) return;
  const { on, volume } = current();
  if (!on || !volume) return;
  try {
    if (!ctx) { ctx = new AudioContext(); out = mixer(ctx); out.volume.value = loudness(); }
    if (ctx.state !== "running") void ctx.resume().catch(() => {});
    const at = ctx.currentTime + 0.005 + wait, notes = SOUNDS[name].length;
    playedAt = performance.now();
    if (Math.abs(at - (last.get(name) ?? -9)) < GAP) return;
    busy = busy.filter((b) => b.end > ctx!.currentTime);
    if (busy.reduce((n, b) => n + b.notes, notes) > MAX_NOTES) return;
    last.set(name, at);
    busy.push({ end: perform(ctx, out!.input, name, at, pitch, loud), notes });
    // 한동안 조용하면 소리 장치를 쉬게 해 배터리를 아낀다.
    clearTimeout(rest);
    rest = setTimeout(() => { if (ctx?.state === "running") void ctx.suspend(); }, REST_MS);
  } catch { /* 소리가 없는 기기 */ }
}

const PRESSED = "button, a[href], summary, select, input[type=radio], input[type=checkbox], [role=button]";
/** 단추를 누르는 소리. 누른 일에 제 소리가 있으면 그 소리만 들리게 한 박자 늦게 살핀다. */
export function tapSound(target: EventTarget | null) {
  const el = target instanceof Element ? target.closest(PRESSED) : null;
  if (!el || el.getAttribute("aria-disabled") === "true" || el.closest("[data-quiet-tap]")) return;
  const door = el.closest("[data-door]"), before = performance.now() - 20;
  if (door) { sfx("door"); return; }
  setTimeout(() => { if (playedAt < before) sfx("tap"); });
}
