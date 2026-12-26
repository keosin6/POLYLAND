import { cardName, rankOf, RANK_NAMES, SUITS, suitOf } from "@/modules/casino/cards";
import { hwatuName, isBright, isMain, monthOf } from "@/modules/casino/seotda";
import styles from "./cards.module.css";

/** 트럼프 한 장. null이면 뒷면이다. */
export function Card({ card }: { card: number | null }) {
  if (card === null) return <span className={styles.card} data-back role="img" aria-label="덮인 카드" />;
  const suit = suitOf(card);
  return <span className={styles.card} data-red={suit === 1 || suit === 2 || undefined} role="img" aria-label={cardName(card)}><b>{RANK_NAMES[rankOf(card)]}</b><i>{SUITS[suit]![0]}</i></span>;
}

/** 달마다의 무늬. 9x9 점 그림이며 글자마다 색이 다르다. */
const FLOWERS: readonly (readonly string[])[] = [
  ["....g....", "...ggg...", "..ggggg..", "...ggg...", "..ggggg..", ".ggggggg.", "....n....", "....n....", "...nnn..."],
  ["......rr.", ".....rryr", "n.....rr.", ".n..rr...", "..nrryr..", "..n.rr...", "...n.rr..", "...nrryr.", "....nrr.."],
  ["..pp.pp..", ".ppppppp.", ".pprprpp.", "..ppppp..", ".pppyppp.", ".pprprpp.", "..pp.pp..", "....n....", "...nn...."],
  ["n.......n", ".nnnnnnn.", ".g.g.g.g.", ".v.v.v.v.", ".v.v.v.v.", ".v.v.v.v.", "...v...v.", "...v.....", "........."],
  ["....v....", "..v.v.v..", "..vvvvv..", "...vyv...", "....g....", "..g.g.g..", "..g.g.g..", "...ggg...", "....g...."],
  ["..rrrrr..", ".rrpprrr.", ".rpyyprr.", ".rpyyprr.", ".rrpprrr.", "..rrrrr..", ".g..g..g.", ".gg.g.gg.", "...ggg..."],
  ["n..r...r.", ".n.gr.g..", "..ng.gr..", ".r.ngg...", "..ggng.r.", ".rg.gn.g.", "..r.g.ng.", "....rg.n.", "........n"],
  ["...yyy...", "..yyyyy..", ".yyyyyyy.", ".yyyyyyy.", "..yyyyy..", "...yyy...", "kk.....kk", "kkkk.kkkk", "kkkkkkkkk"],
  ["...y.y...", ".y.yyy.y.", "..yyyyy..", ".yyyoyyy.", "..yyyyy..", ".y.yyy.y.", "...ygy...", "..g.g.g..", "...ggg..."],
  ["....r....", ".r..r..r.", ".rr.r.rr.", "..rrrrr..", "rrrrorrrr", "..rrrrr..", ".rr.n.rr.", "....n....", "....n...."],
];
const INK: Readonly<Record<string, string>> = { g: "#4f7446", n: "#6b4636", r: "#c1483c", p: "#e79aa4", v: "#76559a", y: "#e2ab3f", o: "#c4682f", k: "#3a3346" };

/** 화투 한 장. 광에는 노란 표시를, 앞장에는 붉은 띠를 넣는다. */
export function Hwatu({ card }: { card: number | null }) {
  if (card === null) return <span className={styles.hwatu} data-back role="img" aria-label="덮인 화투" />;
  const month = monthOf(card);
  return (
    <span className={styles.hwatu} data-main={isMain(card) || undefined} role="img" aria-label={hwatuName(card)}>
      <b>{month}</b>
      <svg viewBox="0 0 9 9" shapeRendering="crispEdges" aria-hidden="true">{FLOWERS[month - 1]!.flatMap((row, y) => [...row].map((c, x) => (c === "." ? null : <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={INK[c]} />)))}</svg>
      {isBright(card) && <i>광</i>}
    </span>
  );
}
