"use client";

import { useRef, useState } from "react";
import ui from "@/ui/controls.module.css";
import { fx, HUES, pointIn } from "@/ui/fx";
import { sfx, stair } from "@/ui/sound";
import { useChange } from "@/ui/useChange";
import play from "../play/play.module.css";
import { useTurns } from "../play/turn";
import type { GameViewProps } from "../views";
import { cardsAt, isLegal, isRed, rankOf, suitOf, type SolitaireInput, type SolitaireView, type Source, type Target } from "./core";
import styles from "./view.module.css";

const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
const SUITS = [["♠", "스페이드"], ["♥", "하트"], ["♦", "다이아몬드"], ["♣", "클로버"]] as const;
const nameOf = (card: number) => `${SUITS[suitOf(card)]![1]} ${RANKS[rankOf(card)]}`;

interface Pick { from: Source; n: number }

function Face({ card }: { card: number }) {
  return <span className={styles.face} data-red={isRed(card) || undefined}><b>{RANKS[rankOf(card)]}</b><i>{SUITS[suitOf(card)]![0]}</i></span>;
}

export default function SolitaireGame(props: GameViewProps) {
  const { view, busy, submit } = useTurns<SolitaireView>(props);
  const [pick, setPick] = useState<Pick | null>(null);
  const table = useRef<HTMLDivElement>(null);
  useChange(view, (now, before) => {
    sfx("card");
    // 앞의 세 자리는 더미, 버린 더미, 빈칸이다.
    now.foundations.forEach((n, suit) => {
      if (n <= before.foundations[suit]!) return;
      const el = table.current?.children[3 + suit];
      sfx("star", { pitch: stair(n - 1) });
      fx.burst(el, { n: 14, shape: "star", colors: HUES.gold, speed: 280, size: 3.4, life: 0.7 });
      fx.ring(el, HUES.gold[1], 60);
      fx.pop(el, 1.1);
      if (n === 13) { fx.cheer(el, 1); fx.word(el, "한 벌!", { size: 30, life: 1000 }); }
    });
    now.tableau.forEach((pile, col) => { if (pile.down < before.tableau[col]!.down) fx.burst(pointIn(table.current?.children[7 + col], 0.5, 0.9), { n: 7, shape: "star", colors: HUES.water, speed: 170, size: 2.6, life: 0.45 }); });
    if (now.won && !before.won) { fx.cheer(table.current, 3); for (let s = 0; s < 4; s++) fx.burst(table.current?.children[3 + s], { n: 30, shape: "paper", colors: s === 1 || s === 2 ? ["#c4553d", "#fff4e0", "#ef8d6c"] : ["#3a3550", "#fff4e0", "#7c7892"], speed: 700, size: 5, fall: 700, life: 2.2, wait: s * 0.25 }); fx.word(table.current, "모두 정리했어요!", { size: 42, life: 1700 }); }
  });
  const move = (input: SolitaireInput) => {
    if (busy || !isLegal(view, input)) return false;
    setPick(null);
    void submit(input);
    return true;
  };
  /** 고른 카드가 있으면 옮기고, 없거나 옮길 수 없으면 새로 고른다. 같은 카드를 다시 누르면 완성 칸으로 올린다. */
  const press = (from: Source, n: number, to: Target | null) => {
    const again = pick && pick.from === from && pick.n === n;
    if (again) {
      if (!move({ from, to: "f", n })) setPick(null);
      return;
    }
    if (pick && to !== null && move({ from: pick.from, to, n: pick.n })) return;
    setPick(cardsAt(view, from, n) ? { from, n } : null);
  };
  const lit = (from: Source, n: number) => !!pick && pick.from === from && n <= pick.n;
  return (
    <div className={styles.game}>
      <div className={play.bar}>
        <p>점수 <strong data-testid="score">{view.score}</strong> <span>{view.moves}번 움직임</span></p>
        <button type="button" className={ui.secondary} onClick={() => move("end")} disabled={busy || view.over}>여기서 끝내기</button>
      </div>
      <div ref={table} className={styles.table}>
        <button type="button" className={styles.card} data-back={view.stock > 0 || undefined} data-empty={!view.stock || undefined} aria-label={view.stock ? `덮인 더미 ${view.stock}장` : "버린 카드 되돌리기"} onClick={() => move("draw")}>{!view.stock && view.waste > 0 && <em>다시</em>}</button>
        <button type="button" className={styles.card} data-empty={view.wasteTop === null || undefined} data-picked={lit("w", 1) || undefined} aria-label={view.wasteTop === null ? "버린 더미 비어 있음" : `버린 더미 ${nameOf(view.wasteTop)}`} onClick={() => press("w", 1, null)}>{view.wasteTop !== null && <Face card={view.wasteTop} />}</button>
        <span />
        {view.foundations.map((count, suit) => {
          const from = `f${suit}` as Source, top = count ? suit * 13 + count - 1 : null;
          return (
            <button key={suit} type="button" className={styles.card} data-empty={top === null || undefined} data-picked={lit(from, 1) || undefined} aria-label={`${SUITS[suit]![1]} 완성 칸 ${count}장`} onClick={() => press(from, 1, "f")}>
              {top === null ? <em>{SUITS[suit]![0]}</em> : <Face card={top} />}
            </button>
          );
        })}
        {view.tableau.map((pile, col) => (
          <div key={col} className={styles.pile}>
            {!pile.down && !pile.up.length && <button type="button" className={styles.card} data-empty aria-label={`${col + 1}번 줄 비어 있음`} onClick={() => { if (pick) move({ from: pick.from, to: col, n: pick.n }); }} />}
            {Array.from({ length: pile.down }, (_, i) => <span key={`d${i}`} className={styles.card} data-back />)}
            {pile.up.map((card, i) => {
              const n = pile.up.length - i;
              return <button key={card} type="button" className={styles.card} data-picked={lit(col, n) || undefined} aria-label={`${col + 1}번 줄 ${nameOf(card)}`} onClick={() => press(col, n, col)}><Face card={card} /></button>;
            })}
          </div>
        ))}
      </div>
      {isLegal(view, "finish") && <button type="button" className={ui.primary} disabled={busy} onClick={() => move("finish")}>남은 카드 모두 올리기</button>}
      {view.won && <p role="status">카드 한 벌을 모두 정리했어요!</p>}
    </div>
  );
}
