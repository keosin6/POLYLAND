import { AvatarPreview } from "@/ui/AvatarPreview";
import { PixelIcon } from "@/ui/PixelIcon";
import styles from "./duel.module.css";

const DOTS: Readonly<Record<string, string>> = { 백: "#f3ead8", 흑: "#0e0c14", 초: "#4f9a68", 한: "#c1483c" };
interface Props { name: string; items?: string[]; color?: string; tally?: string; active: boolean; left?: number }
export const Player = ({ name, items, color, tally, active, left }: Props) => (
  <div className={styles.player} data-active={active || undefined}>
    <span className={styles.face}>{items ? <AvatarPreview items={items} scale={2} scenery animated /> : <PixelIcon name="duel" size={48} />}</span>
    <p><strong>{name}</strong><span>{color && <i style={{ background: DOTS[color] }} />}{[color, tally].filter(Boolean).join(", ")}</span></p>
    {active && left !== undefined && <b data-hurry={left <= 10 || undefined}>{left}초</b>}
  </div>
);
