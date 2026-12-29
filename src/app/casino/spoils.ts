import { fx, HUES, pointIn } from "@/ui/fx";
import { sfx } from "@/ui/sound";

/** 판이 끝났을 때의 효과. 딴 배수가 클수록 화려하고, 잃었을 때는 짧게 끝낸다. */
export function showSpoils(stage: Element | null, { multiplier, bet, payout }: { multiplier: number; bet: number; payout: number }) {
  if (multiplier <= 1) {
    sfx(multiplier ? "stop" : "lose");
    if (!multiplier) fx.puff(pointIn(stage, 0.5, 0.55), 10);
    return;
  }
  const level = multiplier >= 10 ? 3 : multiplier >= 3 ? 2 : 1, middle = pointIn(stage, 0.5, 0.5);
  fx.cheer(stage, level);
  fx.coins(middle, 10 + level * 10);
  if (level > 1) { fx.shake(stage, 3 + level * 2, 200 + level * 90); fx.coins(pointIn(stage, 0.2, 0.7), 8 * level, 0.25); fx.coins(pointIn(stage, 0.8, 0.7), 8 * level, 0.4); }
  if (level === 3) for (let i = 0; i < 4; i++) fx.burst(pointIn(stage, 0.15 + i * 0.23, -0.05), { n: 10, shape: "coin", colors: HUES.gold, speed: 160, size: 5, fall: 900, to: Math.PI / 2, wide: 1, life: 1.6, wait: 0.3 + i * 0.16 });
  fx.word(pointIn(stage, 0.5, 0.42), bet ? `+${payout - bet}포인트!` : `${Number(multiplier.toFixed(2))}배!`, { size: 26 + level * 11, life: 900 + level * 350 });
}
