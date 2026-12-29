/**
 * 배경음악의 악보. 폴리랜드를 위해 새로 지은 짧은 곡들이고, 브라우저가 그 자리에서 연주한다.
 * 한 칸은 8분음표다. 가락에서 -는 앞의 음을 늘이고 .은 쉰다. 마디는 |로 나눈다.
 */
export interface Tune {
  bpm: number;
  /** 한 마디의 칸 수. 8이면 네 박자, 6이면 세 박자 */
  steps: number;
  /** 마디마다의 화음 */
  chords: string;
  melody: string;
  /** 가락의 소리결과 크기 */
  lead: "triangle" | "sine";
  loud: number;
  /** 칸마다 울리는 화음의 몇 번째 음인지. .은 쉰다. */
  arp: string;
  /** 칸마다 울리는 베이스 음. 0이 밑음이다. */
  bass: string;
  /** k 큰북, s 작은북, h 하이햇 */
  drums: string;
  /** 뒤 칸을 늦춰 흔들리게 하는 정도(0~0.4) */
  swing?: number;
}

// 모두 밝은 장조이고, 힘주는 박자의 가락은 언제나 그 마디 화음의 음이다.
export const TUNES = {
  // 등불이 켜지는 저녁 광장
  plaza: {
    bpm: 76, steps: 8, lead: "triangle", loud: 0.2, arp: ". 0 1 2 . 0 1 2", bass: "0 . . . 2 . . .", drums: ". . . . . . . .",
    chords: "C G Am Em F C F G C G Am Em F G C C",
    melody: `E5 - - D5 C5 - G4 - | D5 - - C5 B4 - G4 - | C5 - - B4 A4 - E5 - | G5 - - - E5 - . .
      | A5 - G5 - F5 - C5 - | G5 - E5 - C5 - - - | A4 - C5 - F5 - E5 - | D5 - - - - - . .
      | E5 - - D5 C5 - E5 - | G5 - - - D5 - G5 - | A5 - - G5 E5 - C5 - | B4 - - - E5 - . .
      | F5 - E5 - C5 - A4 - | B4 - D5 - G5 - F5 - | E5 - - D5 C5 - - - | C5 - - - - - . .`,
  },
  // 건물 안: 오르골 같은 세 박자
  inside: {
    bpm: 88, steps: 6, lead: "sine", loud: 0.26, arp: ". . 1 . 2 .", bass: "0 . . . . .", drums: ". . . . . .",
    chords: "F C Dm Bb F Bb C C F C Dm Bb F C F F",
    melody: `A4 - C5 - F5 - | E5 - - - C5 - | D5 - F5 - A5 - | F5 - - - D5 - | C5 - F5 - A5 - | D5 - F5 - Bb5 - | G5 - - - E5 - | C5 - - - . .
      | A5 - G5 - F5 - | G5 - E5 - C5 - | F5 - E5 - D5 - | D5 - - - F5 - | A5 - F5 - C5 - | E5 - G5 - E5 - | F5 - - - - - | A4 - C5 - . .`,
  },
  // 오락실: 통통 튀는 걸음
  arcade: {
    bpm: 104, steps: 8, lead: "triangle", loud: 0.17, arp: ". . 1 . . . 2 .", bass: "0 . . . 2 . . .", drums: "k . h . k . h .",
    chords: "G C G D G C D G Em C G D C D G G",
    melody: `G5 . B4 . D5 . G5 . | E5 . G5 . E5 . C5 . | D5 . B4 . D5 . G5 . | F#5 - - . D5 . . . | G5 . B4 . D5 . G5 . | E5 . C5 . G5 . E5 . | D5 . F#5 . A5 . F#5 . | G5 - - - . . . .
      | B5 . G5 . E5 . G5 . | C5 . E5 . G5 - - . | B5 . G5 . D5 . G5 . | A5 - - . F#5 . . . | G5 . E5 . C5 . E5 . | F#5 . D5 . A4 . D5 . | G5 . D5 . B4 . D5 . | G5 - - - . . . .`,
  },
  // 도박장: 느긋하게 흔들리는 라운지
  casino: {
    bpm: 92, steps: 8, swing: 0.3, lead: "triangle", loud: 0.19, arp: ". . 1 . . . 2 .", bass: "0 . . . 2 . . .", drums: "k . h . k . h h",
    chords: "F Dm Bb C F Dm Bb C Bb F Bb F Gm C F F",
    melody: `. . A4 C5 F5 - C5 A4 | D5 - - . A4 - . . | . . Bb4 D5 F5 - D5 Bb4 | E5 - - . C5 - . . | . . C5 F5 A5 - F5 C5 | F5 - - . D5 - . . | . . F5 D5 Bb4 - D5 F5 | G5 - - . E5 - . .
      | F5 - - D5 Bb4 - D5 - | C5 - - A4 F5 - C5 - | D5 - - F5 Bb5 - F5 - | A5 - - F5 C5 - . . | . . G4 Bb4 D5 - G5 - | E5 - - G5 C5 - E5 - | F5 - - - C5 - A4 - | F5 - - - . . . .`,
  },
  // 대결장과 윷놀이 마당: 다섯 음으로 부르는 밝은 우리 가락
  yard: {
    bpm: 100, steps: 6, lead: "triangle", loud: 0.2, arp: ". . 1 . . 2", bass: "0 . . 2 . .", drums: "k . . s . h",
    chords: "G G C G Em G D G G C G Em C G D G",
    melody: `D5 - - E5 - D5 | B4 - - - - G4 | E5 - - G5 - E5 | D5 - - - . . | B4 - - D5 - E5 | G5 - - E5 - D5 | D5 - - B4 - A4 | G4 - - - . .
      | G5 - - A5 - B5 | G5 - - E5 - G5 | D5 - - B4 - D5 | E5 - - - . . | E5 - - G5 - E5 | D5 - - B4 - G4 | A4 - - B4 - A4 | G4 - - - . .`,
  },
} satisfies Record<string, Tune>;
export type TuneName = keyof typeof TUNES;

/** 화면마다 어울리는 곡. 로그인 화면과 운영실에는 없다. */
export function tuneFor(path: string): TuneName | null {
  const area = path.split("/")[1];
  if (["login", "welcome", "admin"].includes(area!)) return null;
  if (!area) return "plaza";
  if (area === "arcade") return "arcade";
  if (area === "casino") return "casino";
  if (area === "duel" || area === "yut") return "yard";
  return "inside";
}

const KEYS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const QUALITIES: Record<string, readonly number[]> = { "": [0, 4, 7], m: [0, 3, 7] };
/** 음이름을 반음 번호로. A4가 69다. */
export function pitchOf(note: string) {
  const m = /^([A-G])([#b]?)(\d)$/.exec(note);
  if (!m) throw new Error(`모르는 음: ${note}`);
  return KEYS[m[1]!]! + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0) + (Number(m[3]) + 1) * 12;
}
/** 화음의 밑음(0~11)과 쌓인 음 */
export function chordOf(name: string) {
  const m = /^([A-G])([#b]?)(.*)$/.exec(name), tones = m && QUALITIES[m[3]!];
  if (!tones) throw new Error(`모르는 화음: ${name}`);
  return { root: (KEYS[m[1]!]! + (m[2] === "#" ? 1 : m[2] === "b" ? 11 : 0)) % 12, tones };
}
const HZ = (n: number) => 440 * 2 ** ((n - 69) / 12);

export type Part = "lead" | "arp" | "bass" | "drum";
/** 한 칸에 시작하는 소리. length는 칸 수다. */
export interface Beat { part: Part; /** 북은 k, s, h */ drum?: string; hz: number; length: number }

const cells = (s: string) => s.trim().split(/\s+/);
/** 악보를 칸마다의 소리로 편다. */
export function unfold(tune: Tune): Beat[][] {
  const chords = cells(tune.chords), melody = tune.melody.split("|").flatMap(cells), arp = cells(tune.arp), bass = cells(tune.bass), drums = cells(tune.drums);
  return Array.from({ length: chords.length * tune.steps }, (_, i) => {
    const at = i % tune.steps, { root, tones } = chordOf(chords[Math.floor(i / tune.steps)]!), out: Beat[] = [], note = melody[i]!;
    if (note !== "-" && note !== ".") { let length = 1; while (melody[i + length] === "-") length++; out.push({ part: "lead", hz: HZ(pitchOf(note)), length }); }
    if (arp[at] !== ".") out.push({ part: "arp", hz: HZ(60 + (root > 7 ? root - 12 : root) + tones[Number(arp[at])]!), length: 2 });
    if (bass[at] !== ".") { let length = 1; while (bass[at + length] === ".") length++; out.push({ part: "bass", hz: HZ(36 + (root < 4 ? root + 12 : root) + tones[Number(bass[at])]!), length: Math.min(length, 4) }); }
    if (drums[at] !== ".") out.push({ part: "drum", drum: drums[at], hz: 0, length: 1 });
    return out;
  });
}
/** 한 칸의 길이(초) */
export const stepOf = (tune: Tune) => 30 / tune.bpm;
