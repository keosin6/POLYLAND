/** 뽑기 상자의 그림. 24칸 안에 그리며, 여는 연출과 뽑기방의 기계가 함께 쓴다. */
export type Rect = readonly [color: string, x: number, y: number, w: number, h: number];
/** 상자마다 나무와 쇠의 색이 다르다. */
const WOODS = {
  "hair-short": ["#4c7c94", "#94ccd8", "#34566c", "#223a4c"], "hair-bob": ["#d87868", "#ffc0a0", "#984c50", "#643440"], "hair-long": ["#7858a0", "#c8a4e0", "#503c78", "#342850"],
  "hair-curl": ["#b87840", "#f0c088", "#805030", "#543424"], "hair-tied": ["#3c8c7c", "#88d8b4", "#2c6060", "#1e4044"], "hair-twin": ["#d8689c", "#ffb4cc", "#984474", "#64304c"],
  "hair-braid": ["#8c5c48", "#cc9c74", "#5c3c38", "#3c2828"], "hair-bun": ["#b04858", "#f09090", "#783044", "#50202f"], "hair-odd": ["#6c9444", "#bcdc78", "#486438", "#304428"],
  starlit: ["#5c5ca8", "#c8d0f8", "#3c3c80", "#282858"], salon: ["#c87898", "#f4c4b8", "#8c4c78", "#5c3058"], mascot: ["#e08cb0", "#ffd8a8", "#a85480", "#6c3458"], hangout: ["#3c4468", "#f0c050", "#2c3050", "#1e2038"], hair: ["#b0605e", "#d88a7c", "#7c3f4a", "#5a2a38"], outfit: ["#566a9c", "#7f97c8", "#3b4a78", "#2a3458"], gala: ["#8a4470", "#c078a0", "#5f2c54", "#44203e"], treasure: ["#3f7a72", "#6fb0a0", "#2a5656", "#1e4044"], effect: ["#6a4ab0", "#a88af0", "#463080", "#2c2058"], police: ["#34508a", "#6f94d0", "#243868", "#1a2848"], legend: ["#a8702c", "#e8b85c", "#7a4a24", "#54301c"],
  wuxia: ["#3c6c9c", "#a8d8f0", "#28486c", "#1c3048"], dessert: ["#e88ca4", "#fff0dc", "#a8586c", "#6c3848"], mood: ["#7c6cc0", "#ffd8a8", "#50448c", "#342c60"],
  season: ["#c8708c", "#f4b8c8", "#8c4864", "#602f48"], critter: ["#5c9c64", "#a0d890", "#3c6c4c", "#284a38"], myth: ["#c89848", "#fff0b8", "#8c6430", "#604020"], folklore: ["#a83c3c", "#e88468", "#702834", "#4c1c28"],
  night: ["#4a3868", "#8468ac", "#30244c", "#1e1834"], machine: ["#8c6444", "#c89c6c", "#5c4034", "#3c2a26"], fable: ["#c8586c", "#ffb0a8", "#8c3850", "#5c2438"], nature: ["#7c8c3c", "#c0d068", "#546030", "#384024"], adventure: ["#7c5434", "#b88850", "#543828", "#38261e"] } as const;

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
