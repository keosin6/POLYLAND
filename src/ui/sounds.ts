/**
 * 효과음의 악보. 소리 파일 없이 짧은 음 몇 개를 겹쳐 오락기 같은 소리를 만든다.
 * 음 하나: [소리결, 처음 높이(Hz), 끝 높이(Hz), 시작(초), 길이(초), 크기(0~1)]
 */
export type Wave = "square" | "triangle" | "sine" | "sawtooth" | "noise";
export type Note = readonly [Wave, number, number, number, number, number];

/** 계단처럼 이어지는 음. */
const run = (wave: Wave, notes: readonly number[], gap: number, length: number, gain: number, from = 0): Note[] => notes.map((f, i) => [wave, f, f, from + i * gap, length, gain]);
const C5 = 523, D5 = 587, E5 = 659, G5 = 784, A5 = 880, C6 = 1047, D6 = 1175, E6 = 1319, G6 = 1568, C7 = 2093;
const FANFARE = [C5, E5, G5, C6];

export const SOUNDS = {
  // 화면
  tap: [["triangle", 620, 470, 0, 0.045, 0.39]],
  door: [["noise", 300, 180, 0, 0.12, 0.3], ["triangle", 196, 147, 0.02, 0.16, 0.4], ["triangle", 294, 294, 0.13, 0.14, 0.25]],
  talk: [["square", 420, 470, 0, 0.05, 0.13], ["square", 520, 480, 0.07, 0.05, 0.13], ["square", 460, 560, 0.14, 0.07, 0.13]],
  chat: [["sine", A5, A5, 0, 0.09, 0.3], ["sine", D6, D6, 0.07, 0.16, 0.3]],
  step: [["noise", 420, 260, 0, 0.045, 0.27]],
  wear: [["noise", 1400, 2600, 0, 0.12, 0.22], ["triangle", G5, G5, 0.07, 0.08, 0.25], ["triangle", C6, C6, 0.13, 0.14, 0.25]],
  buy: [["noise", 3200, 3200, 0, 0.04, 0.22], ["square", E6, E6, 0.04, 0.07, 0.14], ["square", G6, G6, 0.11, 0.24, 0.14]],
  stamp: [["noise", 260, 120, 0, 0.09, 0.6], ["triangle", 150, 80, 0, 0.12, 0.6], ["triangle", C6, C6, 0.16, 0.2, 0.22]],
  turn: [["triangle", E5, E5, 0, 0.12, 0.27], ["triangle", A5, A5, 0.12, 0.26, 0.27]],
  // 좋은 일
  cheer1: run("triangle", [E5, G5, C6], 0.07, 0.14, 0.34),
  cheer2: [...run("square", FANFARE, 0.085, 0.13, 0.1), ["square", C6, C6, 0.34, 0.4, 0.1], ["triangle", E5, E5, 0.34, 0.45, 0.22], ["triangle", G5, G5, 0.34, 0.45, 0.18]],
  cheer3: [...run("square", FANFARE, 0.09, 0.12, 0.09), ...run("square", [A5, C6, D6], 0.09, 0.12, 0.09, 0.38), ["square", E6, E6, 0.68, 0.75, 0.09], ["triangle", C5, C5, 0.68, 0.85, 0.21], ["triangle", G5, G5, 0.68, 0.85, 0.18], ...run("sine", [C7, G6, C7, G6, C7], 0.08, 0.1, 0.06, 0.8)],
  coins: [...run("square", [1976, 2637, 1976, 2637, 2217, 2960], 0.055, 0.07, 0.07), ["square", 2637, 2637, 0.33, 0.24, 0.07]],
  good: [["triangle", C6, C6, 0, 0.07, 0.34], ["triangle", E6, E6, 0.05, 0.13, 0.3]],
  star: [["sine", E6, E6, 0, 0.07, 0.26], ["sine", 1760, 1760, 0.05, 0.16, 0.24]],
  // 아쉬운 일
  wrong: [["square", 196, 165, 0, 0.09, 0.16], ["square", 147, 131, 0.09, 0.13, 0.16]],
  lose: [["triangle", G5, G5, 0, 0.13, 0.21], ["triangle", E5, E5, 0.13, 0.13, 0.21], ["triangle", 440, 392, 0.26, 0.32, 0.21]],
  over: [["square", 392, 392, 0, 0.12, 0.13], ["square", 330, 330, 0.13, 0.12, 0.13], ["square", 262, 196, 0.26, 0.4, 0.14]],
  // 부딪히고 터지는 소리
  boom: [["noise", 900, 70, 0, 0.55, 0.9], ["triangle", 130, 38, 0, 0.42, 0.8]],
  thud: [["noise", 340, 110, 0, 0.08, 0.5], ["triangle", 170, 70, 0, 0.11, 0.5]],
  pop: [["sine", 420, 1150, 0, 0.06, 0.36], ["noise", 2400, 2400, 0, 0.02, 0.16]],
  puff: [["noise", 700, 260, 0, 0.14, 0.26]],
  splash: [["noise", 1800, 420, 0, 0.3, 0.46], ["sine", 520, 1100, 0.05, 0.09, 0.14]],
  // 게임
  go: [["square", G5, G5, 0, 0.07, 0.13], ["square", C6, C6, 0.08, 0.2, 0.15]],
  eat: [["square", 520, 780, 0, 0.05, 0.14], ["square", 780, 1170, 0.05, 0.07, 0.14]],
  jump: [["square", 260, 620, 0, 0.14, 0.18]],
  land: [["noise", 380, 200, 0, 0.06, 0.42]],
  shoot: [["triangle", 760, 300, 0, 0.09, 0.32], ["noise", 1600, 700, 0, 0.06, 0.16]],
  slide: [["noise", 900, 1500, 0, 0.05, 0.22]],
  merge: [["triangle", 330, 440, 0, 0.1, 0.4]],
  lock: [["noise", 480, 200, 0, 0.05, 0.4], ["square", 160, 110, 0, 0.05, 0.13]],
  line: [["square", C5, C6, 0, 0.12, 0.13], ["noise", 1400, 3800, 0, 0.2, 0.22], ["square", G5, G6, 0.1, 0.16, 0.12]],
  reel: [["square", 1250, 1000, 0, 0.018, 0.15]],
  bite: [["square", A5, A5, 0, 0.06, 0.17], ["square", A5, A5, 0.1, 0.06, 0.17], ["square", E6, E6, 0.2, 0.12, 0.17]],
  key: [["noise", 2600, 1700, 0, 0.022, 0.24], ["triangle", 300, 230, 0, 0.025, 0.18]],
  dig: [["noise", 1000, 480, 0, 0.055, 0.3]],
  flag: [["triangle", G5, A5, 0, 0.08, 0.36]],
  pencil: [["noise", 3400, 2500, 0, 0.055, 0.17], ["triangle", C6, C6, 0.02, 0.06, 0.16]],
  meow: [["sawtooth", 620, 940, 0, 0.13, 0.12], ["sawtooth", 940, 500, 0.13, 0.24, 0.12]],
  // 놀이판과 카드
  stone: [["noise", 2100, 1100, 0, 0.022, 0.5], ["triangle", 540, 330, 0, 0.055, 0.5]],
  flip: [["triangle", 700, 950, 0, 0.05, 0.39]],
  call: [["square", D5, D5, 0, 0.1, 0.17], ["square", A5, A5, 0.1, 0.3, 0.17]],
  card: [["noise", 2300, 3900, 0, 0.055, 0.28]],
  chip: [["square", 2350, 2250, 0, 0.022, 0.17], ["square", 2950, 2800, 0.035, 0.03, 0.17], ["noise", 4200, 4200, 0, 0.02, 0.17]],
  // 도박장
  tick: [["square", 1500, 1200, 0, 0.012, 0.16]],
  stop: [["noise", 700, 260, 0, 0.05, 0.64], ["square", 330, 294, 0, 0.09, 0.2]],
  dice: [["noise", 1900, 900, 0, 0.03, 0.42], ["triangle", 430, 260, 0, 0.05, 0.4]],
  hoof: [["noise", 480, 240, 0, 0.035, 0.41]],
  climb: [["triangle", 440, 470, 0, 0.09, 0.33]],
  siren: [["square", 660, 990, 0, 0.28, 0.13], ["square", 990, 660, 0.28, 0.28, 0.13], ["square", 660, 990, 0.56, 0.28, 0.13], ["square", 990, 660, 0.84, 0.28, 0.13]],
  caught: [["square", 1700, 1500, 0, 0.025, 0.16], ["noise", 1500, 420, 0, 0.12, 0.6], ["triangle", 165, 82, 0.05, 0.4, 0.55]],
  // 윷놀이
  sticks: [["triangle", 760, 620, 0, 0.045, 0.4], ["triangle", 880, 700, 0.055, 0.045, 0.36], ["triangle", 640, 540, 0.1, 0.05, 0.4], ["triangle", 820, 660, 0.17, 0.05, 0.32]],
  hop: [["triangle", 440, 620, 0, 0.07, 0.41]],
  // 뽑기
  rattle: [["noise", 1300, 700, 0, 0.035, 0.34], ["triangle", 260, 220, 0, 0.045, 0.42]],
  burst: [["noise", 500, 4200, 0, 0.42, 0.36], ["triangle", 260, 1050, 0, 0.36, 0.3]],
  "prize-uncommon": run("triangle", [G5, C6, E6], 0.09, 0.2, 0.32),
  "prize-rare": [...run("triangle", [E5, G5, C6, E6], 0.09, 0.2, 0.3), ["sine", G6, G6, 0.38, 0.45, 0.22]],
  "prize-epic": [...run("square", [C5, G5, C6, E6, G6], 0.09, 0.14, 0.08), ["triangle", C5, C5, 0.46, 0.8, 0.2], ["triangle", G5, G5, 0.46, 0.8, 0.18], ["square", C6, C6, 0.46, 0.7, 0.08], ...run("sine", [C7, E6, G6, C7], 0.09, 0.14, 0.09, 0.55)],
  "prize-mythic": [...run("square", [A5, C6, E6, A5, D6, G6], 0.1, 0.15, 0.08), ["triangle", 262, 262, 0.62, 1.5, 0.22], ["triangle", G5, G5, 0.62, 1.4, 0.15], ["triangle", E6, E6, 0.62, 1.3, 0.14], ["square", C6, C6, 0.62, 1.1, 0.06], ...run("sine", [G6, C7, E6, G6, C7, 2637, 3136], 0.12, 0.25, 0.08, 0.8)],
} satisfies Record<string, readonly Note[]>;
export type SoundName = keyof typeof SOUNDS;

/** 이어질 때마다 한 계단씩 올라가는 높이. 5음계라 어디서 멈춰도 어울린다. */
export const stair = (n: number) => { const k = Math.max(0, Math.min(14, Math.floor(n))); return 2 ** ((Math.floor(k / 5) * 12 + [0, 2, 4, 7, 9][k % 5]!) / 12); };

/** 결마다 귀에 들리는 크기를 맞춘다. 바람 소리는 거르면서 많이 작아진다. */
const LIFT: Record<Wave, number> = { noise: 3, triangle: 1.4, sine: 1.1, square: 1.4, sawtooth: 1.4 };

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
  level.gain.setValueAtTime(gain, at);
  level.gain.exponentialRampToValueAtTime(0.0001, at + length);
  source.connect(band).connect(level).connect(out);
  source.start(at, Math.random() * 0.5, length + 0.02);
}

/** 소리를 모으는 곳. 날카로운 높은음을 깎고, 여러 소리가 겹쳐도 찢어지지 않게 누른다. */
export function mixer(ctx: BaseAudioContext) {
  const volume = ctx.createGain(), soft = ctx.createBiquadFilter(), press = ctx.createDynamicsCompressor();
  soft.type = "lowpass";
  soft.frequency.value = 6000;
  press.threshold.value = -16;
  press.ratio.value = 8;
  press.attack.value = 0.002;
  soft.connect(press).connect(volume).connect(ctx.destination);
  return { input: soft, volume: volume.gain };
}

/** 고른 크기(0~100)를 소리판의 크기로 바꾼다. 귀는 작은 쪽의 차이를 크게 느껴서 고르게 나누지 않는다. */
export const levelOf = (volume: number) => (volume / 100) ** 1.5 * 1.3;

/** 악보대로 소리를 예약한다. 끝나는 시각을 돌려준다. */
export function perform(ctx: BaseAudioContext, out: AudioNode, name: SoundName, at: number, pitch = 1, loud = 1) {
  let end = at;
  for (const [wave, from, to, wait, length, gain] of SOUNDS[name] as readonly Note[]) {
    const start = at + wait, stop = start + length, level = ctx.createGain();
    level.gain.setValueAtTime(0.0001, start);
    level.gain.linearRampToValueAtTime(gain * loud * LIFT[wave], start + Math.min(0.004, length / 3));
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
