import { TEAMS } from "@/modules/yut/config";
import { CENTER, DONE, HOME, THROW_NAMES, WAIT, type Option } from "@/modules/yut/rules";
import { PixelDots } from "@/ui/Pixels";
import { HORSE, horseColors } from "../art";
import styles from "../yut.module.css";

const NEAR = 24, FAR = 216, STEP = (FAR - NEAR) / 5, THIRD = (FAR - NEAR) / 6;
/** 칸이 놓인 자리 */
export function spotOf(at: number): [x: number, y: number] {
  if (at <= 5) return [FAR, FAR - STEP * at];
  if (at <= 10) return [FAR - STEP * (at - 5), NEAR];
  if (at <= 15) return [NEAR, NEAR + STEP * (at - 10)];
  if (at <= HOME) return [NEAR + STEP * (at - 15), FAR];
  if (at <= 25) return [FAR - THIRD * (at - 20), NEAR + THIRD * (at - 20)];
  const n = at <= 27 ? at - 25 : at - 24;
  return [NEAR + THIRD * n, NEAR + THIRD * n];
}
const SPOTS = [...Array.from({ length: 20 }, (_, i) => i + 1), 21, 22, CENTER, 24, 25, 26, 27, 28, 29];
const BIG = [5, 10, 15, HOME, CENTER];

interface Props { board: readonly (readonly number[])[]; /** 고를 수 있는 움직임. 내 차례일 때만 넘긴다. */ options: readonly Option[]; team: number; onPick(option: Option): void }

export function Board({ board, options, team, onPick }: Props) {
  return (
    <svg className={styles.board} viewBox="0 0 240 240" shapeRendering="crispEdges" role="group" aria-label="말판">
      <rect width="240" height="240" fill="#d9b67c" />
      {Array.from({ length: 30 }, (_, i) => <rect key={i} y={i * 8} width="240" height="1" fill="#c9a268" />)}
      <rect x="4" y="4" width="232" height="232" fill="none" stroke="#8a4a4a" strokeWidth="4" />
      <g stroke="#7a4b36" strokeWidth="2" fill="none"><rect x={NEAR} y={NEAR} width={FAR - NEAR} height={FAR - NEAR} /><path d={`M${NEAR} ${NEAR}L${FAR} ${FAR}M${FAR} ${NEAR}L${NEAR} ${FAR}`} /></g>
      {SPOTS.map((at) => {
        const [x, y] = spotOf(at), r = BIG.includes(at) ? 11 : 7;
        return <g key={at} transform={`translate(${Math.round(x)} ${Math.round(y)})`}><path d={`M${-r + 2} ${-r}H${r - 2}V${-r + 2}H${r}V${r - 2}H${r - 2}V${r}H${-r + 2}V${r - 2}H${-r}V${-r + 2}H${-r + 2}Z`} fill="#7a4b36" /><rect x={-r + 2} y={-r + 2} width={r * 2 - 4} height={r * 2 - 4} fill={at === HOME ? "#f0b95f" : BIG.includes(at) ? "#f6ddb0" : "#f3e3c0"} />{r > 7 && <rect x={-r + 5} y={-r + 5} width={r * 2 - 10} height={r * 2 - 10} fill="none" stroke="#b07a4c" />}</g>;
      })}
      <text x={FAR - 22} y={FAR - 11} textAnchor="end" className={styles.home}>참먹이</text>
      {options.filter((o) => o.path.at(-1) !== DONE).map((o) => { const [x, y] = spotOf(o.path.at(-1)!); return <rect key={`${o.piece}${o.roll}`} className={styles.target} x={Math.round(x) - 12} y={Math.round(y) - 12} width="24" height="24" fill="none" stroke={TEAMS[team]!.color} strokeWidth="3" />; })}
      {board.map((side, t) => side.map((at, i) => {
        if (at === WAIT || at === DONE) return null;
        const [x, y] = spotOf(at), first = side.indexOf(at) === i, stack = side.filter((o) => o === at).length;
        const mine = t === team ? options.filter((o) => o.pieces.includes(i)) : [], act = first && mine[0];
        return (
          <g key={`${t}-${i}`} className={styles.piece} style={{ transform: `translate(${Math.round(x)}px, ${Math.round(y)}px)`, visibility: first ? undefined : "hidden" }}
            {...(act && { role: "button", tabIndex: 0, "aria-label": `${THROW_NAMES[act.roll]}로 이 말 옮기기`, "data-act": true, onClick: () => onPick(act), onKeyDown: (e: React.KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPick(act); } } })}>
            <rect x="-12" y="-18" width="24" height="26" fill="transparent" />
            <g transform="translate(-11 -17) scale(1.6)"><PixelDots rows={HORSE} colors={horseColors(TEAMS[t]!)} /></g>
            {stack > 1 && <><rect x="5" y="-21" width="13" height="13" fill="#231a2a" /><text x="11.5" y="-10.5" textAnchor="middle" className={styles.stack}>{stack}</text></>}
          </g>
        );
      }))}
    </svg>
  );
}
