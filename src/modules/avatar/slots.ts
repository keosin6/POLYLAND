/** 아바타 장착 칸. DB enum, 레이어 합성기, 상점 분류가 모두 이 목록을 쓴다. */
export const AVATAR_SLOTS = [
  "background",
  "face",
  "outfit",
  "shoes",
  "hair",
  "glasses",
  "hat",
  "accessory",
  "motion",
  "frame",
  "title",
  "back",
  "hand",
  "pet",
  "effect",
] as const;

export type AvatarSlot = (typeof AVATAR_SLOTS)[number];
