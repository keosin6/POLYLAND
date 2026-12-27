import { ITEM_EFFECTS } from "@/modules/avatar/effects";
import { isWide } from "@/modules/avatar/catalog";
import { BODY_H, BODY_W, FRAME_H, FRAME_W, PAD_TOP, PAD_X } from "@/modules/avatar/sprite";

/** 합성한 그림에서 보여 줄 자리(x, y, 너비, 높이). body, tile, tall은 날개, 무기, 친구, 효과를 빼고 몸만 보여 준다. */
export const VIEWS = {
  body: [PAD_X, PAD_TOP, BODY_W, BODY_H],
  tile: [14, 13, 36, 46],
  /** 높은 모자와 둘레의 효과까지 담는다. */
  tall: [12, 2, 40, 57],
  wide: [0, 0, FRAME_W, FRAME_H],
  /** 불꽃놀이나 별똥별처럼 캐릭터의 그림 밖까지 퍼지는 효과를 담는다. */
  aura: [-4, -12, FRAME_W + 8, FRAME_H + 12],
} as const;
export type View = keyof typeof VIEWS;

/** 몸에 걸치지만 옆으로 크게 퍼지는 아이템. 빠뜨리면 테스트에서 걸린다. */
const BULKY: ReadonlySet<string> = new Set([
  "hair.comet-tail", "accessory.wind-scarf", "accessory.balloon-bunch", "accessory.crimson-muffler",
  "outfit.emerald-gown", "outfit.frost-queen", "outfit.sun-emperor", "outfit.swan-gown", "outfit.ocean-king", "outfit.sea-palace",
]);
/** 효과가 멀리 뻗는 아이템 */
const FAR: ReadonlySet<string> = new Set(["pet.baby-dragon", "hand.clear-umbrella", "hand.search-light"]);
const SNUG: ReadonlySet<string> = new Set(["hair", "face", "glasses", "shoes"]);

/** 목록의 작은 그림에서 아이템과 그 효과가 잘리지 않는 자리 */
export const pictureView = (slot: string, id?: string): View =>
  slot === "effect" || (id && FAR.has(id)) ? "aura" : isWide(slot) || (id && BULKY.has(id)) ? "wide" : SNUG.has(slot) && !(id && ITEM_EFFECTS[id]) ? "tile" : "tall";
