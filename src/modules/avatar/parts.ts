import type { AvatarPart, Brush, DrawnPart } from "./sprite";

/** 색 세 단계: 밝은 면, 기본, 그늘 */
export type Ramp = readonly [light: string, base: string, shade: string];

const SKIN: Ramp = ["#ffe0c2", "#f6c7a0", "#d99a78"];

export const base: AvatarPart = {
  id: "base.default",
  slot: "base",
  draw({ facing, rect, round }) {
    // 의상을 벗어도 입고 있는 속옷. 의상 파츠가 모두 덮는다.
    for (const [leg, x] of [["legL", 11], ["legR", 17]] as const) {
      rect(leg, SKIN[2], x, 33, 4, 5);
      rect(leg, "#8f8a9c", x, 31, 4, 3);
    }
    rect("torso", "#e4d8c4", 11, 22, 10, 9);
    rect("torso", "#c6b7a4", 11, 29, 10, 2);
    if (facing !== "side") {
      rect("armL", SKIN[1], 8, 24, 2, 4);
      rect("armR", SKIN[1], 22, 24, 2, 4);
      rect("armL", SKIN[1], 7, 28, 3, 3);
      rect("armR", SKIN[1], 22, 28, 3, 3);
    } else rect("armL", SKIN[1], 14, 24, 3, 7);
    round("head", SKIN[1], 7, 5, 18, 18, 3);
    round("head", SKIN[0], 8, 6, 15, 12, 3);
    rect("head", SKIN[2], 10, 22, 12, 1);
  },
};

export const calmFace: AvatarPart = {
  id: "face.calm",
  slot: "face",
  draw({ facing, rect }) {
    if (facing === "back") return;
    const eyes = facing === "front" ? [11, 18] : [20];
    for (const x of eyes) {
      rect("head", "#3a2a3a", x, 14, 3, 4);
      rect("head", "#fff8ee", x, 14, 1, 2);
      rect("head", "#7a4c44", x + 1, 17, 1, 1);
    }
    const cheeks = facing === "front" ? [9, 21] : [18];
    for (const x of cheeks) rect("head", "#ee9f88", x, 18, 2, 1);
    rect("head", "#b8685c", facing === "front" ? 15 : 22, 19, 2, 1);
  },
};

function coat(brush: Brush, [light, main, shade]: Ramp, trim: string) {
  const { facing, rect } = brush;
  for (const [leg, x] of [["legL", 11], ["legR", 17]] as const) rect(leg, shade, x, 31, 4, 5);
  rect("torso", main, 10, 23, 12, 10);
  rect("torso", light, 11, 23, 9, 2);
  rect("torso", shade, 10, 31, 12, 2);
  if (facing === "side") {
    rect("armL", shade, 13, 24, 5, 6);
    rect("armL", light, 13, 24, 5, 1);
    rect("armL", SKIN[1], 13, 30, 4, 2);
    return;
  }
  for (const [arm, x] of [["armL", 7], ["armR", 22]] as const) {
    rect(arm, main, x, 23, 3, 6);
    rect(arm, light, x, 23, 3, 1);
    rect(arm, trim, x, 27, 3, 1);
  }
}

export const outfit = (id: string, ramp: Ramp, trim: string, detail: (b: Brush) => void): DrawnPart => ({
  id,
  slot: "outfit",
  draw(b) {
    coat(b, ramp, trim);
    detail(b);
  },
});

/** 폴리랜드 순찰복. 짙은 남색 겉옷에 등불색 단추와 배지. */
export const patrolCoat = outfit("outfit.patrol", ["#4b68a0", "#334b80", "#22325c"], "#e9b659", ({ facing, rect }) => {
  rect("torso", "#23253a", 10, 29, 12, 2);
  if (facing === "front") {
    rect("torso", "#f4ead6", 14, 23, 4, 2);
    rect("torso", "#a8483f", 15, 24, 2, 4);
    rect("torso", "#f2c868", 19, 25, 2, 2);
    rect("torso", "#f2c868", 15, 29, 2, 2);
  }
});

export const townCoat = outfit("outfit.town", ["#c98f63", "#a86b47", "#754535"], "#f0dcb8", ({ facing, rect }) => {
  if (facing === "front") {
    rect("torso", "#f0dcb8", 14, 23, 4, 9);
    rect("torso", "#754535", 13, 23, 1, 9);
    rect("torso", "#754535", 18, 23, 1, 9);
  }
});

export const forestCoat = outfit("outfit.forest", ["#8fa869", "#667f4c", "#455a3b"], "#e6d6a4", ({ facing, rect }) => {
  if (facing !== "back") rect("torso", "#d8784f", 11, 23, 10, 2);
  rect("torso", "#463a34", 10, 29, 12, 1);
});

export const boots: AvatarPart = {
  id: "shoes.boots",
  slot: "shoes",
  draw({ facing, rect }) {
    for (const [leg, x] of [["legL", 11], ["legR", 17]] as const) {
      rect(leg, "#5b3d35", x, 35, 4, 3);
      rect(leg, "#7d5746", x, 35, 3, 1);
      rect(leg, "#392831", x, 37, facing === "side" ? 5 : 4, 1);
    }
  },
};

function hair(id: string, [light, main, shade]: Ramp, long: boolean): AvatarPart {
  return {
    id,
    slot: "hair",
    draw({ facing, rect, round }) {
      const bottom = long ? 24 : 19;
      if (facing === "back") {
        round("head", main, 6, 3, 20, bottom - 3, 4);
        rect("head", light, 10, 6, 9, 2);
        rect("head", light, 9, 8, 3, 1);
        for (const x of [9, 14, 19]) rect("head", shade, x, 12, 1, bottom - 14);
        return;
      }
      round("head", main, 6, 3, 20, 9, 4);
      rect("head", light, 10, 5, 8, 2);
      rect("head", light, 9, 7, 3, 1);
      if (facing === "front") {
        rect("head", main, 6, 9, 3, bottom - 9);
        rect("head", main, 23, 9, 3, bottom - 9);
        rect("head", shade, 6, bottom - 3, 2, 3);
        rect("head", shade, 24, bottom - 3, 2, 3);
        rect("head", main, 9, 11, 5, 2);
        rect("head", main, 16, 11, 4, 1);
        rect("head", shade, 13, 11, 2, 1);
        rect("head", shade, 21, 11, 2, 2);
      } else {
        rect("head", main, 6, 8, 10, bottom - 9);
        rect("head", shade, 7, bottom - 4, 8, 3);
        rect("head", main, 16, 10, 6, 2);
        rect("head", shade, 15, 12, 1, 4);
      }
    },
  };
}

export const chestnutShort = hair("hair.short-chestnut", ["#a96d48", "#7b4634", "#532d2d"], false);
export const inkBob = hair("hair.bob-ink", ["#5b5f86", "#3a3b5c", "#26263f"], true);
export const wheatBob = hair("hair.bob-wheat", ["#f3d289", "#d5a45a", "#a06f43"], true);

export const patrolCap: AvatarPart = {
  id: "hat.patrol",
  slot: "hat",
  draw({ facing, rect, round }) {
    round("head", "#334b80", 5, 0, 22, 7, 3);
    rect("head", "#4b68a0", 9, 1, 12, 2);
    rect("head", "#22325c", 7, 6, 18, 2);
    rect("head", "#e9b659", 7, 6, 18, 1);
    if (facing === "front") {
      rect("head", "#1b2036", 8, 8, 16, 2);
      rect("head", "#f2c868", 14, 2, 4, 4);
      rect("head", "#fff0b8", 15, 3, 2, 1);
    }
    if (facing === "side") rect("head", "#1b2036", 19, 8, 9, 2);
  },
};

export const roundGlasses: AvatarPart = {
  id: "glasses.round",
  slot: "glasses",
  draw({ facing, rect }) {
    if (facing === "back") return;
    for (const x of facing === "front" ? [10, 17] : [19]) {
      rect("head", "#54382f", x, 13, 5, 1);
      rect("head", "#54382f", x, 18, 5, 1);
      rect("head", "#54382f", x, 13, 1, 6);
      rect("head", "#54382f", x + 4, 13, 1, 6);
    }
    if (facing === "front") rect("head", "#54382f", 15, 15, 2, 1);
  },
};

export const TOWNSFOLK_LOOKS: readonly (readonly AvatarPart[])[] = [
  [base, calmFace, townCoat, boots, wheatBob],
  [base, calmFace, forestCoat, boots, inkBob, roundGlasses],
];
