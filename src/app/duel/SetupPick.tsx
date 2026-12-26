import { SETUPS } from "@/modules/duel/janggi";
import styles from "./duel.module.css";

const LETTER = { 4: "마", 5: "상" } as const;
/** 장기의 상차림 고르기 */
export const SetupPick = ({ value, onChange }: { value: string; onChange(id: string): void }) => (
  <label className={styles.setup}>내 상차림
    <select value={value} onChange={(e) => onChange(e.target.value)}>{SETUPS.map((s) => <option key={s.id} value={s.id}>{s.title} ({s.order.map((n) => LETTER[n]).join("")})</option>)}</select>
  </label>
);
