import { device, effects, restLater } from "./audio";
import { duckMusic } from "./music";
import { levelOf, mixer, perform, SOUNDS, type SoundName } from "./sounds";

export { stair, type SoundName } from "./sounds";

/** 한꺼번에 나는 음의 수와, 같은 소리를 다시 낼 수 있는 간격(초) */
const MAX_NOTES = 40, GAP = 0.045;
let out: ReturnType<typeof mixer> | undefined;
/** 예약한 소리마다 끝나는 시각과 음의 수 */
let busy: { end: number; notes: number }[] = [];
const last = new Map<SoundName, number>();
/** 마지막으로 소리를 낸 때. 누르는 소리와 게임 소리가 겹치지 않게 한다. */
let playedAt = -Infinity;
const loudness = () => levelOf(effects.get().volume);
effects.watch(() => out?.volume.setTargetAtTime(loudness(), device()!.currentTime, 0.01));

/** 이 소리가 나는 동안에는 배경음악을 낮춘다. */
const JINGLES: Partial<Record<SoundName, number>> = { cheer2: 0.8, cheer3: 1.6, "prize-uncommon": 0.6, "prize-rare": 0.9, "prize-epic": 1.4, "prize-mythic": 2.2, burst: 0.4, siren: 1.2, caught: 0.6 };

interface Options { /** 높이의 배수. 이어지는 일은 stair로 올린다. */ pitch?: number; /** 크기의 배수 */ loud?: number; /** 늦게 내기(초) */ wait?: number; /** 다른 창을 보고 있어도 낸다. */ always?: boolean }
/** 효과음을 낸다. 꾸미는 일이라 소리를 낼 수 없으면 조용히 넘어간다. */
export function sfx(name: SoundName, { pitch = 1, loud = 1, wait = 0, always = false }: Options = {}) {
  if (typeof window === "undefined" || (document.hidden && !always)) return;
  const { on, volume } = effects.get();
  if (!on || !volume) return;
  try {
    const ctx = device(true);
    if (!ctx) return;
    if (!out) { out = mixer(ctx); out.volume.value = loudness(); }
    const at = ctx.currentTime + 0.005 + wait, notes = SOUNDS[name].length;
    playedAt = performance.now();
    if (Math.abs(at - (last.get(name) ?? -9)) < GAP) return;
    busy = busy.filter((b) => b.end > ctx.currentTime);
    if (busy.reduce((n, b) => n + b.notes, notes) > MAX_NOTES) return;
    last.set(name, at);
    busy.push({ end: perform(ctx, out.input, name, at, pitch, loud), notes });
    if (JINGLES[name]) duckMusic(wait + JINGLES[name]);
    restLater();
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
