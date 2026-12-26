import type { TEAMS } from "@/modules/yut/config";

/** 말. 1은 편의 색, 2는 밝은 색 */
export const HORSE = [
  ".........kk...",
  "........k2kk..",
  ".......kk121k.",
  "......kk11k11k",
  "......k111111k",
  ".k...kk111kkk.",
  "kkkkkk1111k...",
  "kk11yyyy11k...",
  "k.k1yyyy11k...",
  "..k1111111k...",
  "..k11kkk11k...",
  "..k1k..k1k....",
  "..kkk..kkk....",
] as const;
export const horseColors = (team: (typeof TEAMS)[number]) => ({ "1": team.color, "2": team.light });
