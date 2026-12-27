import { expect, it } from "vitest";
import { ITEMS, lookFromItems, wearItem } from "@/modules/avatar/catalog";
import { EFFECTS, ITEM_EFFECTS, playEffects } from "@/modules/avatar/effects";
import { composePixels, FRAME_H, FRAME_W, GROUND_Y } from "@/modules/avatar/sprite";
import { pictureView, VIEWS } from "./pictureView";

const drawn = ITEMS.filter((i) => i.part && "draw" in i.part && i.slot !== "background");
it.each(drawn.map((i) => [i.name, i.id, i.slot] as const))("%s: 목록의 그림에서 잘리지 않는다", (_, id, slot) => {
  const [left, top, w, h] = VIEWS[pictureView(slot, id)];
  const data = composePixels(lookFromItems(["hair.short-chestnut", "face.calm", "outfit.town", "shoes.boots", id].reduce<string[]>(wearItem, [])), { facings: 1, frames: 1 });
  let lost = 0;
  for (let y = 0; y < FRAME_H; y++) for (let x = 0; x < FRAME_W; x++) if (data[(y * FRAME_W + x) * 4 + 3] && (x < left || x >= left + w || y < top || y >= top + h)) lost++;
  expect(lost).toBeLessThanOrEqual(6);
});

it.each(ITEMS.filter((i) => EFFECTS[i.id] ?? ITEM_EFFECTS[i.id]).map((i) => [i.name, i.id, i.slot] as const))("%s: 목록의 그림에 효과가 거의 다 담긴다", (_, id, slot) => {
  const [left, top, w] = VIEWS[pictureView(slot, id)];
  let all = 0, lost = 0;
  for (let k = 0; k < 160; k++) playEffects([id], { t: k * 0.13, facing: "front", emit: (_shape, _color, x, y, z, alpha = 1) => {
    if (alpha < 0.15) return;
    const u = FRAME_W / 2 + x, v = GROUND_Y - y + z * 0.42;
    all++;
    if (u < left || u > left + w || v < top) lost++;
  } });
  // 멀리 비추는 탐조등처럼 끝이 흐려지는 빛은 조금 벗어나도 된다.
  expect(lost / Math.max(1, all)).toBeLessThan(0.25);
});
