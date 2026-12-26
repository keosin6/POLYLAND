import { lookFromItems, STARTER_BASICS, STARTER_HAIR, STARTER_OUTFITS } from "@/modules/avatar/catalog";
import { composeAvatar, FRAME_H, FRAME_W, GROUND_Y, IDLE_FRAMES, loadSheets, PAD_X, WALK_FRAMES } from "@/modules/avatar/sprite";

export const CHASE_W = 240, CHASE_H = 96;
const FLOOR = 84, SIDE = 2;
const OFFICER = [...STARTER_BASICS, STARTER_HAIR[0]!, STARTER_OUTFITS[0]].map((item) => item.id);

export interface ChaseState { time: number; moving: boolean; /** 1이면 멀리 달아났고, 음수면 붙잡히기 직전이다. */ lead: number }

/** 밤 골목에서 내 캐릭터를 경찰 둘이 쫓는 그림 */
export async function createChase(ctx: CanvasRenderingContext2D, items: readonly string[]) {
  const looks = [lookFromItems(items), lookFromItems(OFFICER)] as const;
  await Promise.all(looks.map(loadSheets));
  const [me, officer] = looks.map((look) => composeAvatar(look)) as [HTMLCanvasElement, HTMLCanvasElement];
  ctx.imageSmoothingEnabled = false;
  let shown = 0;
  return ({ time, moving, lead }: ChaseState) => {
    shown += (lead - shown) * 0.12;
    const run = moving ? time * 90 : 0, rect = (c: string, x: number, y: number, w: number, h: number) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
    rect("#232a4a", 0, 0, CHASE_W, CHASE_H);
    // 멀리 있는 지붕과 가까운 벽이 다른 빠르기로 지나간다.
    for (let i = -1; i < 7; i++) { const x = i * 46 - ((run * 0.3) % 46), h = 26 + ((i + 1 + Math.floor((run * 0.3) / 46)) * 37) % 18; rect("#303a60", x, 52 - h, 40, 60); rect("#f0b95f", x + 8, 58 - h, 4, 5); rect("#4b5680", x + 22, 58 - h, 4, 5); }
    for (let i = -1; i < 9; i++) { const x = i * 32 - (run % 32); rect("#5a3b48", x, 48, 31, 26); rect("#6d4a55", x, 48, 31, 3); rect("#4a303c", x + 14, 56, 1, 8); }
    rect("#40384e", 0, 74, CHASE_W, 22);
    for (let i = -1; i < 9; i++) rect("#544b63", i * 32 - (run % 32), 86, 14, 2);
    // 순찰차 불빛. 눈이 아프지 않게 1초에 한 번씩만 바뀐다.
    const blue = Math.floor(time) % 2 === 0;
    ctx.fillStyle = blue ? "rgb(110 150 220 / 0.14)" : "rgb(220 110 90 / 0.14)";
    ctx.fillRect(0, 0, CHASE_W, CHASE_H);
    const draw = (sheet: HTMLCanvasElement, x: number, phase: number) => {
      const frames = moving ? WALK_FRAMES : IDLE_FRAMES, frame = frames[Math.floor(time * (moving ? 11 : 1.6) + phase) % frames.length]!;
      ctx.fillStyle = "rgb(20 12 30 / 0.4)";
      ctx.fillRect(Math.round(x) + 9, FLOOR - 1, 14, 3);
      ctx.drawImage(sheet, frame * FRAME_W, SIDE * FRAME_H, FRAME_W, FRAME_H, Math.round(x) - PAD_X, FLOOR - GROUND_Y, FRAME_W, FRAME_H);
    };
    draw(officer, 10, 0);
    draw(officer, 40, 1);
    draw(me, Math.max(62, 112 + shown * 80), 2);
  };
}
