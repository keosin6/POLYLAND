import type { Room } from "./rooms";

/** 안에서 하는 놀이의 건물 셋: 오락실, 도박장, 대결장. 낚시, 두더지 잡기, 윷놀이처럼 바깥이 어울리는 놀이는 광장에 남는다. */
export interface Station { id: string; x: number; z: number; w: number; d: number; /** 이름표 높이 */ tag: number }
/** 살피려고 서는 자리 */
export const beforeStation = ({ x, z, d }: Station) => [x, z + d / 2 + 0.95] as const;

const DOOR_SIDES = [-4.1, 4.1].map((x) => ({ x, z: 4.9, w: 1.1, d: 0.9 }));
const parlor = (id: string, title: string, half: number, outside: Room["outside"], stations: readonly Station[], extra: Room["obstacles"] = []): Room => ({
  id, title, floor: { x0: -half + 1, x1: half - 1, z0: -6.6, z1: 5.7 }, start: { x: 0, z: 2.4 }, exit: [0, 5.3], outside,
  obstacles: [...stations.map(({ x, z, w, d }) => ({ x, z, w: w + 0.4, d: d + 0.4 })), ...extra, ...DOOR_SIDES],
});

// ---- 오락실 ----
const cabinet = (id: string, x: number, z: number): Station => ({ id, x, z, w: 1.5, d: 1.2, tag: 3.25 });
/** 바깥 놀이를 알리는 게시판. 오락실과 도박장에 하나씩 있다. */
export const YARD = "yard";
export const ARCADE_HALF = 15.5;
/** 가운데의 큰 기계가 첫 번째다. 벽 쪽 줄과 바깥 줄은 어긋나게 놓는다. */
export const CABINETS: readonly Station[] = [
  { id: "block-stack", x: 0, z: -5.2, w: 2, d: 1.6, tag: 4.5 },
  cabinet("2048", -4.2, -5.6), cabinet("bubble-shooter", 4.2, -5.6), cabinet("gomoku", -7.4, -5.6), cabinet("tic-tac-toe", 7.4, -5.6), cabinet("reaction", -10.6, -5.6), cabinet("typing", 10.6, -5.6),
  cabinet("sudoku", -5.8, 1), cabinet("solitaire", 5.8, 1), cabinet("memory-cards", -9, 1), cabinet("number-guess", 9, 1),
];
export const ARCADE_YARD: Station = { id: YARD, x: 13.2, z: -6, w: 2, d: 0.8, tag: 3.1 };
/** 바깥에서만 하는 게임 */
export const OUTDOOR_GAMES = ["fishing", "minesweeper", "whack-a-mole", "snake", "endless-run"] as const;

// ---- 도박장 ----
export const CASINO_HALF = 18.5;
export const CASINO_STATIONS: readonly Station[] = [
  { id: "roulette", x: 0, z: -5, w: 4.2, d: 2, tag: 5.1 },
  { id: "slots", x: -5.2, z: -5.6, w: 3.3, d: 1.2, tag: 3.2 }, { id: "blackjack", x: 5.4, z: -5, w: 3.2, d: 1.5, tag: 3.1 },
  { id: "dice", x: -10, z: -5, w: 3, d: 1.5, tag: 3.1 }, { id: "plinko", x: 9.9, z: -5.8, w: 2.6, d: 1, tag: 4.2 },
  { id: "chests", x: -14.6, z: -5.4, w: 3, d: 1.4, tag: 2.8 }, { id: "hilo", x: 14.4, z: -5.2, w: 3, d: 1.4, tag: 3.1 },
  { id: "seotda", x: -7, z: 0.9, w: 4, d: 1.9, tag: 1.9 }, { id: "poker", x: 7, z: 0.9, w: 4, d: 1.9, tag: 1.9 }, { id: "seotda3", x: -12.8, z: 0.9, w: 4, d: 1.9, tag: 1.9 },
  { id: YARD, x: 12.8, z: 0.6, w: 2, d: 0.8, tag: 2.7 },
];
/** 놀이대 뒤에 선 딜러 */
export const DEALERS = { roulette: [2.55, -5.6], blackjack: [5.4, -6.2], dice: [-10, -6.2], hilo: [14.4, -6.3] } as const;

// ---- 대결장 ----
export const DUEL_HALF = 15.5;
const board = (id: string, x: number): Station => ({ id, x, z: -4.4, w: 4, d: 1.7, tag: 1.95 });
export const DUEL_TABLES: readonly Station[] = [board("chess", 0), board("janggi", -5.6), board("omok", 5.6), board("othello", -11.2), board("alkkagi", 11.2)];
/** 구경하며 앉는 긴 의자 */
export const DUEL_BENCHES = [-9.4, -5.6, 5.6, 9.4].map((x) => ({ x, z: 1.4, w: 2.6, d: 0.8 }));

export const PARLORS = {
  arcade: parlor("arcade", "오락실", ARCADE_HALF, { x: -8.4, z: -0.3 }, [...CABINETS, ARCADE_YARD]),
  casino: parlor("casino", "도박장", CASINO_HALF, { x: 36, z: 41.8 }, CASINO_STATIONS),
  duel: parlor("duel", "대결장", DUEL_HALF, { x: 15, z: 22.8 }, DUEL_TABLES, DUEL_BENCHES),
} as const;
