import { ellipse, mirror, type Point } from "./shading";
import { Z, type Brush, type DrawnPart } from "./sprite";

/** 몸에서 조금 벌린 왼팔. 오른팔은 뒤집어 쓴다. 옷소매도 같은 자리에 그린다. */
export const ARM: readonly Point[] = [[19.6, 28.6], [16.4, 30], [13.6, 34.4], [10.4, 39.4], [14.2, 42], [18, 37.4], [19.6, 33]];
export const SIDE_ARM: readonly Point[] = [[21.8, 30.4], [26, 30.4], [26.6, 41], [22.6, 41]];
export const LEGS = ["legL", "legR"] as const;
type Leg = (typeof LEGS)[number];
/** 높이 y에서 다리의 가운데. 앞에서 보면 발끝으로 갈수록 벌어진다. */
export const legX = (leg: Leg, side: boolean, y: number) => (side ? 23.6 : leg === "legL" ? 21.2 - (y - 39) * 0.13 : 26.8 + (y - 39) * 0.13);
/** 다리를 따라 위아래 너비가 다른 통. 바지, 양말, 장화가 함께 쓴다. */
export const legTube = (leg: Leg, side: boolean, from: number, to: number, top: number, bottom = top): Point[] => {
  const a = legX(leg, side, from), b = legX(leg, side, to);
  return [[a - top, from], [a + top, from], [b + bottom, to], [b - bottom, to]];
};

export const base: DrawnPart = {
  id: "base.default",
  slot: "base",
  draw(b) {
    const { facing, shape, colors: { skin } } = b, side = facing === "side";
    for (const leg of LEGS) {
      const z = side && leg === "legR" ? Z.body - 1 : Z.body;
      shape(leg, skin, legTube(leg, side, 40, 57, 2.1, 1.8), { z });
      shape(leg, "#8f8a9c", legTube(leg, side, 38.5, 43.5, 2.4), { z, grain: "cloth" });
    }
    shape("torso", "#e4d8c4", side ? [[20.5, 29], [27, 29], [27.5, 40], [20.5, 40]] : [[17.4, 30], [21, 29], [27, 29], [30.6, 30], [28.6, 36], [29.4, 40.5], [18.6, 40.5], [19.4, 36]], { grain: "cloth" });
    if (side) {
      shape("armL", skin, SIDE_ARM, { z: Z.arm - 1 });
      shape("armL", skin, ellipse(24.8, 42, 2, 2), { z: Z.hand });
      shape("armR", skin, ellipse(25.4, 42, 1.9, 2), { z: Z.behind });
    } else {
      for (const [arm, flip] of [["armL", false], ["armR", true]] as const) {
        const hand = [[10.6, 40], [13.8, 41.4], [15.4, 42.8], [14, 45], [10.4, 44], [8.8, 42]] as Point[];
        shape(arm, skin, flip ? mirror(ARM) : ARM, { z: Z.arm - 1 });
        shape(arm, skin, flip ? mirror(hand) : hand, { z: Z.hand });
      }
    }
    b.dot("torso", skin[4], side ? 15 : 14, 18, side ? 3 : 4, 2, Z.neck - 1);
    const head: Point[] = side
      ? [[17.5, 17], [24, 13], [30.4, 16.5], [31, 22], [30, 25.4], [26.5, 27.8], [20.5, 26.4], [17.3, 22.5]]
      : [[17, 17], [24, 13], [31, 17], [31.2, 22.2], [28.6, 26.2], [24, 28.2], [19.4, 26.2], [16.8, 22.2]];
    shape("head", skin, head, { z: Z.head, soft: true, lift: 0.12 });
    if (side) {
      // 옆모습은 머리카락 앞으로 얼굴의 끝만 보인다. 가장자리 그늘에 묻히지 않게 빛을 받는 면으로 칠한다.
      b.dot("head", skin[2], 17, 14, 4, 4, Z.head);
      b.dot("head", skin[1], 20, 14, 1, 3, Z.head);
      b.dot("head", skin[3], 20, 13, 1, 1, Z.head);
      b.dot("head", skin[3], 17, 18, 2, 1, Z.head);
    }
    if (facing === "front") for (const x of [16.6, 31.4]) shape("head", skin, ellipse(x, 22.4, 1.2, 1.9), { z: Z.head - 1 });
  },
};

const LASH = "#1d141c", WHITE = "#f8f3de", GREY = "#b9b9bb";

/** 눈 하나는 흰자(out)와 눈동자(iris) 두 칸이다. 줄 13은 속눈썹, 14~16은 눈, 17~18은 턱이다. */
type Eye = (b: Brush, out: number, iris: number, right: boolean) => void;
type Mouth = (b: Brush, x: number) => void;

export const face = (id: string, eye: Eye, mouth?: Mouth): DrawnPart => ({
  id,
  slot: "face",
  draw(b) {
    if (b.facing === "back") return;
    if (b.facing === "front") {
      eye(b, 13, 14, false);
      eye(b, 18, 17, true);
      b.dot("head", b.colors.skin[3], 15, 14);
      mouth?.(b, 15);
    } else {
      eye(b, 18, 19, true);
      mouth?.(b, 19);
    }
  },
});
export const lid = (b: Brush, out: number, iris: number, y: number) => { b.dot("head", LASH, out, y); b.dot("head", LASH, iris, y); };

const openEye: Eye = (b, out, iris) => {
  const [, , base, shade, deep] = b.colors.eyes, edge = out + Math.sign(out - iris);
  lid(b, out, iris, 13);
  if (b.facing === "front") b.dot("head", LASH, edge, 13);
  b.dot("head", GREY, out, 14);
  b.dot("head", WHITE, out, 15, 1, 2);
  b.dot("head", deep, iris, 14);
  b.dot("head", shade, iris, 15);
  b.dot("head", base, iris, 16);
};
const arcEye: Eye = (b, out, iris) => { b.dot("head", LASH, iris, 14); b.dot("head", LASH, out, 14); b.dot("head", LASH, out + Math.sign(out - iris), 15); if (b.facing === "front") b.dot("head", LASH, iris + Math.sign(iris - out), 15); };
const restEye: Eye = (b, out, iris) => { b.dot("head", b.colors.skin[4], out, 14); b.dot("head", b.colors.skin[4], iris, 14); lid(b, out, iris, 15); };
const sharpEye: Eye = (b, out, iris) => {
  const [, , base, , deep] = b.colors.eyes;
  lid(b, out, iris, 14);
  b.dot("head", LASH, out + (b.facing === "front" ? Math.sign(out - iris) : 0), 13);
  b.dot("head", WHITE, out, 15);
  b.dot("head", deep, iris, 15);
  b.dot("head", base, iris, 16);
  b.dot("head", b.colors.skin[3], out, 16);
};
const brightEye: Eye = (b, out, iris, right) => { openEye(b, out, iris, right); b.dot("head", WHITE, iris, 14); b.dot("head", LASH, out + (b.facing === "front" ? Math.sign(out - iris) : 0), 14); };

export const calmFace = face("face.calm", openEye);
export const smileFace = face("face.smile", arcEye, (b, x) => b.dot("head", "#a4473f", x, 17, b.facing === "front" ? 2 : 1));
export const sleepyFace = face("face.sleepy", restEye, (b, x) => b.dot("head", b.colors.skin[4], x, 17));
export const winkFace = face("face.wink", (b, out, iris, right) => (right ? arcEye : openEye)(b, out, iris, right), (b, x) => b.dot("head", "#a4473f", x, 17, b.facing === "front" ? 2 : 1));
export const sharpFace = face("face.sharp", sharpEye);
export const brightFace = face("face.bright", brightEye, (b, x) => b.dot("head", "#c0665a", x, 17, b.facing === "front" ? 2 : 1));
