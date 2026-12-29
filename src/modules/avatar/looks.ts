import { face } from "./body";
import type { Rarity } from "./catalog";
import type { Rgb } from "./shading";
import type { Brush, DrawnPart } from "./sprite";

/**
 * 얼굴. 눈 모양, 눈동자 색, 입, 화장을 골라 한 가지 인상을 만든다. 좌표는 32x40 점 단위다.
 *
 * 눈은 세 칸(바깥 끝, 바깥, 안쪽)에 네 줄(13~16)짜리 글자 그림으로 적는다. 반대쪽 눈은 뒤집어 그린다.
 * L 속눈썹, W 흰자, D/M/B 눈동자의 어두운 색/본색/밝은 색, H 하이라이트, s 살 그늘, P 눈화장, 점(.)은 비움
 */
const EYES = {
  /** 동그랗고 큰 눈 */
  round: [".LL", "LWD", ".WM", ".WB"],
  /** 눈꼬리가 처진 순한 눈 */
  puppy: ["..L", ".LD", "LWM", ".WB"],
  /** 눈꼬리가 올라간 고양이 눈 */
  cat: ["L..", "LLL", ".WM", "..B"],
  /** 물기 어린 반짝이는 눈 */
  dewy: [".LL", "LHD", ".WH", ".WB"],
  /** 눈동자가 눈을 가득 채운 인형 눈 */
  doll: [".LL", "LDD", ".HM", ".MB"],
  /** 검은콩처럼 까만 눈 */
  bean: ["...", ".LL", ".HL", ".LL"],
  /** 점으로 찍은 눈 */
  dot: ["...", "...", "..L", "..L"],
  /** 반쯤 내려온 눈꺼풀 */
  half: ["...", "sss", "LLL", ".WM"],
  /** 가늘고 긴 눈 */
  fox: ["L..", ".LL", ".sD", "..."],
  /** 매서운 눈매 */
  keen: ["L..", ".LL", ".WD", ".s."],
  /** 활처럼 휘어 웃는 눈 */
  smile: ["...", ".LL", "L..", "..."],
  /** 꼭 감은 눈 */
  shut: ["...", "...", ".LL", "L.."],
  /** 질끈 감은 눈 */
  squeeze: ["...", "LL.", "..L", "LL."],
  /** 긴 속눈썹 */
  lashes: ["L.L", "LLL", "LWM", ".WB"],
  /** 아래로 내리깐 눈 */
  down: ["...", ".PP", "LLL", "L.s"],
  /** 놀라서 커진 눈 */
  shock: [".LL", "LWW", "LWD", ".WW"],
  /** 옆을 흘기는 눈 */
  glance: ["...", "LLL", ".MW", ".BW"],
  /** 흰자까지 물든 신비한 눈 */
  mystic: [".LL", "LMD", ".BM", ".HB"],
  /** 세로로 갈라진 눈동자 */
  slit: ["L.L", ".LL", ".ML", ".BL"],
  /** 별이 박힌 눈동자 */
  spark: [".LL", "LDM", ".MH", ".DM"],
  /** 눈물점 어울리는 졸린 눈 */
  dreamy: ["...", ".LL", "LsM", ".WB"],
  /** 엑스 표 눈 */
  cross: ["...", "L.L", ".L.", "L.L"],
  /** 색 그늘이 깔린 화려한 눈 */
  glam: ["PPL", "LLL", ".WM", ".WB"],
  /** 눈동자에 고리가 있는 눈 */
  ring: [".LL", "LWM", ".WL", ".WM"],
} as const satisfies Record<string, readonly [string, string, string, string]>;
type EyeShape = keyof typeof EYES;

/** 눈동자 색: 어두운 색, 본색, 밝은 색 */
const IRIS = {
  own: null, ink: ["#1c1822", "#3c3440", "#8c7c88"], brown: ["#3c2018", "#7c4828", "#c88c54"], hazel: ["#5c3c18", "#a0702c", "#e8c068"], amber: ["#8c4c10", "#e09820", "#ffdc78"], honey: ["#a06818", "#f0b83c", "#fff0a0"], red: ["#6c1020", "#d8303c", "#ff9484"], rose: ["#8c2850", "#e8608c", "#ffb8cc"], pink: ["#a83c78", "#f48cb8", "#ffd4e8"], violet: ["#44247c", "#8c58d0", "#ccaaf8"], lilac: ["#6c54a8", "#a894e4", "#e0d4ff"], blue: ["#1c3478", "#3c74d8", "#94ccff"], sky: ["#2c70a8", "#58b8f0", "#c0ecff"], ice: ["#5c90b0", "#a8dcf0", "#ecfcff"], teal: ["#145460", "#2ca0a0", "#90e8d8"], green: ["#1c5034", "#3c9c5c", "#a0e49c"], mint: ["#2c8068", "#68d0a8", "#d0fce0"], lime: ["#507818", "#a0cc38", "#ecf8a0"], silver: ["#5c6070", "#a0a8b8", "#e8f0f8"], gold: ["#a07010", "#f8cc40", "#fff8c0"],
} as const satisfies Record<string, readonly [string, string, string] | null>;
type Iris = keyof typeof IRIS;

const wide = (b: Brush) => b.facing === "front", dot = (b: Brush, c: string | Rgb, x: number, y: number, w = 1, h = 1) => b.dot("head", c, x, y, w, h);
type Bit = (b: Brush, x: number) => void;
/** 입. x는 두 칸짜리 입의 왼쪽 칸이고, 옆모습에서는 한 칸만 보인다. 줄 17과 18만 쓴다. */
const MOUTHS = {
  none: () => {}, plain: (b, x) => dot(b, "#a4473f", x, 17, wide(b) ? 2 : 1), small: (b, x) => dot(b, "#b8584c", x, 17),
  smile: (b, x) => { if (wide(b)) { dot(b, "#a4473f", x - 1, 17); dot(b, "#a4473f", x + 2, 17); } dot(b, "#a4473f", x, 18, wide(b) ? 2 : 1); },
  open: (b, x) => { dot(b, "#7c2430", x, 17, wide(b) ? 2 : 1); dot(b, "#f08088", x, 18, wide(b) ? 2 : 1); },
  grin: (b, x) => { dot(b, "#fffaf0", x, 17, wide(b) ? 2 : 1); if (wide(b)) { dot(b, "#7c2c30", x - 1, 17); dot(b, "#7c2c30", x + 2, 17); } dot(b, "#7c2c30", x, 18, wide(b) ? 2 : 1); },
  cat: (b, x) => { if (wide(b)) { dot(b, "#7c3438", x - 1, 17); dot(b, "#7c3438", x + 2, 17); } dot(b, "#7c3438", x, 17, 1); dot(b, "#f0a0a0", x, 18, wide(b) ? 2 : 1); },
  smirk: (b, x) => { dot(b, "#8c3c3c", x, 18, wide(b) ? 2 : 1); if (wide(b)) dot(b, "#8c3c3c", x + 2, 17); },
  frown: (b, x) => { dot(b, "#8c3c3c", x, 17, wide(b) ? 2 : 1); if (wide(b)) { dot(b, "#8c3c3c", x - 1, 18); dot(b, "#8c3c3c", x + 2, 18); } },
  fang: (b, x) => { dot(b, "#7c2438", x, 17, wide(b) ? 2 : 1); dot(b, "#fffaf0", wide(b) ? x + 1 : x, 18); },
  tongue: (b, x) => { dot(b, "#7c2c38", x, 17, wide(b) ? 2 : 1); dot(b, "#f47c88", wide(b) ? x + 1 : x, 18); },
  oh: (b, x) => { dot(b, "#7c2c38", x, 17, 1, 2); },
  pout: (b, x) => { dot(b, "#e07078", x, 17, wide(b) ? 2 : 1); dot(b, "#f0a0a0", x, 18, 1); },
  red: (b, x) => { dot(b, "#c02038", x, 17, wide(b) ? 2 : 1); dot(b, "#e85060", x, 18, wide(b) ? 2 : 1); },
  coral: (b, x) => { dot(b, "#e8705c", x, 17, wide(b) ? 2 : 1); dot(b, "#ffac94", x, 18, wide(b) ? 2 : 1); },
  berry: (b, x) => { dot(b, "#8c2858", x, 17, wide(b) ? 2 : 1); dot(b, "#c05888", x, 18, wide(b) ? 2 : 1); },
  dark: (b, x) => { dot(b, "#38202c", x, 17, wide(b) ? 2 : 1); dot(b, "#5c3444", x, 18, wide(b) ? 2 : 1); },
  flat: (b, x) => dot(b, b.colors.skin[4], x, 18, wide(b) ? 2 : 1),
} as const satisfies Record<string, Bit>;

/** 좌우 볼의 칸. 옆모습에서는 보이는 쪽 한 칸이다. */
const sides = (b: Brush, front: readonly number[], side: readonly number[], color: string, y: number) => { for (const x of wide(b) ? front : side) dot(b, color, x, y); };
const EXTRAS = {
  blush: (b) => sides(b, [12, 13, 18, 19], [17], "#f09484", 17), rosy: (b) => { sides(b, [12, 13, 18, 19], [17], "#f07888", 17); sides(b, [12, 19], [17], "#f49c9c", 16); },
  peach: (b) => sides(b, [12, 13, 18, 19], [17], "#ffb488", 17), plum: (b) => sides(b, [12, 13, 18, 19], [17], "#d880b4", 17),
  freckles: (b) => { sides(b, [12, 19], [16], "#c87c54", 16); sides(b, [13, 18], [17], "#c87c54", 17); },
  mole: (b) => sides(b, [18], [18], "#4c2c28", 17), lipMole: (b) => sides(b, [18], [18], "#4c2c28", 18), tearMole: (b) => sides(b, [19], [17], "#4c2c28", 16),
  bandaid: (b) => { if (wide(b)) dot(b, "#f4d0a0", 18, 17, 2); else dot(b, "#f4d0a0", 16, 17, 2); }, bandNose: (b) => dot(b, "#f4d0a0", wide(b) ? 15 : 19, 16, wide(b) ? 2 : 1),
  hearts: (b) => { sides(b, [12, 19], [17], "#f0507c", 16); sides(b, [13, 18], [17], "#f0507c", 17); }, stars: (b) => { sides(b, [12, 19], [17], "#ffd850", 16); sides(b, [13, 18], [16], "#fff4b0", 17); },
  tear: (b) => { sides(b, [18], [18], "#8cd0f8", 17); sides(b, [18], [18], "#dcf6ff", 18); }, tears: (b) => { sides(b, [13, 18], [18], "#8cd0f8", 17); sides(b, [13, 18], [18], "#dcf6ff", 18); },
  scar: (b) => { sides(b, [19], [17], "#a85848", 16); sides(b, [18], [16], "#a85848", 17); }, eyeScar: (b) => { sides(b, [18], [18], "#a85848", 12); sides(b, [18], [18], "#a85848", 17); },
  warpaint: (b) => { sides(b, [12, 13, 18, 19], [16, 17], "#c83c34", 17); }, whitePaint: (b) => { sides(b, [12, 19], [17], "#fff8ec", 16); sides(b, [12, 13, 18, 19], [16, 17], "#fff8ec", 17); },
  whiskers: (b) => { sides(b, [12, 19], [16], "#5c3c38", 15); sides(b, [12, 19], [16], "#5c3c38", 17); dot(b, "#e88088", wide(b) ? 15 : 19, 16, wide(b) ? 2 : 1); },
  stubble: (b) => { for (const x of wide(b) ? [13, 14, 17, 18] : [16, 17]) dot(b, b.colors.skin[3], x, x % 2 ? 18 : 17); }, moustache: (b) => dot(b, "#4c342c", wide(b) ? 14 : 18, 17, wide(b) ? 4 : 2),
  goatee: (b) => dot(b, "#4c342c", wide(b) ? 15 : 18, 18, wide(b) ? 2 : 1),
  gems: (b) => { sides(b, [13, 18], [17], "#a0f0ff", 17); sides(b, [12, 19], [16], "#ffffff", 16); }, goldTears: (b) => { sides(b, [13, 18], [18], "#f8d050", 17); sides(b, [13, 18], [18], "#fff0a0", 18); },
  brows: (b) => sides(b, [13, 14, 17, 18], [18, 19], "#4c342c", 12), bindi: (b) => dot(b, "#d83c48", wide(b) ? 15 : 19, 12, wide(b) ? 2 : 1), moonMark: (b) => dot(b, "#ffe68c", wide(b) ? 15 : 19, 12, wide(b) ? 2 : 1),
  sleepDrop: (b) => { sides(b, [17], [19], "#b8e8ff", 18); }, soot: (b) => { sides(b, [13], [17], "#5c4840", 17); sides(b, [19], [16], "#5c4840", 16); dot(b, "#5c4840", wide(b) ? 16 : 19, 16); },
} as const satisfies Record<string, (b: Brush) => void>;
type Extra = keyof typeof EXTRAS;

interface Look { eye: EyeShape; /** 오른쪽 눈만 다를 때 */ other?: EyeShape; iris?: Iris; otherIris?: Iris; mouth?: keyof typeof MOUTHS; extra?: readonly Extra[]; /** 눈화장 색 */ shade?: string; lash?: string; white?: string }
export const look = (id: string, { eye, other = eye, iris = "own", otherIris = iris, mouth = "none", extra = [], shade = "#e8a0b0", lash = "#1d141c", white = "#fbf6ea" }: Look): DrawnPart => face(id, (b, out, inner, right) => {
  const [dark, mid, light] = IRIS[right ? otherIris : iris] ?? [b.colors.eyes[4], b.colors.eyes[3], b.colors.eyes[1]], colors: Record<string, string | Rgb> = { L: lash, W: white, D: dark!, M: mid!, B: light!, H: "#ffffff", s: b.colors.skin[3], P: shade };
  const cols = [out + Math.sign(out - inner), out, inner];
  EYES[right ? other : eye].forEach((row, j) => [...row].forEach((k, i) => { if (k !== "." && (i || wide(b))) dot(b, colors[k]!, cols[i]!, 13 + j); }));
}, (b, x) => { for (const e of extra) (EXTRAS[e] as (b: Brush) => void)(b); (MOUTHS[mouth] as Bit)(b, x); });

export interface FaceLook { part: DrawnPart; name: string; rarity: Rarity; price: number | null; kind: FaceKind }
export const FACE_KINDS = [["soft", "순한 인상"], ["cool", "또렷한 인상"], ["happy", "웃는 얼굴"], ["mood", "재미있는 표정"], ["makeup", "화장한 얼굴"], ["mystic", "신비한 눈"]] as const;
export type FaceKind = (typeof FACE_KINDS)[number][0];
type Row = readonly [id: string, name: string, tier: 1 | 2 | 3 | "uncommon" | "rare" | "epic", look: Look];
const TIERS: Readonly<Record<string, readonly [Rarity, number | null]>> = { 1: ["common", 120], 2: ["uncommon", 240], 3: ["rare", 420], uncommon: ["uncommon", null], rare: ["rare", null], epic: ["epic", null] };
const group = (kind: FaceKind, rows: readonly Row[]): FaceLook[] => rows.map(([id, name, tier, l]) => ({ part: look(`face.${id}`, l), name, rarity: TIERS[tier]![0], price: TIERS[tier]![1], kind }));

const SPECIAL: FaceLook[] = [
  ...group("mystic", [
    ["cosmos-eyes", "우주를 담은 눈", "epic", { eye: "spark", iris: "violet", mouth: "small", extra: ["stars"], lash: "#2c1c54" }],
    ["dragon-eyes", "용의 눈", "epic", { eye: "slit", iris: "gold", mouth: "fang", extra: ["warpaint"], lash: "#5c1c10" }],
    ["frozen-eyes", "얼어붙은 눈", "epic", { eye: "mystic", iris: "ice", mouth: "flat", extra: ["gems"], lash: "#4c74a0" }],
    ["fairy-tears", "보석 눈물", "rare", { eye: "dewy", iris: "mint", mouth: "pout", extra: ["gems", "tear"] }],
    ["blood-moon", "붉은 달의 눈", "rare", { eye: "mystic", iris: "red", mouth: "fang", extra: ["moonMark"], lash: "#3c0c18" }],
    ["golden-oracle", "금빛 예언자", "rare", { eye: "shut", mouth: "small", extra: ["goldTears", "moonMark"], lash: "#a87418" }],
    ["heterochrome-star", "낮별과 밤별", "rare", { eye: "spark", iris: "gold", otherIris: "blue", mouth: "cat", extra: ["blush"] }],
  ]),
  ...group("makeup", [
    ["peacock-makeup", "공작 눈화장", "epic", { eye: "glam", iris: "teal", shade: "#30c8a8", mouth: "berry", extra: ["plum"], lash: "#183c64" }],
    ["stage-makeup", "무대 위 별 화장", "rare", { eye: "lashes", iris: "rose", mouth: "coral", extra: ["stars"] }],
    ["masquerade-makeup", "가면무도회 화장", "rare", { eye: "glam", iris: "red", shade: "#5c2c8c", mouth: "red", extra: ["tearMole"] }],
    ["candy-makeup", "사탕 화장", "uncommon", { eye: "doll", iris: "pink", mouth: "pout", extra: ["hearts"] }],
  ]),
  ...group("mood", [
    ["ghost-story", "귀신을 본 얼굴", "uncommon", { eye: "shock", iris: "silver", mouth: "oh", extra: ["tears"] }],
    ["mischief", "꿍꿍이 있는 얼굴", "uncommon", { eye: "fox", other: "keen", iris: "lime", mouth: "grin" }],
    ["cat-face", "고양이 분장", "uncommon", { eye: "slit", iris: "lime", mouth: "none", extra: ["whiskers"] }],
  ]),
];
export const LOOKS: readonly FaceLook[] = [
  ...group("soft", [
    ["round-own", "동그란 눈", 1, { eye: "round", mouth: "small" }], ["puppy-brown", "강아지 눈매", 1, { eye: "puppy", iris: "brown", mouth: "small" }], ["puppy-blush", "발그레한 강아지", 2, { eye: "puppy", iris: "hazel", mouth: "smile", extra: ["blush"] }],
    ["bean", "까만 콩 눈", 1, { eye: "bean", mouth: "small" }], ["bean-blush", "콩 눈과 복숭아 볼", 1, { eye: "bean", mouth: "smile", extra: ["peach"] }], ["dot", "점 눈", 1, { eye: "dot" }], ["dot-blush", "점 눈과 발그레한 볼", 1, { eye: "dot", mouth: "small", extra: ["rosy"] }], ["dot-cat", "점 눈 고양이 입", 2, { eye: "dot", mouth: "cat", extra: ["blush"] }],
    ["dewy-blue", "맑은 호수 눈", 2, { eye: "dewy", iris: "blue", mouth: "small" }], ["dewy-brown", "촉촉한 밤색 눈", 1, { eye: "dewy", iris: "brown", mouth: "pout" }], ["dewy-green", "새싹 같은 눈", 2, { eye: "dewy", iris: "green", mouth: "smile", extra: ["freckles"] }], ["dewy-rose", "장미 물든 눈", 2, { eye: "dewy", iris: "rose", mouth: "pout", extra: ["blush"] }],
    ["doll-violet", "제비꽃 인형 눈", 2, { eye: "doll", iris: "violet", mouth: "small", extra: ["rosy"] }], ["doll-sky", "하늘 인형 눈", 2, { eye: "doll", iris: "sky", mouth: "pout" }], ["doll-brown", "초콜릿 인형 눈", 1, { eye: "doll", iris: "brown", mouth: "smile", extra: ["blush"] }],
    ["dreamy-lilac", "몽롱한 라일락", 2, { eye: "dreamy", iris: "lilac", mouth: "small" }], ["dreamy-mole", "눈물점과 나른한 눈", 2, { eye: "dreamy", iris: "brown", mouth: "plain", extra: ["tearMole"] }], ["freckle-amber", "주근깨 호박 눈", 1, { eye: "round", iris: "amber", mouth: "smile", extra: ["freckles"] }], ["shy-down", "수줍게 내리깐 눈", 1, { eye: "down", shade: "#e8b89c", mouth: "small", extra: ["rosy"] }], ["mint-round", "박하 눈동자", 1, { eye: "round", iris: "mint", mouth: "plain", extra: ["peach"] }],
  ]),
  ...group("cool", [
    ["cat-green", "초록 고양이 눈", 1, { eye: "cat", iris: "green", mouth: "plain" }], ["cat-amber", "호박 고양이 눈", 1, { eye: "cat", iris: "amber", mouth: "smirk" }], ["cat-mole", "입가에 점 찍은 고양이 눈", 2, { eye: "cat", iris: "blue", mouth: "red", extra: ["lipMole"] }], ["cat-violet", "보랏빛 고양이 눈", 2, { eye: "cat", iris: "violet", mouth: "small", extra: ["plum"] }],
    ["fox-own", "여우 눈매", 1, { eye: "fox", mouth: "smirk" }], ["fox-red", "붉은 여우 눈매", 2, { eye: "fox", iris: "red", mouth: "fang", lash: "#5c1420" }], ["keen-ink", "먹빛 매서운 눈", 1, { eye: "keen", iris: "ink", mouth: "flat" }], ["keen-ice", "얼음장 눈매", 2, { eye: "keen", iris: "ice", mouth: "plain" }], ["keen-scar", "눈가의 흉터", 2, { eye: "keen", iris: "hazel", mouth: "flat", extra: ["eyeScar"] }], ["keen-brows", "짙은 눈썹", 1, { eye: "keen", iris: "brown", mouth: "plain", extra: ["brows"] }],
    ["half-own", "시큰둥한 눈", 1, { eye: "half", mouth: "flat" }], ["half-silver", "은빛 무심한 눈", 2, { eye: "half", iris: "silver", mouth: "plain" }], ["half-gold", "금빛 나른한 눈", 2, { eye: "half", iris: "gold", mouth: "smirk", extra: ["mole"] }],
    ["glance-blue", "곁눈질", 1, { eye: "glance", iris: "blue", mouth: "smirk" }], ["glance-red", "의심하는 곁눈질", 1, { eye: "glance", iris: "red", mouth: "frown" }], ["stubble", "까칠한 수염", 1, { eye: "keen", iris: "blue", mouth: "plain", extra: ["stubble"] }], ["moustache", "콧수염 신사", 2, { eye: "round", iris: "brown", extra: ["moustache", "brows"] }], ["goatee", "턱수염 난 얼굴", 2, { eye: "half", iris: "green", mouth: "plain", extra: ["goatee", "brows"] }], ["cheek-scar", "뺨의 흉터", 1, { eye: "cat", iris: "ink", mouth: "smirk", extra: ["scar"] }], ["warpaint", "전사의 붉은 칠", 2, { eye: "keen", iris: "amber", mouth: "flat", extra: ["warpaint"] }],
  ]),
  ...group("happy", [
    ["arc-open", "함박웃음", 1, { eye: "smile", mouth: "open" }], ["arc-blush", "볼 빨간 눈웃음", 1, { eye: "smile", mouth: "smile", extra: ["rosy"] }], ["arc-cat", "고양이 입 눈웃음", 1, { eye: "smile", mouth: "cat" }], ["arc-freckles", "주근깨 눈웃음", 1, { eye: "smile", mouth: "grin", extra: ["freckles"] }], ["arc-tear", "눈물 나게 웃긴 얼굴", 2, { eye: "smile", mouth: "open", extra: ["tears"] }],
    ["grin-own", "씩 웃는 얼굴", 1, { eye: "round", mouth: "grin" }], ["grin-amber", "장난기 가득한 웃음", 2, { eye: "cat", iris: "honey", mouth: "grin", extra: ["bandNose"] }], ["open-sky", "반가운 얼굴", 1, { eye: "dewy", iris: "sky", mouth: "open", extra: ["peach"] }], ["fang-smile", "덧니 웃음", 1, { eye: "round", iris: "red", mouth: "fang", extra: ["blush"] }], ["fang-cat", "아기 호랑이 웃음", 2, { eye: "slit", iris: "amber", mouth: "fang", extra: ["blush"] }],
    ["wink-pink", "분홍 윙크", 1, { eye: "dewy", other: "smile", iris: "pink", mouth: "smile", extra: ["blush"] }], ["wink-tongue", "혀 내민 윙크", 2, { eye: "round", other: "smile", iris: "green", mouth: "tongue" }], ["wink-heart", "하트 볼 윙크", 2, { eye: "dewy", other: "smile", iris: "rose", mouth: "open", extra: ["hearts"] }], ["wink-cool", "능청스러운 윙크", 1, { eye: "keen", other: "shut", iris: "teal", mouth: "smirk" }], ["sparkle-happy", "기대에 찬 눈", 2, { eye: "spark", iris: "honey", mouth: "open", extra: ["blush"] }], ["squeeze-happy", "꺄르르", 2, { eye: "squeeze", mouth: "open", extra: ["rosy"] }],
  ]),
  ...group("mood", [
    ["shut-calm", "명상하는 얼굴", 1, { eye: "shut" }], ["shut-snooze", "쿨쿨", 1, { eye: "shut", mouth: "oh", extra: ["sleepDrop"] }], ["shut-hum", "콧노래", 1, { eye: "shut", mouth: "cat", extra: ["peach"] }], ["squeeze-ouch", "아야!", 1, { eye: "squeeze", mouth: "frown", extra: ["tear"] }], ["cross-out", "녹초가 된 얼굴", 1, { eye: "cross", mouth: "flat" }], ["cross-tongue", "뻗어 버린 얼굴", 2, { eye: "cross", mouth: "tongue", extra: ["bandaid"] }],
    ["shock-own", "깜짝 놀란 얼굴", 1, { eye: "shock", mouth: "oh" }], ["shock-grin", "딱 걸린 얼굴", 1, { eye: "shock", iris: "brown", mouth: "grin" }], ["sulk", "토라진 얼굴", 1, { eye: "half", iris: "hazel", mouth: "pout", extra: ["rosy"] }], ["frown-puppy", "울먹이는 강아지", 1, { eye: "puppy", iris: "blue", mouth: "frown", extra: ["tear"] }], ["cry", "펑펑 우는 얼굴", 2, { eye: "shut", mouth: "open", extra: ["tears"] }], ["angry-brows", "잔뜩 화난 얼굴", 1, { eye: "keen", iris: "red", mouth: "frown", extra: ["brows"] }],
    ["bandaid-boy", "반창고 붙인 개구쟁이", 1, { eye: "round", iris: "brown", mouth: "grin", extra: ["bandaid"] }], ["nose-band", "콧등에 반창고", 1, { eye: "puppy", iris: "green", mouth: "plain", extra: ["bandNose"] }], ["soot-face", "재투성이 얼굴", 1, { eye: "round", iris: "blue", mouth: "smile", extra: ["soot"] }], ["one-eye-shut", "졸음과 싸우는 중", 1, { eye: "half", other: "shut", iris: "brown", mouth: "flat" }], ["dumbfounded", "어이없는 얼굴", 1, { eye: "dot", mouth: "flat", extra: ["brows"] }], ["whisker-doodle", "수염 낙서", 2, { eye: "bean", extra: ["whiskers"] }],
  ]),
  ...group("makeup", [
    ["glam-rose", "장밋빛 눈화장", 2, { eye: "glam", iris: "brown", shade: "#e87c94", mouth: "coral" }], ["glam-violet", "보랏빛 눈화장", 2, { eye: "glam", iris: "violet", shade: "#a878d8", mouth: "berry" }], ["glam-gold", "금가루 눈화장", 3, { eye: "glam", iris: "hazel", shade: "#f0c050", mouth: "red", extra: ["peach"] }], ["glam-sky", "하늘빛 눈화장", 2, { eye: "glam", iris: "blue", shade: "#78bcf0", mouth: "pout" }], ["smoky", "연기 같은 눈화장", 2, { eye: "glam", iris: "silver", shade: "#4c4054", mouth: "dark" }],
    ["lashes-red", "붉은 입술과 긴 속눈썹", 2, { eye: "lashes", iris: "green", mouth: "red" }], ["lashes-pink", "분홍 볼과 긴 속눈썹", 2, { eye: "lashes", iris: "pink", mouth: "pout", extra: ["blush"] }], ["lashes-mole", "고전 영화의 주인공", 3, { eye: "lashes", iris: "blue", mouth: "red", extra: ["mole"] }], ["down-gold", "금빛 눈두덩", 2, { eye: "down", shade: "#e8c058", mouth: "berry" }], ["down-teal", "청록 눈두덩", 2, { eye: "down", shade: "#48b0b0", mouth: "coral", extra: ["peach"] }], ["down-mole", "우수에 찬 얼굴", 2, { eye: "down", shade: "#a08cc0", mouth: "plain", extra: ["tearMole"] }],
    ["bride-dots", "연지 곤지", 3, { eye: "dewy", iris: "ink", mouth: "red", extra: ["warpaint", "bindi"] }], ["heart-cheeks", "하트 스티커", 2, { eye: "round", iris: "pink", mouth: "smile", extra: ["hearts"] }], ["star-cheeks", "별 스티커", 2, { eye: "doll", iris: "blue", mouth: "open", extra: ["stars"] }], ["gem-cheeks", "보석 스티커", 3, { eye: "lashes", iris: "lilac", mouth: "coral", extra: ["gems"] }], ["white-paint", "하얀 물감 칠", 2, { eye: "cat", iris: "teal", mouth: "plain", extra: ["whitePaint"] }], ["peach-makeup", "복숭아 화장", 1, { eye: "dewy", iris: "hazel", mouth: "coral", extra: ["peach"] }], ["dark-lips", "검은 입술", 2, { eye: "cat", iris: "red", mouth: "dark", extra: ["tearMole"] }],
  ]),
  ...group("mystic", [
    ["mystic-violet", "자수정 눈", 3, { eye: "mystic", iris: "violet", mouth: "small", lash: "#2c1848" }], ["mystic-gold", "황금 눈", 3, { eye: "mystic", iris: "gold", mouth: "plain", lash: "#5c3808" }], ["mystic-teal", "깊은 바다 눈", 3, { eye: "mystic", iris: "teal", mouth: "small", lash: "#0c3040" }], ["spark-pink", "반짝이는 분홍 별 눈", 3, { eye: "spark", iris: "pink", mouth: "pout", extra: ["blush"] }], ["spark-blue", "반짝이는 푸른 별 눈", 3, { eye: "spark", iris: "blue", mouth: "smile" }],
    ["slit-green", "뱀의 눈", 2, { eye: "slit", iris: "green", mouth: "smirk" }], ["slit-violet", "밤 고양이의 눈", 2, { eye: "slit", iris: "lilac", mouth: "cat" }], ["ring-red", "고리 눈동자", 2, { eye: "ring", iris: "red", mouth: "flat" }], ["ring-mint", "물결 눈동자", 2, { eye: "ring", iris: "mint", mouth: "small" }], ["odd-green-violet", "초록과 보라 짝눈", 3, { eye: "round", iris: "green", otherIris: "violet", mouth: "small" }], ["odd-red-ice", "불과 얼음 짝눈", 3, { eye: "cat", iris: "red", otherIris: "ice", mouth: "smirk" }], ["odd-pink-sky", "솜사탕 짝눈", 3, { eye: "dewy", iris: "pink", otherIris: "sky", mouth: "smile", extra: ["blush"] }], ["white-lashes", "눈꽃 속눈썹", 3, { eye: "lashes", iris: "sky", mouth: "pout", lash: "#dcecf8" }], ["red-lashes", "단풍 속눈썹", 2, { eye: "round", iris: "amber", mouth: "small", lash: "#a83820" }], ["moon-mark", "이마의 초승달", 3, { eye: "dreamy", iris: "blue", mouth: "small", extra: ["moonMark"] }],
  ]),
  ...SPECIAL,
];
export const BOXED_LOOKS = SPECIAL.map((l) => l.part.id);
