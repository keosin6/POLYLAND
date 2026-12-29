/** 뽑기 상자의 그림. 24칸 안에 그리며, 여는 연출과 뽑기방의 기계가 함께 쓴다. */
export type Rect = readonly [color: string, x: number, y: number, w: number, h: number];
/** 상자마다 나무와 쇠의 색이 다르다. */
const WOODS = {
  hair: ["#b0605e", "#d88a7c", "#7c3f4a", "#5a2a38"], face: ["#c87898", "#f4c4b8", "#8c4c78", "#5c3058"], outfit: ["#566a9c", "#7f97c8", "#3b4a78", "#2a3458"],
  hat: ["#a8702c", "#e8b85c", "#7a4a24", "#54301c"], feet: ["#7c5434", "#b88850", "#543828", "#38261e"], back: ["#9c98b8", "#f0ecff", "#6c6888", "#48445f"],
  hand: ["#3f7a72", "#6fb0a0", "#2a5656", "#1e4044"], pet: ["#5c9c64", "#a0d890", "#3c6c4c", "#284a38"], effect: ["#6a4ab0", "#a88af0", "#463080", "#2c2058"],
} as const;

export type Wood = readonly [wood: string, bright: string, dark: string, deep: string];
export const hasWood = (boxId: string) => boxId in WOODS;
export const woodOf = (boxId: string): Wood => WOODS[boxId as keyof typeof WOODS] ?? WOODS.hair;

export function chestRects(boxId: string, open: boolean): readonly Rect[] {
  const [wood, bright, dark, deep] = woodOf(boxId);
  const lid: Rect[] = open
    ? [["#33202a", 2, 0, 20, 9], [wood, 3, 1, 18, 6], [bright, 3, 1, 18, 1], [deep, 3, 7, 18, 1], ["#d9a441", 4, 1, 2, 7], ["#d9a441", 18, 1, 2, 7], ["#ffe6a4", 3, 9, 18, 2], ["#fff8dc", 6, 9, 12, 2]]
    : [["#33202a", 2, 4, 20, 8], [wood, 3, 5, 18, 6], [bright, 4, 5, 16, 1], [dark, 3, 10, 18, 1], ["#d9a441", 4, 5, 2, 6], ["#d9a441", 18, 5, 2, 6], ["#fff0b8", 4, 5, 1, 2], ["#fff0b8", 18, 5, 1, 2]];
  const body: Rect[] = [
    ["#33202a", 1, 11, 22, 11], [dark, 2, 12, 20, 9], [wood, 2, 12, 20, 6], [bright, 2, 12, 20, 1], [dark, 2, 16, 20, 1], [deep, 2, 20, 20, 1],
    ["#d9a441", 4, 12, 2, 9], ["#d9a441", 18, 12, 2, 9], ["#fff0b8", 4, 12, 1, 3], ["#fff0b8", 18, 12, 1, 3], ["#a8703a", 4, 19, 2, 2], ["#a8703a", 18, 19, 2, 2],
    ["#33202a", 9, 11, 6, 6], ["#d9a441", 10, 11, 4, 5], ["#fff0b8", 10, 11, 3, 1], ["#33202a", 11, 13, 2, 2],
  ];
  return [...lid, ...body];
}
