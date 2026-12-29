import { BODY_H, BODY_W, FRAME_H, FRAME_W, PAD_TOP, PAD_X } from "@/modules/avatar/sprite";

/** 합성한 그림에서 보여 줄 자리(x, y, 너비, 높이). body와 tile은 날개, 무기, 친구, 효과를 빼고 몸만 보여 준다. */
export const VIEWS = {
  body: [PAD_X, PAD_TOP, BODY_W, BODY_H],
  tile: [14, 13, 36, 46],
  wide: [0, 0, FRAME_W, FRAME_H],
  /**
   * 높은 모자, 큰 날개, 멀리 퍼지는 효과까지 모두 담는다. 아이템 목록은 어떤 아이템이든 이 자리 하나만 쓴다.
   * 아이템마다 자리를 달리하면 캐릭터의 크기와 발 높이가 들쭉날쭉해진다.
   */
  item: [-4, -12, FRAME_W + 8, FRAME_H + 12],
  /** 머리만, 얼굴만 모인 목록은 자세히 보이게 모두 함께 당겨 본다. */
  hair: [FRAME_W / 2 - 24, FRAME_H - 48, 48, 48],
  face: [FRAME_W / 2 - 12, 21, 24, 24],
} as const;
export type View = keyof typeof VIEWS;
/** 아이템 목록에서 쓰는 자리와 점 하나의 크기. 셋 다 그림의 너비가 같다. */
export const LISTS = { item: 2, hair: 3, face: 6 } as const;
export type ListView = keyof typeof LISTS;
/** 목록에 든 아이템의 칸을 보고 한 가지 자리를 고른다. 한 목록 안에서는 캐릭터의 크기가 언제나 같다. */
export const listView = (slots: readonly string[]): ListView => (!slots.length || slots.some((s) => s !== "hair" && s !== "face") ? "item" : slots.every((s) => s === "face") ? "face" : "hair");
