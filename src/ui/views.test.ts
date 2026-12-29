import { describe, expect, it } from "vitest";
import { ITEMS, lookFromItems, wearItem } from "@/modules/avatar/catalog";
import { EFFECTS, ITEM_EFFECTS, playEffects } from "@/modules/avatar/effects";
import { onPlate, PLATES, playPlates, type V3 } from "@/modules/avatar/plates";
import { composePixels, FACINGS, FRAME_H, FRAME_W, GROUND_Y } from "@/modules/avatar/sprite";
import { LISTS, listView, VIEWS } from "./views";

const [left, top, w, h] = VIEWS.item;

const drawn = ITEMS.filter((i) => i.part && "draw" in i.part && i.slot !== "background");
it.each(drawn.map((i) => [i.name, i.id] as const))("%s: 목록의 그림에서 잘리지 않는다", (_, id) => {
  const data = composePixels(lookFromItems(["hair.short-chestnut", "face.calm", "outfit.town", "shoes.boots", id].reduce<string[]>(wearItem, [])), { facings: 1, frames: 1 });
  let lost = 0;
  for (let y = 0; y < FRAME_H; y++) for (let x = 0; x < FRAME_W; x++) if (data[(y * FRAME_W + x) * 4 + 3] && (x < left || x >= left + w || y < top || y >= top + h)) lost++;
  expect(lost).toBeLessThanOrEqual(6);
});

it("목록의 그림은 자리가 달라도 너비와 높이가 같고, 머리와 얼굴이 잘리지 않는다", () => {
  for (const view of ["hair", "face"] as const) expect([VIEWS[view][2] * LISTS[view], VIEWS[view][3] * LISTS[view]]).toEqual([w * LISTS.item, h * LISTS.item]);
  expect([listView(["hair", "face"]), listView(["face"]), listView(["hair"]), listView(["hat", "hair"]), listView([])]).toEqual(["hair", "face", "hair", "item", "item"]);
  const [x0, y0, vw, vh] = VIEWS.hair;
  for (const { id } of ITEMS.filter((i) => i.slot === "hair")) {
    const data = composePixels(lookFromItems([id, "face.calm"]), { facings: 1, frames: 1 });
    let lost = 0;
    for (let y = 0; y < FRAME_H; y++) for (let x = 0; x < FRAME_W; x++) if (data[(y * FRAME_W + x) * 4 + 3] && (x < x0 || x >= x0 + vw || y < y0 || y >= y0 + vh)) lost++;
    expect(lost, id).toBeLessThanOrEqual(6);
  }
});

it.each(ITEMS.filter((i) => EFFECTS[i.id] ?? ITEM_EFFECTS[i.id]).map((i) => [i.name, i.id] as const))("%s: 목록의 그림에 효과가 거의 다 담긴다", (_, id) => {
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

describe.each(Object.keys(PLATES).map((id) => [ITEMS.find((i) => i.id === id)!.name, id] as const))("%s의 그림판", (_, id) => {
  const play = (facing: (typeof FACINGS)[number], see: (p: V3, light: boolean) => void) => {
    let quads = 0;
    for (let k = 0; k < 120; k++) {
      let now = 0;
      playPlates([id], { t: k * 0.17, facing,
        plate: (_art, p) => { now++; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; see(onPlate(p, Math.cos(a) * 0.46, Math.sin(a) * 0.46), p.light ?? false); } },
        ribbon: (_art, rows, _alpha, light = false) => { now += rows.length - 1; for (const row of rows) for (const p of row) see(p, light); },
      });
      quads = Math.max(quads, now);
    }
    return quads;
  };
  it.each(FACINGS)("%s에서 자리가 언제나 숫자이고 한 사람이 쓰는 조각이 많지 않다", (facing) => {
    const quads = play(facing, (p) => { if (!p.every(Number.isFinite)) expect.fail(String(p)); });
    expect(quads).toBeGreaterThan(0);
    expect(quads).toBeLessThanOrEqual(120);
  });
  it("목록의 그림에 거의 다 담긴다", () => {
    let all = 0, lost = 0;
    play("front", ([x, y, z]) => { const u = FRAME_W / 2 + x, v = GROUND_Y - y + z * 0.42; all++; if (u < left - 1 || u > left + w + 1 || v < top - 1) lost++; });
    expect(lost / all).toBeLessThan(0.06);
  });
});
