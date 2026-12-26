import { rankOf, shuffled, type Roll } from "./cards";

/** 한 걸음씩 나아가며 배수를 키우다가, 원할 때 받고 끝내는 놀이. 틀리면 건 포인트를 잃는다. */
export type HiloState = { kind: "hilo"; cards: number[]; raw: number; over: "lost" | "taken" | null };
export type ChestsState = { kind: "chests"; traps: number[]; opened: number[]; over: "lost" | "taken" | null };
export type StepState = HiloState | ChestsState;
export type StepId = StepState["kind"];
/** 하이로우는 up과 down, 보물 상자는 열 상자의 번호, 받을 때는 take */
export type StepMove = "up" | "down" | "take" | number;

export const isStep = (id: string): id is StepId => id === "hilo" || id === "chests";
/** 이 배수에 닿으면 저절로 받는다. */
export const STEP_MAX = 20;
export const CHESTS = 25;
export const TRAPS = [3, 5, 8] as const;
const KEEP = 0.96;

/** 다음 장이 지금과 같거나 높을(낮을) 경우의 수. 13이면 언제나 맞으므로 고를 수 없다. */
export const hiloChances = (card: number) => ({ up: 13 - rankOf(card), down: rankOf(card) + 1 });
const chestsRaw = (traps: number, opened: number) => { let raw = 1; for (let i = 0; i < opened; i++) raw *= (CHESTS - i) / (CHESTS - traps - i); return raw; };
const cut = (raw: number) => Math.min(STEP_MAX, Math.floor(raw * KEEP * 100 + 1e-9) / 100);

export const stepsTaken = (s: StepState) => (s.kind === "hilo" ? s.cards.length - 1 : s.opened.length);
/** 지금 받으면 돌려받는 배수. 아직 한 걸음도 나아가지 않았으면 1이다. */
export function stepMultiplier(s: StepState): number {
  if (!stepsTaken(s)) return 1;
  return cut(s.kind === "hilo" ? s.raw : chestsRaw(s.traps.length, s.opened.length));
}
/** 맞히면 될 배수 */
export function nextMultiplier(s: StepState, move: "up" | "down" | "open"): number {
  if (s.kind === "chests") return cut(chestsRaw(s.traps.length, s.opened.length + 1));
  return cut((s.raw * 13) / hiloChances(s.cards.at(-1)!)[move === "down" ? "down" : "up"]);
}

export const startSteps = (id: StepId, traps: number, roll: Roll): StepState =>
  id === "hilo" ? { kind: "hilo", cards: [roll(52)], raw: 1, over: null } : { kind: "chests", traps: shuffled(CHESTS, roll).slice(0, traps), opened: [], over: null };

/** 할 수 없는 선택이면 null */
export function step(s: StepState, move: StepMove, roll: Roll): StepState | null {
  if (s.over) return null;
  if (move === "take") return stepsTaken(s) ? { ...s, over: "taken" } : null;
  let next: StepState;
  if (s.kind === "hilo") {
    if (typeof move === "number") return null;
    const card = s.cards.at(-1)!, chance = hiloChances(card)[move];
    if (chance === 13) return null;
    const drawn = roll(52), right = move === "up" ? rankOf(drawn) >= rankOf(card) : rankOf(drawn) <= rankOf(card);
    next = { ...s, cards: [...s.cards, drawn], raw: right ? (s.raw * 13) / chance : s.raw, over: right ? null : "lost" };
  } else {
    if (typeof move !== "number" || !Number.isInteger(move) || move < 0 || move >= CHESTS || s.opened.includes(move)) return null;
    next = { ...s, opened: [...s.opened, move], over: s.traps.includes(move) ? "lost" : null };
  }
  return !next.over && stepMultiplier(next) >= STEP_MAX ? { ...next, over: "taken" } : next;
}
