import { drawBackdrop, BACKDROP_H, BACKDROP_W } from "@/modules/avatar/backdrops";
import { findItem, lookFromItems } from "@/modules/avatar/catalog";
import { composeAvatar, FRAME_H, FRAME_W, GROUND_Y } from "@/modules/avatar/sprite";
import { drawEffects } from "@/ui/effectCanvas";
import { paint } from "../pixels";
import { crop, LINEN, ONE } from "./goods";

const PAD = 4, SKY = 8, STILL_T = 1.7;
/** 한 가지 색으로 덮은 그림자 */
const shade = (source: HTMLCanvasElement, color: string) => paint(source.width, source.height, (ctx, w, h) => {
  const image = source.getContext("2d")!.getImageData(0, 0, w, h);
  for (let i = 3; i < image.data.length; i += 4) image.data[i] = image.data[i]! > 90 ? 255 : 0;
  ctx.putImageData(image, 0, 0); ctx.globalCompositeOperation = "source-in"; ctx.fillStyle = color; ctx.fillRect(0, 0, w, h);
});

export interface Specimen { canvas: HTMLCanvasElement; /** 어두운 칸에 넣어야 보이는 그림 */ night: boolean }

/** 전시실에 거는 아이템 하나. 움직이는 효과까지 한순간을 담고, 아직 없는 것은 그림자만 남긴다. */
export function specimen(id: string, owned: boolean): Specimen | null {
  const { slot } = findItem(id)!;
  if (slot === "background") return { night: true, canvas: paint(BACKDROP_W, BACKDROP_H, (ctx, w, h) => { drawBackdrop(ctx, id); if (!owned) { ctx.fillStyle = "rgba(38,33,62,.86)"; ctx.fillRect(0, 0, w, h); } }) };
  const bust = slot === "hair" || slot === "glasses", face = slot === "face", stand = slot === "effect";
  const look = lookFromItems(face ? ["hair.short-chestnut", id] : bust || stand ? [id, LINEN] : [id]), effects = look.effects ?? [];
  const night = owned && (face || effects.length > 0);
  const whole = paint(FRAME_W + PAD * 2, FRAME_H + SKY, (ctx) => {
    ctx.imageSmoothingEnabled = false;
    const cx = FRAME_W / 2 + PAD, floor = GROUND_Y + SKY;
    drawEffects(ctx, effects, "front", STILL_T, "behind", cx, floor);
    ctx.drawImage(composeAvatar(face || bust || stand ? look : { ...look, parts: look.parts.slice(1) }, ONE), PAD, SKY);
    drawEffects(ctx, effects, "front", STILL_T, "before", cx, floor);
  });
  const canvas = crop(whole, (face || bust) && !effects.length ? GROUND_Y - 13 + SKY : whole.height);
  return canvas && { night, canvas: owned ? canvas : shade(canvas, "#c7b084") };
}
