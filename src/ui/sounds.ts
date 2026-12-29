/**
 * 효과음의 악보. 소리 파일 없이 짧은 음 몇 개를 겹쳐 만든다.
 * 오래 들어도 편하도록 둥근 소리(사인파와 삼각파)만 쓰고, 음은 1100Hz를 넘기지 않는다.
 * 음 하나: [소리결, 처음 높이(Hz), 끝 높이(Hz), 시작(초), 길이(초), 크기(0~1)]
 */
export type Wave = "triangle" | "sine" | "noise";
export type Note = readonly [Wave, number, number, number, number, number];

/** 계단처럼 이어지는 음. */
const run = (wave: Wave, notes: readonly number[], gap: number, length: number, gain: number, from = 0): Note[] => notes.map((f, i) => [wave, f, f, from + i * gap, length, gain]);
const C4 = 262, D4 = 294, E4 = 330, G4 = 392, A4 = 440, C5 = 523, D5 = 587, E5 = 659, G5 = 784, A5 = 880, C6 = 1047;

export const SOUNDS = {
  // 화면
  tap: [["triangle", 620, 470, 0, 0.05, 0.2]],
  door: [["noise", 180, 108, 0, 0.12, 0.24], ["triangle", 196, 147, 0.02, 0.16, 0.4], ["triangle", D4, D4, 0.13, 0.14, 0.25]],
  talk: [["triangle", 420, 470, 0, 0.05, 0.22], ["triangle", 520, 480, 0.07, 0.05, 0.22], ["triangle", 460, 560, 0.14, 0.07, 0.22]],
  chat: [["sine", A4, A4, 0, 0.09, 0.3], ["sine", D5, D5, 0.07, 0.16, 0.3]],
  step: [["noise", 252, 156, 0, 0.05, 0.22]],
  wear: [["noise", 840, 1500, 0, 0.12, 0.18], ["triangle", G5, G5, 0.07, 0.08, 0.25], ["triangle", C6, C6, 0.13, 0.14, 0.25]],
  buy: [["noise", 1500, 1500, 0, 0.05, 0.18], ["triangle", E5, E5, 0.04, 0.07, 0.24], ["triangle", G5, G5, 0.11, 0.24, 0.24]],
  stamp: [["noise", 156, 72, 0, 0.09, 0.48], ["triangle", 150, 80, 0, 0.12, 0.6], ["triangle", C6, C6, 0.16, 0.2, 0.22]],
  turn: [["triangle", E5, E5, 0, 0.12, 0.27], ["triangle", A5, A5, 0.12, 0.26, 0.27]],
  // 좋은 일
  cheer1: run("triangle", [E5, G5, C6], 0.07, 0.21, 0.34),
  cheer2: [...run("triangle", [C5, E5, G5, C6], 0.085, 0.195, 0.17), ["triangle", C6, C6, 0.34, 0.4, 0.17], ["triangle", E5, E5, 0.34, 0.45, 0.22], ["triangle", G5, G5, 0.34, 0.45, 0.18]],
  cheer3: [...run("triangle", [C4, E4, G4, C5], 0.09, 0.18, 0.15), ...run("triangle", [A4, C5, D5], 0.09, 0.18, 0.15, 0.38), ["triangle", E5, E5, 0.68, 0.75, 0.15], ["triangle", C4, C4, 0.68, 0.85, 0.21], ["triangle", G4, G4, 0.68, 0.85, 0.18], ...run("sine", [C6, G5, C6, G5, C6], 0.08, 0.15, 0.06, 0.8)],
  coins: [...run("triangle", [G5, C6, G5, C6, A5, C6], 0.06, 0.12, 0.13), ["sine", C6, C6, 0.36, 0.28, 0.15]],
  good: [["triangle", C5, C5, 0, 0.07, 0.34], ["triangle", E5, E5, 0.05, 0.13, 0.3]],
  star: [["sine", E5, E5, 0, 0.07, 0.26], ["sine", A5, A5, 0.05, 0.16, 0.24]],
  // 아쉬운 일
  wrong: [["triangle", 196, 165, 0, 0.09, 0.27], ["triangle", 147, 131, 0.09, 0.13, 0.27]],
  lose: [["triangle", G5, G5, 0, 0.13, 0.21], ["triangle", E5, E5, 0.13, 0.13, 0.21], ["triangle", A4, G4, 0.26, 0.32, 0.21]],
  over: [["triangle", G4, G4, 0, 0.12, 0.22], ["triangle", E4, E4, 0.13, 0.12, 0.22], ["triangle", C4, 196, 0.26, 0.4, 0.24]],
  // 부딪히고 터지는 소리
  boom: [["noise", 540, 42, 0, 0.55, 0.72], ["triangle", 130, 38, 0, 0.42, 0.8]],
  thud: [["noise", 204, 66, 0, 0.08, 0.25], ["triangle", 170, 70, 0, 0.11, 0.32]],
  pop: [["sine", 210, 575, 0, 0.06, 0.16], ["noise", 1440, 1440, 0, 0.05, 0.06]],
  puff: [["noise", 420, 156, 0, 0.14, 0.21]],
  splash: [["noise", 1080, 252, 0, 0.3, 0.37], ["sine", 520, 1100, 0.05, 0.09, 0.14]],
  // 게임
  go: [["triangle", G5, G5, 0, 0.07, 0.22], ["triangle", C6, C6, 0.08, 0.2, 0.26]],
  eat: [["triangle", 260, 390, 0, 0.05, 0.24], ["triangle", 390, 585, 0.05, 0.07, 0.24]],
  jump: [["triangle", 260, 620, 0, 0.14, 0.19]],
  land: [["noise", 228, 120, 0, 0.06, 0.3]],
  shoot: [["triangle", 760, 300, 0, 0.09, 0.2], ["noise", 960, 420, 0, 0.06, 0.08]],
  slide: [["noise", 540, 900, 0, 0.05, 0.18]],
  merge: [["triangle", E4, A4, 0, 0.1, 0.25]],
  lock: [["noise", 288, 120, 0, 0.05, 0.15], ["triangle", 160, 110, 0, 0.05, 0.11]],
  line: [["triangle", C4, C5, 0, 0.12, 0.22], ["noise", 840, 1500, 0, 0.2, 0.18], ["triangle", G4, G5, 0.1, 0.16, 0.2]],
  reel: [["triangle", 625, 500, 0, 0.05, 0.09]],
  bite: [["triangle", A4, A4, 0, 0.06, 0.29], ["triangle", A4, A4, 0.1, 0.06, 0.29], ["triangle", E5, E5, 0.2, 0.12, 0.29]],
  key: [["noise", 1500, 1020, 0, 0.05, 0.11], ["triangle", 300, 230, 0, 0.05, 0.1]],
  dig: [["noise", 600, 288, 0, 0.055, 0.24]],
  flag: [["triangle", G5, A5, 0, 0.08, 0.22]],
  pencil: [["noise", 1500, 1500, 0, 0.055, 0.12], ["triangle", C6, C6, 0.02, 0.06, 0.14]],
  meow: [["triangle", 620, 940, 0, 0.13, 0.16], ["triangle", 940, 500, 0.13, 0.24, 0.16]],
  // 놀이판과 카드
  stone: [["noise", 1260, 660, 0, 0.05, 0.21], ["triangle", 540, E4, 0, 0.055, 0.26]],
  flip: [["triangle", 700, 950, 0, 0.05, 0.21]],
  call: [["triangle", D5, D5, 0, 0.1, 0.29], ["triangle", A5, A5, 0.1, 0.3, 0.29]],
  card: [["noise", 700, 1000, 0, 0.055, 0.22]],
  chip: [["triangle", D5, 562, 0, 0.05, 0.17], ["triangle", 738, 700, 0.035, 0.05, 0.17], ["noise", 1500, 1500, 0, 0.05, 0.08]],
  // 도박장
  tick: [["triangle", 750, 600, 0, 0.05, 0.08]],
  stop: [["noise", 420, 156, 0, 0.05, 0.31], ["triangle", E4, D4, 0, 0.09, 0.21]],
  dice: [["noise", 1140, 540, 0, 0.05, 0.2], ["triangle", 430, 260, 0, 0.05, 0.24]],
  hoof: [["noise", 288, 144, 0, 0.05, 0.15]],
  climb: [["triangle", A4, 470, 0, 0.09, 0.21]],
  siren: [["triangle", A4, E5, 0, 0.28, 0.2], ["triangle", E5, A4, 0.28, 0.28, 0.2], ["triangle", A4, E5, 0.56, 0.28, 0.2], ["triangle", E5, A4, 0.84, 0.28, 0.2]],
  caught: [["noise", 900, 252, 0, 0.12, 0.42], ["triangle", 165, 82, 0.05, 0.4, 0.5]],
  // 윷놀이
  sticks: [["triangle", 760, 620, 0, 0.05, 0.4], ["triangle", A5, 700, 0.055, 0.05, 0.36], ["triangle", 640, 540, 0.1, 0.05, 0.4], ["triangle", 820, E5, 0.17, 0.05, 0.32]],
  hop: [["triangle", A4, 620, 0, 0.07, 0.24]],
  // 뽑기
  rattle: [["noise", 780, 420, 0, 0.05, 0.15], ["triangle", 260, 220, 0, 0.05, 0.23]],
  burst: [["noise", 300, 1500, 0, 0.42, 0.29], ["triangle", 260, 1050, 0, 0.36, 0.3]],
  "prize-uncommon": run("triangle", [G4, C5, E5], 0.09, 0.3, 0.32),
  "prize-rare": [...run("triangle", [E4, G4, C5, E5], 0.09, 0.3, 0.3), ["sine", G5, G5, 0.38, 0.45, 0.22]],
  "prize-epic": [...run("triangle", [C4, G4, C5, E5, G5], 0.09, 0.21, 0.14), ["triangle", C4, C4, 0.46, 0.8, 0.2], ["triangle", G4, G4, 0.46, 0.8, 0.18], ["triangle", C5, C5, 0.46, 0.7, 0.14], ...run("sine", [C6, E5, G5, C6], 0.09, 0.21, 0.09, 0.55)],
  "prize-mythic": [...run("triangle", [A4, C5, E5, A4, D5, G5], 0.1, 0.24, 0.14), ["triangle", C4, C4, 0.62, 1.5, 0.22], ["triangle", G4, G4, 0.62, 1.4, 0.15], ["triangle", E5, E5, 0.62, 1.3, 0.14], ["sine", C5, C5, 0.62, 1.1, 0.1], ...run("sine", [G5, C6, E5, G5, C6, G5, C6], 0.12, 0.36, 0.09, 0.8)],
} satisfies Record<string, readonly Note[]>;
export type SoundName = keyof typeof SOUNDS;

/** 이어질 때마다 한 계단씩 올라가는 높이. 5음계라 어디서 멈춰도 어울린다. */
export const stair = (n: number) => { const k = Math.max(0, Math.min(10, Math.floor(n))); return 2 ** ((Math.floor(k / 5) * 12 + [0, 2, 4, 7, 9][k % 5]!) / 12); };

/** 결마다 귀에 들리는 크기를 맞춘다. 바람 소리는 거르면서 많이 작아진다. */
const LIFT: Record<Wave, number> = { noise: 3, triangle: 1.3, sine: 1.3 };

let noise: AudioBuffer | undefined;
function noiseOf(ctx: BaseAudioContext) {
  if (noise?.sampleRate === ctx.sampleRate) return noise;
  noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return noise;
}

/** 바람 소리 한 번. 북과 하이햇에 쓴다. */
export function bandNoise(ctx: BaseAudioContext, out: AudioNode, hz: number, at: number, length: number, gain: number) {
  const source = ctx.createBufferSource(), band = ctx.createBiquadFilter(), level = ctx.createGain();
  source.buffer = noiseOf(ctx);
  band.type = "bandpass";
  band.frequency.value = hz;
  level.gain.setValueAtTime(0.0001, at);
  level.gain.linearRampToValueAtTime(gain, at + 0.008);
  level.gain.exponentialRampToValueAtTime(0.0001, at + length);
  source.connect(band).connect(level).connect(out);
  source.start(at, Math.random() * 0.5, length + 0.02);
}

/** 소리를 모으는 곳. 날카로운 높은음을 깎고, 여러 소리가 겹쳐도 찢어지지 않게 누른다. */
export function mixer(ctx: BaseAudioContext) {
  const volume = ctx.createGain(), soft = ctx.createBiquadFilter(), press = ctx.createDynamicsCompressor();
  soft.type = "lowpass";
  soft.frequency.value = 2200;
  soft.Q.value = -3;
  // 너무 빨리 누르면 낮은음이 일그러져 거칠게 들린다.
  press.threshold.value = -18;
  press.ratio.value = 4;
  press.attack.value = 0.012;
  press.release.value = 0.2;
  soft.connect(press).connect(volume).connect(ctx.destination);
  return { input: soft, volume: volume.gain };
}

/** 고른 크기(0~100)를 소리판의 크기로 바꾼다. 귀는 작은 쪽의 차이를 크게 느껴서 고르게 나누지 않는다. */
export const levelOf = (volume: number) => (volume / 100) ** 1.5 * 0.9;

/** 악보대로 소리를 예약한다. 끝나는 시각을 돌려준다. */
export function perform(ctx: BaseAudioContext, out: AudioNode, name: SoundName, at: number, pitch = 1, loud = 1) {
  let end = at;
  for (const [wave, from, to, wait, length, gain] of SOUNDS[name] as readonly Note[]) {
    const start = at + wait, stop = start + length, level = ctx.createGain();
    level.gain.setValueAtTime(0.0001, start);
    level.gain.linearRampToValueAtTime(gain * loud * LIFT[wave], start + Math.min(0.014, length / 3));
    level.gain.exponentialRampToValueAtTime(0.0001, stop);
    level.connect(out);
    if (wave === "noise") {
      const source = ctx.createBufferSource(), band = ctx.createBiquadFilter();
      source.buffer = noiseOf(ctx);
      source.loop = true;
      band.type = "bandpass";
      band.Q.value = 0.9;
      band.frequency.setValueAtTime(from * pitch, start);
      band.frequency.exponentialRampToValueAtTime(to * pitch, stop);
      source.connect(band).connect(level);
      source.start(start, Math.random() * 0.5);
      source.stop(stop + 0.01);
    } else {
      const source = ctx.createOscillator();
      source.type = wave;
      source.frequency.setValueAtTime(from * pitch, start);
      source.frequency.exponentialRampToValueAtTime(to * pitch, stop);
      source.connect(level);
      source.start(start);
      source.stop(stop + 0.01);
    }
    end = Math.max(end, stop);
  }
  return end;
}
