"use client";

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
  const open = view.open.length === 2 ? [] : view.open;
  const flip = (i: number) => { if (!busy && !view.over && !view.matched.includes(i) && !open.includes(i)) void submit({ card: i }); };
  return (
    <div className={play.game}>
      <div className={play.bar}><p>뒤집은 횟수 <strong data-testid="score">{view.turns}</strong> <span>맞춘 짝 {view.matched.length / 2} / {view.cards.length / 2}</span></p></div>
      <div className={styles.table} data-width={width} role="group" aria-label="카드" onKeyDown={onKeyDown}>
        {view.cards.map((face, i) => (
          <button key={i} type="button" {...cell(i)} data-face={face ?? undefined} data-tint={face === null ? undefined : face % 6} data-matched={view.matched.includes(i) || undefined} aria-label={`${i + 1}번 카드 ${face === null ? "덮임" : FACES[face]![1]}`} onClick={() => flip(i)}>
            {face !== null && <PixelIcon key="face" name={FACES[face]![0]} size={48} />}
          </button>
        ))}
      </div>
    </div>
  );
}
