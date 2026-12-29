"use client";

import { useRef } from "react";
import { fx, HUES } from "@/ui/fx";
import { sfx, stair } from "@/ui/sound";
import { useChange } from "@/ui/useChange";
import { PixelIcon, type IconName } from "@/ui/PixelIcon";
import play from "../play/play.module.css";
import { useGrid } from "../play/grid";
import { useTurns } from "../play/turn";
import type { GameViewProps } from "../views";
import { LEVELS, type MemoryView } from "./core";
import styles from "./view.module.css";

const FACES: readonly (readonly [IconName, string])[] = [
  ["arcade", "오락기"], ["cat", "고양이"], ["hall", "트로피"], ["collection", "책"], ["reaction", "등불"], ["fishing", "물고기"], ["whack-a-mole", "두더지"], ["snake", "뱀"], ["plaza", "집"],
  ["shop", "가게"], ["avatar", "순찰대원"], ["flag", "깃발"], ["solitaire", "카드"], ["missions", "수첩"], ["mine", "지뢰"], ["endless-run", "운동화"], ["typing", "자판"], ["bubble-shooter", "방울"],
];

export default function MemoryCardsView(props: GameViewProps) {
  const { view, busy, submit } = useTurns<MemoryView>(props);
  const { width } = LEVELS[view.level];
  const { cell, onKeyDown } = useGrid(width, view.cards.length);
  const table = useRef<HTMLDivElement>(null);
  useChange(view, (now, before) => {
    const card = (i: number) => table.current?.children[i], fresh = now.matched.filter((i) => !before.matched.includes(i));
    if (now.open.length > before.open.length || (now.open.length && !before.open.length) || fresh.length) sfx("card");
    if (fresh.length) sfx("good", { wait: 0.08, pitch: stair(now.matched.length / 2 - 1) });
    fresh.forEach((i, k) => {
      fx.burst(card(i), { n: 16, shape: "star", colors: HUES.star, speed: 300, size: 4, fall: 120, life: 0.8, wait: k * 0.08 });
      fx.burst(card(i), { n: 8, shape: "paper", colors: HUES.party, speed: 320, size: 3, life: 1, wait: k * 0.08 });
      fx.ring(card(i), HUES.gold[1], 70, { wait: k * 0.08 });
      fx.pop(card(i), 1.12);
    });
    if (fresh.length) fx.word(card(fresh.at(-1)!), "짝!", { size: 28, life: 700 });
    else if (now.open.length === 2 && now.turns > before.turns) { sfx("wrong", { wait: 0.12, loud: 0.7 }); for (const i of now.open) fx.shake(card(i), 4, 220); }
    if (now.over && !before.over) { fx.cheer(table.current, 3); fx.word(table.current, "모두 맞혔어요!", { size: 40, life: 1500, wait: 0.2 }); }
  });
  const open = view.open.length === 2 ? [] : view.open;
  const flip = (i: number) => { if (!busy && !view.over && !view.matched.includes(i) && !open.includes(i)) void submit({ card: i }); };
  return (
    <div className={play.game}>
      <div className={play.bar}><p>뒤집은 횟수 <strong data-testid="score">{view.turns}</strong> <span>맞춘 짝 {view.matched.length / 2} / {view.cards.length / 2}</span></p></div>
      <div ref={table} className={styles.table} data-width={width} role="group" aria-label="카드" onKeyDown={onKeyDown}>
        {view.cards.map((face, i) => (
          <button key={i} type="button" {...cell(i)} data-face={face ?? undefined} data-tint={face === null ? undefined : face % 6} data-matched={view.matched.includes(i) || undefined} aria-label={`${i + 1}번 카드 ${face === null ? "덮임" : FACES[face]![1]}`} onClick={() => flip(i)}>
            {face !== null && <PixelIcon key="face" name={FACES[face]![0]} size={48} />}
          </button>
        ))}
      </div>
    </div>
  );
}
