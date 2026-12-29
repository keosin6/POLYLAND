import type { Rarity } from "./catalog";
import { coif, type Cut, type Tail } from "./salon";
import type { DrawnPart } from "./sprite";

export interface Hairdo { part: DrawnPart; name: string; color: string; rarity: Rarity; /** null이면 상자에서만 나온다. */ price: number | null; /** 상점에서 나누어 보는 갈래 */ kind: HairKind }
export const HAIR_KINDS = [["short", "짧은 머리"], ["bob", "단발"], ["long", "긴 머리"], ["curl", "곱슬머리"], ["tied", "묶은 머리"], ["twin", "양갈래"], ["braid", "땋은 머리"], ["bun", "올림머리"], ["odd", "별난 머리"]] as const;
export type HairKind = (typeof HAIR_KINDS)[number][0];
export type Row = readonly [id: string, name: string, color: string, tier: 1 | 2 | 3 | 4 | "rare" | "epic" | "uncommon", cut: Cut];
/** 상점의 값. 손이 많이 간 머리일수록 비싸다. */
const TIERS: Readonly<Record<string, readonly [Rarity, number | null]>> = { 1: ["common", 150], 2: ["uncommon", 280], 3: ["rare", 480], 4: ["epic", 900], uncommon: ["uncommon", null], rare: ["rare", null], epic: ["epic", null] };
/** 볶은 머리는 곱슬머리로, 양쪽으로 묶은 머리는 양갈래로 저절로 간다. */
const sorted = (kind: HairKind, { perm, tails }: Cut): HairKind => (perm && kind !== "odd" ? "curl" : kind === "tied" && tails?.some((t) => t.place.startsWith("twin")) ? "twin" : kind);
export const group = (kind: HairKind, rows: readonly Row[]): Hairdo[] => rows.map(([id, name, color, tier, cut]) => ({ part: coif(`hair.${id}`, cut), name, color, rarity: TIERS[tier]![0], price: TIERS[tier]![1], kind: sorted(kind, cut) }));
export const tail = (place: Tail["place"], form: Tail["form"], to: number, more: Partial<Tail> = {}): Tail => ({ place, form, to, ...more });

/** 검정, 갈색, 금빛에서 파스텔까지. 회원이 다시 물들일 수 있다. */
export const C = { ink: "#33303f", soot: "#46404c", choco: "#5a3a30", chestnut: "#7b4634", mocha: "#8f6248", caramel: "#b07a48", honey: "#d6a552", blond: "#ecd08a", milk: "#efe2c8", ash: "#9a939c", silver: "#c4c9dc", rose: "#d98a94", pink: "#f0a8c0", cherry: "#a83c4c", copper: "#c0683c", apricot: "#eca878", lilac: "#b49cdc", violet: "#7c5ca8", sky: "#88b8e4", navy: "#3c4c80", mint: "#8cccb4", forest: "#4c7860", teal: "#3c8c94", plum: "#6c3c5c" } as const;
