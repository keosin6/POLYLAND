/** 광장의 화질. 고르지 않으면 이 기기가 한 장면을 그리는 데 걸리는 시간을 재서 정한다. */
export const QUALITIES = ["high", "medium", "low"] as const;
export type Quality = (typeof QUALITIES)[number];
export type QualityChoice = Quality | "auto";
export const QUALITY_NAMES: Readonly<Record<QualityChoice, string>> = { auto: "자동", high: "높음", medium: "보통", low: "낮음" };

/** 들어올 때 높은 화질로 한 장면을 그려 본 시간(ms)으로 고른다. */
export const qualityFor = (frameMs: number): Quality => (frameMs <= 11 ? "high" : frameMs <= 30 ? "medium" : "low");

/**
 * 화면 1px을 몇 칸으로 그릴지. 기기의 실제 픽셀보다 성기게 그리면 늘어나며 흐려지므로 되도록 맞추고, 아주 큰 화면만 전체 칸 수로 막는다.
 * eased는 버거워해서 한 단계 낮춘 것이다.
 */
export function resolutionFor(quality: Quality, device: number, area: number, eased: boolean): number {
  if (quality === "low") return eased ? 0.5 : 0.75;
  const [least, most, cells] = quality === "high" ? [1.5, 2, 5e6] : [1, 1.5, 2.1e6];
  return eased ? Math.min(device, least) : Math.max(Math.min(device, least), Math.min(device, most, Math.sqrt(cells / area)));
}

const SLOW_MS = 26, WINDOW_MS = 1500, REST_MS = 1200;
/**
 * 걷는 동안 버거워하면 알린다. 잠깐 멈칫한 한 장면에 흔들리지 않게 1.5초 동안의 가운데 값을 본다.
 * 화질을 바꾼 직후와 창을 보고 있지 않을 때는 재지 않는다.
 */
export function createPace() {
  let gaps: number[] = [], total = 0, rest = REST_MS;
  const reset = () => { gaps = []; total = 0; rest = REST_MS; };
  return {
    reset,
    /** 앞 장면과의 간격을 넣으면, 느릴 때 true를 돌려준다. */
    slow(gap: number): boolean {
      if (rest > 0) { rest -= gap; return false; }
      gaps.push(gap);
      total += gap;
      if (total < WINDOW_MS || gaps.length < 5) return false;
      const middle = gaps.sort((a, b) => a - b)[Math.floor(gaps.length / 2)]!;
      gaps = []; total = 0;
      return middle > SLOW_MS;
    },
  };
}

/** 고주사율 화면에서도 60~75번이면 충분하다. 다른 창을 보고 있으면 30번으로 줄여 그 프로그램에 자리를 내준다. */
export const tooSoon = (gap: number, focused: boolean) => gap < (focused ? 12.3 : 31);

const CHOICE_KEY = "polyland:quality", FOUND_KEY = "polyland:quality-found";
const read = (store: () => Storage, key: string) => { try { return store().getItem(key); } catch { return null; } };
const write = (store: () => Storage, key: string, value: string) => { try { store().setItem(key, value); } catch { /* 저장이 막혀 있으면 이번에만 쓴다. */ } };
const asQuality = (value: string | null) => QUALITIES.find((q) => q === value);
export const loadChoice = (): QualityChoice => asQuality(read(() => localStorage, CHOICE_KEY)) ?? "auto";
export const saveChoice = (choice: QualityChoice) => write(() => localStorage, CHOICE_KEY, choice);
/** 자동으로 찾은 화질. 창을 닫을 때까지 기억해, 게임을 하고 돌아올 때마다 다시 재지 않는다. */
export const loadFound = () => asQuality(read(() => sessionStorage, FOUND_KEY));
export const saveFound = (quality: Quality) => write(() => sessionStorage, FOUND_KEY, quality);

/** 그래픽 카드 없이 CPU로 그리고 있는지. 브라우저의 그래픽 가속이 꺼져 있으면 이렇게 된다. */
export const isSoftware = (device: string) => /swiftshader|llvmpipe|softpipe|basic render|software/i.test(device);
