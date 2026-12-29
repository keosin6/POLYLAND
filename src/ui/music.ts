import { device, music, onFirstTouch, restLater } from "./audio";
import { bandNoise, levelOf } from "./sounds";
import { stepOf, TUNES, unfold, type Beat, type Tune, type TuneName } from "./tunes";

/** 이만큼 앞의 음까지 예약해 두고(초), 이만큼마다 다시 살핀다(ms). 화면이 잠깐 끊겨도 음악은 끊기지 않는다. */
const AHEAD = 1.5, EVERY_MS = 400, FADE = 0.5;
/** 고른 크기가 효과음과 비슷하게 들리도록 맞춘 값 */
const LIFT = 1.6;

interface Stage { input: AudioNode; volume: GainNode; duck: GainNode }
/** 음악을 모으는 곳. 높은음을 깎아 포근하게 하고, 살짝 울리게 한다. */
export function stage(ctx: BaseAudioContext, level: number): Stage {
  const input = ctx.createGain(), warm = ctx.createBiquadFilter(), echo = ctx.createDelay(1), back = ctx.createGain(), duck = ctx.createGain(), volume = ctx.createGain();
  warm.type = "lowpass";
  warm.frequency.value = 1500;
  warm.Q.value = -3;
  echo.delayTime.value = 0.32;
  back.gain.value = 0.22;
  input.connect(warm).connect(duck).connect(volume).connect(ctx.destination);
  warm.connect(echo).connect(back).connect(duck);
  volume.gain.value = level;
  return { input, volume, duck };
}

function tone(ctx: BaseAudioContext, out: AudioNode, wave: OscillatorType, hz: number, at: number, length: number, gain: number, soft = 0.01) {
  const source = ctx.createOscillator(), level = ctx.createGain();
  source.type = wave;
  source.frequency.value = hz;
  level.gain.setValueAtTime(0.0001, at);
  level.gain.linearRampToValueAtTime(gain, at + soft);
  level.gain.exponentialRampToValueAtTime(0.0001, at + length);
  source.connect(level).connect(out);
  source.start(at);
  source.stop(at + length + 0.02);
  return source;
}

/** 한 칸을 연주한다. */
export function playBeat(ctx: BaseAudioContext, out: AudioNode, tune: Tune, { part, drum, hz, length }: Beat, at: number) {
  const step = stepOf(tune);
  if (part === "lead") {
    const hold = length * step, main = tone(ctx, out, tune.lead, hz, at, hold + 0.35, tune.loud, 0.045);
    // 길게 끄는 음은 끝에서 가늘게 떤다.
    if (length >= 3) main.detune.setValueAtTime(0, at + 0.25);
    if (length >= 3) for (let t = 0.35, up = true; t < hold; t += 0.09, up = !up) main.detune.linearRampToValueAtTime(up ? 5 : -5, at + t);
    tone(ctx, out, "sine", hz * 2, at, Math.min(0.4, hold), tune.loud * 0.12, 0.03);
  } else if (part === "arp") tone(ctx, out, "sine", hz, at, 0.6, 0.07, 0.025);
  else if (part === "bass") tone(ctx, out, "triangle", hz, at, length * step + 0.15, 0.22, 0.03);
  else if (drum === "k") { const s = tone(ctx, out, "sine", 105, at, 0.18, 0.2, 0.012); s.frequency.exponentialRampToValueAtTime(48, at + 0.14); }
  else if (drum === "s") bandNoise(ctx, out, 800, at, 0.08, 0.1);
  else bandNoise(ctx, out, 1800, at, 0.04, 0.05);
}

let wanted: TuneName | null = null, now: { name: TuneName; stage: Stage; beats: Beat[][]; at: number; next: number } | null = null, timer: ReturnType<typeof setInterval> | undefined;
/** 멈춘 곡은 멈춘 마디부터 잇는다. */
const places = new Map<TuneName, number>();

function halt() {
  if (!now) return;
  clearInterval(timer);
  const { name, stage: { volume }, at } = now, ctx = device()!, steps = TUNES[name].steps;
  // 앞당겨 예약한 만큼 되돌아가 마디의 처음부터 잇는다.
  places.set(name, Math.max(0, Math.floor((at - AHEAD / stepOf(TUNES[name])) / steps) * steps));
  volume.gain.setTargetAtTime(0, ctx.currentTime, FADE / 4);
  setTimeout(() => volume.disconnect(), FADE * 1000 + 100);
  now = null;
  restLater(false);
}

function fill() {
  const ctx = device();
  if (!now || !ctx) return;
  // 기기가 잠들었다 깨면 지난 음을 한꺼번에 내지 않고 지금부터 잇는다.
  if (now.next < ctx.currentTime) now.next = ctx.currentTime + 0.08;
  const tune: Tune = TUNES[now.name], step = stepOf(tune);
  while (now.next < ctx.currentTime + AHEAD) {
    const late = now.at % 2 ? step * (tune.swing ?? 0) : 0;
    const size = now.beats.length, half = size / 2;
    // 두 번째로 돌 때마다 앞 절반은 가락을 쉰다. 짧은 곡이 되풀이돼도 덜 물린다.
    const breath = Math.floor(now.at / half) % 4 === 2;
    for (const beat of now.beats[now.at % size]!) if (!breath || beat.part !== "lead") playBeat(ctx, now.stage.input, tune, beat, now.next + late);
    now.at++;
    now.next += step;
  }
}

/** 고른 곡, 켜고 끄기, 보이는 창인지에 맞춘다. */
function tend() {
  const { on, volume } = music.get(), name = on && volume && !document.hidden ? wanted : null, ctx = name && device(true);
  if (now && now.name !== name) halt();
  if (now) { now.stage.volume.gain.setTargetAtTime(levelOf(volume) * LIFT, ctx!.currentTime, 0.05); return; }
  if (!name || !ctx) return;
  const made = stage(ctx, 0);
  made.volume.gain.setTargetAtTime(levelOf(volume) * LIFT, ctx.currentTime, FADE);
  now = { name, stage: made, beats: unfold(TUNES[name]), at: places.get(name) ?? 0, next: ctx.currentTime + 0.15 };
  fill();
  timer = setInterval(fill, EVERY_MS);
  restLater(true);
}

export function setTune(name: TuneName | null) { wanted = name; tend(); }
/** 음악을 맡아 돌본다. 돌려주는 함수를 부르면 멈춘다. */
export function startMusic() {
  const stops = [onFirstTouch(tend), music.watch(tend)];
  document.addEventListener("visibilitychange", tend);
  return () => { for (const s of stops) s(); document.removeEventListener("visibilitychange", tend); halt(); };
}
/** 축하하는 소리가 나는 동안 음악을 낮춘다. */
export function duckMusic(seconds: number) {
  const ctx = device();
  if (!now || !ctx) return;
  const { gain } = now.stage.duck;
  gain.cancelScheduledValues(ctx.currentTime);
  gain.setTargetAtTime(0.25, ctx.currentTime, 0.04);
  gain.setTargetAtTime(1, ctx.currentTime + seconds, 0.35);
}
