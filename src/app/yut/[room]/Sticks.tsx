import { THROW_NAMES, type Sticks as Four, type Throw } from "@/modules/yut/rules";
import styles from "../yut.module.css";

/** 윷가락 하나. 배는 희고 평평하며, 등은 갈색에 가위표가 있다. */
function Stick({ flat, marked }: { flat: boolean; marked: boolean }) {
  return (
    <svg viewBox="0 0 12 44" shapeRendering="crispEdges" aria-hidden="true">
      <path d="M3 0h6v1h2v2h1v38h-1v2H9v1H3v-1H1v-2H0V3h1V1h2z" fill="#3a2430" />
      <path d="M3 1h6v2h2v38H9v2H3v-2H1V3h2z" fill={flat ? "#f3dfb4" : "#93593a"} />
      {flat ? <path d="M3 3h2v38H3z" fill="#fff3d2" /> : <path d="M2 3h2v38H2z" fill="#b57a50" />}
      {flat ? marked && <path d="M3 20h1v1h1v1h2v-1h1v-1h1v2H8v1H7v1H5v-1H4v-1H3z" fill="#c1483c" /> : [9, 20, 31].map((y) => <path key={y} transform={`translate(4 ${y})`} d="M0 0h1v1H0zM3 0h1v1H3zM1 1h2v2H1zM0 3h1v1H0zM3 3h1v1H3z" fill="#3a2430" />)}
    </svg>
  );
}

export function Sticks({ sticks, value, rolling }: { sticks: Four; value: Throw | null; rolling: boolean }) {
  return (
    <div className={styles.sticks} data-rolling={rolling || undefined} role="img" aria-label={rolling ? "던지는 중" : value ? THROW_NAMES[value] : "윷가락"}>
      {sticks.map((flat, i) => <span key={i} style={{ "--n": i } as React.CSSProperties}><Stick flat={flat} marked={i === 0} /></span>)}
      <strong data-good={(value ?? 0) >= 4 || undefined}>{!rolling && value ? THROW_NAMES[value] : "\u00a0"}</strong>
    </div>
  );
}
