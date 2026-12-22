import { outfit, type Ramp } from "./parts";
import type { Brush, DrawnPart, SheetPart } from "./sprite";

// ---- 머리 ----

/** 앞머리와 옆머리. 모든 새 머리가 함께 쓰는 바탕이다. */
function scalp({ facing, rect, round }: Brush, [light, main, shade]: Ramp, side: number) {
  round("head", main, 6, 3, 20, facing === "back" ? 18 : 9, 4);
  rect("head", light, 10, 5, 8, 2);
  rect("head", light, 9, 7, 3, 1);
  if (facing === "back") {
    for (const x of [10, 15, 20]) rect("head", shade, x, 11, 1, 8);
    return;
  }
  if (facing === "front") {
    rect("head", main, 6, 9, 3, side);
    rect("head", main, 23, 9, 3, side);
    rect("head", main, 9, 11, 4, 2);
    rect("head", main, 15, 11, 7, 1);
    rect("head", shade, 13, 11, 2, 1);
  } else {
    rect("head", main, 6, 8, 10, side);
    rect("head", main, 16, 10, 6, 2);
    rect("head", shade, 15, 12, 1, 4);
  }
}

const PONY: Ramp = ["#d98a5c", "#ad5c42", "#743a38"];
export const ponytail: DrawnPart = {
  id: "hair.ponytail",
  slot: "hair",
  draw(b) {
    const { facing, hatted, rect, round } = b;
    const top = hatted ? 13 : 5;
    if (facing === "side") {
      round("head", PONY[1], 1, top, 7, 15, 3);
      rect("head", PONY[2], 2, top + 10, 4, 4);
      rect("head", PONY[0], 3, top + 2, 2, 5);
    }
    if (facing === "front") {
      round("head", PONY[1], 25, top + 1, 5, 14, 2);
      rect("head", PONY[2], 26, top + 11, 3, 3);
    }
    scalp(b, PONY, 8);
    if (facing === "back") {
      round("head", PONY[1], 12, top, 8, 20, 3);
      rect("head", PONY[0], 14, top + 3, 2, 9);
      rect("head", PONY[2], 13, top + 17, 6, 2);
      rect("head", "#f0dcb8", 13, top + 1, 6, 2);
    }
    if (facing === "side") rect("head", "#f0dcb8", 6, top + 2, 2, 4);
  },
};

const CLOUD: Ramp = ["#e7a9a0", "#c47a80", "#8d5068"];
export const cloudCurls: DrawnPart = {
  id: "hair.cloud",
  slot: "hair",
  draw(b) {
    const { facing, hatted, rect, round } = b;
    scalp(b, CLOUD, 9);
    const puffs = facing === "side" ? [[4, 5], [3, 10], [5, 15], [10, 17]] : facing === "back" ? [[4, 6], [3, 12], [21, 6], [22, 12], [9, 16], [15, 16], [7, 11], [17, 11]] : [[3, 6], [2, 11], [4, 16], [22, 6], [23, 11], [21, 16]];
    for (const [x, y] of puffs) {
      if (hatted && y! < 8) continue;
      round("head", CLOUD[1], x!, y!, 7, 7, 2);
      rect("head", CLOUD[0], x! + 2, y! + 1, 2, 1);
      rect("head", CLOUD[2], x! + 2, y! + 5, 3, 1);
    }
    if (hatted) return;
    for (const x of facing === "side" ? [8, 13, 17] : [7, 12, 17]) {
      round("head", CLOUD[1], x, 1, 8, 7, 2);
      rect("head", CLOUD[0], x + 2, 2, 3, 1);
    }
  },
};

const SILVER: Ramp = ["#eef0f4", "#bcc3d6", "#8089a8"];
export const silverLong: DrawnPart = {
  id: "hair.silver-long",
  slot: "hair",
  draw(b) {
    const { facing, rect, round } = b;
    if (facing === "side") {
      round("head", SILVER[1], 5, 8, 9, 22, 3);
      rect("head", SILVER[2], 6, 25, 6, 3);
    }
    scalp(b, SILVER, 19);
    if (facing === "front") for (const x of [6, 24]) rect("head", SILVER[2], x, 23, 2, 5);
    if (facing === "back") {
      round("head", SILVER[1], 6, 8, 20, 22, 3);
      for (const x of [9, 13, 18, 22]) rect("head", SILVER[2], x, 13, 1, 14);
      rect("head", SILVER[0], 11, 9, 9, 2);
    }
  },
};

// ---- 얼굴 ----

/** 눈과 입만 다르고 볼과 위치는 같다. */
const face = (id: string, eye: (b: Brush, x: number, right: boolean) => void, mouth: (b: Brush, x: number) => void): DrawnPart => ({
  id,
  slot: "face",
  draw(b) {
    if (b.facing === "back") return;
    const front = b.facing === "front";
    (front ? [11, 18] : [20]).forEach((x, i) => eye(b, x, i === 1 || !front));
    for (const x of front ? [9, 21] : [18]) b.rect("head", "#ee9f88", x, 18, 2, 1);
    mouth(b, front ? 15 : 22);
  },
});
const INK = "#3a2a3a", LIP = "#b8685c";
const openEye = ({ rect }: Brush, x: number) => {
  rect("head", INK, x, 14, 3, 4);
  rect("head", "#fff8ee", x, 14, 1, 2);
  rect("head", "#7a4c44", x + 1, 17, 1, 1);
};
/** 웃느라 감은 눈 */
const arcEye = ({ rect }: Brush, x: number) => {
  rect("head", INK, x, 15, 3, 1);
  rect("head", INK, x - 1, 16, 1, 1);
  rect("head", INK, x + 3, 16, 1, 1);
};

export const smileFace = face("face.smile", arcEye, ({ rect }, x) => {
  rect("head", "#8d4040", x - 1, 19, 4, 1);
  rect("head", "#d9756c", x, 20, 2, 1);
});
export const sleepyFace = face("face.sleepy", ({ rect }, x) => {
  rect("head", INK, x, 16, 3, 1);
  rect("head", INK, x, 15, 1, 1);
  rect("head", "#7a4c44", x + 1, 17, 1, 1);
}, ({ rect }, x) => rect("head", LIP, x, 19, 1, 1));
export const winkFace = face("face.wink", (b, x, right) => (right ? arcEye(b, x) : openEye(b, x)), ({ rect }, x) => {
  rect("head", LIP, x - 1, 19, 3, 1);
  rect("head", LIP, x + 2, 18, 1, 1);
});

// ---- 의상 ----

export const raincoat = outfit("outfit.raincoat", ["#f2cf72", "#d6a446", "#a0712f"], "#fbe6a4", ({ facing, rect }) => {
  if (facing === "front") {
    rect("torso", "#a0712f", 15, 23, 1, 10);
    for (const y of [25, 28, 31]) rect("torso", "#5b4550", 17, y, 1, 1);
    rect("torso", "#fbe6a4", 11, 29, 3, 1);
    rect("torso", "#fbe6a4", 18, 29, 3, 1);
  }
  if (facing === "back") {
    rect("torso", "#fbe6a4", 11, 23, 10, 1);
    rect("torso", "#a0712f", 12, 24, 8, 4);
    rect("torso", "#d6a446", 13, 24, 6, 3);
  }
});

export const bakerApron = outfit("outfit.baker", ["#fbf1dd", "#e6d3b6", "#b89a80"], "#c4694f", ({ facing, rect }) => {
  if (facing === "back") {
    rect("torso", "#a84f41", 10, 28, 12, 1);
    rect("torso", "#c4694f", 14, 28, 4, 3);
    return;
  }
  const x = facing === "front" ? 12 : 16, w = facing === "front" ? 8 : 6;
  rect("torso", "#c4694f", x, 24, w, 9);
  rect("torso", "#d98468", x, 24, w, 1);
  rect("torso", "#a84f41", x, 28, w, 1);
  if (facing === "front") rect("torso", "#f6ead2", 14, 29, 4, 2);
});

export const knitSweater = outfit("outfit.knit", ["#b4637a", "#8c4460", "#5f2e4c"], "#f0dcb8", ({ facing, rect }) => {
  rect("torso", "#f0dcb8", 12, 23, 8, 1);
  for (let x = facing === "side" ? 18 : 10; x < 22; x += 2) {
    rect("torso", "#f0dcb8", x, 27, 1, 1);
    rect("torso", "#e0a86a", x + 1, 28, 1, 1);
    rect("torso", "#f0dcb8", x, 29, 1, 1);
  }
});

export const ceremonyCoat = outfit("outfit.ceremony", ["#fffaf0", "#e2dfe6", "#a5a4bd"], "#e9b659", ({ facing, rect }) => {
  rect("torso", "#33466d", 10, 30, 12, 1);
  if (facing !== "side") for (const [arm, x] of [["armL", 7], ["armR", 22]] as const) {
    rect(arm, "#e9b659", x, 23, 3, 1);
    rect(arm, "#c08a3e", x, 24, 3, 1);
  }
  if (facing === "front") {
    rect("torso", "#33466d", 14, 23, 4, 2);
    for (let i = 0; i < 6; i++) rect("torso", "#5b78b4", 11 + i, 24 + i, 3, 1);
    for (const y of [26, 28]) rect("torso", "#e9b659", 18, y, 1, 1);
    rect("torso", "#f2c868", 19, 24, 2, 2);
  }
  if (facing === "back") for (let i = 0; i < 6; i++) rect("torso", "#5b78b4", 18 - i, 24 + i, 3, 1);
});

// ---- 신발 ----

const shoes = (id: string, [light, main, shade]: Ramp, sole: string, tall: boolean): DrawnPart => ({
  id,
  slot: "shoes",
  draw({ facing, rect }) {
    for (const [leg, x] of [["legL", 11], ["legR", 17]] as const) {
      // 의상의 바지가 y 35까지 덮으므로 목이 긴 신발도 그 아래만 보인다.
      rect(leg, main, x, tall ? 34 : 36, 4, tall ? 4 : 2);
      rect(leg, light, x, 36, 3, 1);
      rect(leg, shade, x + 3, 36, 1, 1);
      rect(leg, sole, x, 37, facing === "side" ? 5 : 4, 1);
    }
  },
});
export const canvasShoes = shoes("shoes.canvas", ["#d97a62", "#b8524a", "#8a3a40"], "#f6ead2", false);
export const rainBoots = shoes("shoes.rain", ["#f2cf72", "#d6a446", "#a0712f"], "#8a5d2c", true);
export const furBoots = shoes("shoes.fur", ["#fbf1dd", "#dcc7ab", "#ab8f78"], "#75543f", true);

// ---- 모자 ----

export const strawHat: DrawnPart = {
  id: "hat.straw",
  slot: "hat",
  draw({ facing, rect, round }) {
    round("head", "#ddb46c", 7, 0, 18, 8, 3);
    rect("head", "#f1d596", 10, 1, 9, 2);
    rect("head", "#a8483f", 7, 5, 18, 2);
    round("head", "#ddb46c", 2, 7, 28, 3, 1);
    rect("head", "#f1d596", 4, 7, 20, 1);
    rect("head", "#a87a42", 4, 9, 24, 1);
    for (const x of [6, 12, 18, 24]) rect("head", "#a87a42", x, 8, 1, 1);
    if (facing === "side") rect("head", "#c4694f", 8, 5, 2, 3);
  },
};

export const woolBeanie: DrawnPart = {
  id: "hat.beanie",
  slot: "hat",
  draw({ rect, round }) {
    round("head", "#f6ead2", 13, 0, 6, 4, 1);
    round("head", "#5f8078", 6, 2, 20, 8, 4);
    rect("head", "#83a596", 10, 3, 9, 2);
    for (const x of [10, 14, 18, 22]) rect("head", "#456058", x, 5, 1, 2);
    rect("head", "#f0dcb8", 6, 7, 20, 3);
    for (let x = 7; x < 26; x += 3) rect("head", "#cdb592", x, 7, 1, 3);
  },
};

export const mushroomHat: DrawnPart = {
  id: "hat.mushroom",
  slot: "hat",
  draw({ facing, rect, round }) {
    round("head", "#b8493f", 3, 0, 26, 10, 4);
    rect("head", "#d9705a", 9, 1, 11, 2);
    rect("head", "#873340", 4, 8, 24, 1);
    rect("head", "#f0dcc4", 6, 9, 20, 1);
    const spots = facing === "front" ? [[7, 4, 4], [15, 2, 3], [21, 5, 4]] : facing === "back" ? [[8, 2, 3], [14, 5, 4], [22, 3, 3]] : [[6, 5, 3], [12, 2, 4], [20, 4, 4]];
    for (const [x, y, w] of spots) {
      rect("head", "#fbeeda", x!, y!, w!, 2);
      rect("head", "#fbeeda", x! + 1, y! + 2, w! - 2, 1);
    }
  },
};

// ---- 안경 ----

export const sunglasses: DrawnPart = {
  id: "glasses.sun",
  slot: "glasses",
  draw({ facing, rect }) {
    if (facing === "back") return;
    rect("head", "#22243a", facing === "front" ? 8 : 12, 14, facing === "front" ? 16 : 13, 1);
    for (const x of facing === "front" ? [10, 17] : [19]) {
      rect("head", "#22243a", x, 14, 5, 4);
      rect("head", "#6a5a86", x + 1, 15, 2, 1);
      rect("head", "#c98a7a", x + 1, 16, 1, 1);
    }
  },
};

export const monocle: DrawnPart = {
  id: "glasses.monocle",
  slot: "glasses",
  draw({ facing, rect }) {
    if (facing === "back") return;
    const x = facing === "front" ? 17 : 19;
    rect("head", "#e9b659", x, 12, 5, 1);
    rect("head", "#c08a3e", x, 18, 5, 1);
    rect("head", "#e9b659", x - 1, 13, 1, 5);
    rect("head", "#c08a3e", x + 5, 13, 1, 5);
    for (let i = 0; i < 4; i++) rect("head", "#e9b659", x + 5, 19 + i, 1, 1);
  },
};

// ---- 액세서리 ----

export const redScarf: DrawnPart = {
  id: "accessory.scarf",
  slot: "accessory",
  draw({ facing, rect }) {
    rect("torso", "#b8493f", 9, 22, 14, 3);
    rect("torso", "#d9705a", 10, 22, 10, 1);
    rect("torso", "#873340", 9, 24, 14, 1);
    const x = facing === "front" ? 18 : facing === "back" ? 11 : 9;
    rect("torso", "#b8493f", x, 24, 4, 7);
    rect("torso", "#f0dcb8", x, 28, 4, 1);
    rect("torso", "#873340", x, 31, 1, 1);
    rect("torso", "#873340", x + 2, 31, 1, 1);
  },
};

export const patrolLantern: DrawnPart = {
  id: "accessory.lantern",
  slot: "accessory",
  draw({ facing, rect }) {
    const arm = facing === "side" ? "armL" : "armR", x = facing === "side" ? 13 : facing === "front" ? 23 : 4;
    const hold = facing === "back" ? "armL" : arm;
    rect(hold, "#54382f", x + 1, 29, 3, 1);
    rect(hold, "#2b2740", x, 30, 5, 1);
    rect(hold, "#ffd98b", x, 31, 5, 4);
    rect(hold, "#fff6d6", x + 1, 32, 3, 2);
    rect(hold, "#2b2740", x, 35, 5, 1);
  },
};

export const starCape: DrawnPart = {
  id: "accessory.star-cape",
  slot: "accessory",
  draw({ facing, rect, round }) {
    const main = "#3b3a6e", shade = "#28274f", light = "#5d5b9a", star = "#f2c868";
    if (facing === "back") {
      round("torso", main, 6, 22, 20, 14, 2);
      rect("torso", light, 9, 22, 13, 1);
      for (const x of [10, 15, 20]) rect("torso", shade, x, 26, 1, 9);
      for (const [x, y] of [[8, 26], [13, 29], [18, 25], [22, 31], [11, 33], [17, 32]]) rect("torso", star, x!, y!, 1, 1);
      rect("torso", star, 7, 35, 18, 1);
      return;
    }
    if (facing === "side") {
      round("torso", main, 6, 22, 9, 14, 2);
      rect("torso", shade, 12, 25, 2, 9);
      rect("torso", light, 8, 22, 10, 1);
      rect("torso", star, 8, 27, 1, 1);
      rect("torso", star, 10, 31, 1, 1);
      rect("torso", star, 7, 35, 7, 1);
      return;
    }
    for (const x of [5, 25]) {
      rect("torso", main, x, 24, 2, 11);
      rect("torso", star, x, 35, 2, 1);
    }
    rect("torso", main, 7, 22, 18, 3);
    rect("torso", light, 9, 22, 13, 1);
    rect("torso", star, 15, 23, 2, 2);
    rect("torso", star, 9, 24, 1, 1);
    rect("torso", star, 22, 24, 1, 1);
  },
};

export const villageCat: SheetPart = { id: "accessory.cat", slot: "accessory", sheet: "/parts/accessory.cat.png" };

// ---- 업적과 계절 한정 ----

export const laurel: DrawnPart = {
  id: "hat.laurel",
  slot: "hat",
  draw({ facing, rect }) {
    const leaf = "#e9b659", light = "#ffe3a3", shade = "#b07d36";
    rect("head", shade, 6, 8, 20, 1);
    for (let i = 0; i < 6; i++) {
      const lift = facing === "front" ? Math.min(i, 5 - i) : 1;
      const x = 5 + i * 4 - (i > 2 ? 1 : 0);
      if (facing === "front" && (i === 2 || i === 3)) { rect("head", leaf, x, 6, 3, 2); rect("head", light, x + 1, 6, 1, 1); continue; }
      rect("head", leaf, x, 5 + lift, 3, 3);
      rect("head", light, x + 1, 4 + lift, 1, 2);
      rect("head", shade, x, 8 + (lift > 1 ? 1 : 0), 2, 1);
    }
    if (facing === "front") rect("head", "#c4694f", 15, 7, 2, 2);
    if (facing === "back") { rect("head", "#c4694f", 14, 8, 4, 2); rect("head", "#c4694f", 13, 10, 2, 3); rect("head", "#c4694f", 17, 10, 2, 3); }
  },
};

export const nightCap: DrawnPart = {
  id: "hat.night-cap",
  slot: "hat",
  draw({ facing, rect, round }) {
    const main = "#58719f", light = "#7f9ac4", shade = "#3d5079", snow = "#f4f1ea";
    round("head", main, 7, 2, 18, 8, 4);
    rect("head", light, 10, 3, 8, 1);
    const right = facing !== "side";
    // 끝이 한쪽으로 처진 고깔
    for (let i = 0; i < 4; i++) rect("head", i > 1 ? shade : main, right ? 21 + i : 8 - i * 2, 2 + i * 2, right ? 6 - i : 5, 4);
    round("head", snow, right ? 25 : 1, 10, 5, 5, 1);
    for (const [x, y] of [[11, 5], [16, 4], [20, 6]]) rect("head", snow, x!, y!, 1, 1);
    round("head", snow, 5, 7, 22, 4, 1);
    rect("head", "#cfd3de", 6, 10, 20, 1);
  },
};
