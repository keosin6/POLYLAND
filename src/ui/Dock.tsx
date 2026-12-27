import Link from "@/ui/Link";
import { DESTINATIONS } from "./navigation";
import { PixelIcon, type IconName } from "./PixelIcon";
import styles from "./dock.module.css";

const [arcade, ...rest] = DESTINATIONS;
/** 노는 곳 셋(오락실, 대결장, 도박장)을 나란히 둔다. */
const LINKS: readonly { href: string; title: string; short?: string; icon: IconName }[] = [
  { href: "/", title: "광장", icon: "plaza" }, arcade!, { href: "/duel", title: "대결장", icon: "duel" }, { href: "/casino", title: "도박장", icon: "casino" }, ...rest, { href: "/gacha", title: "뽑기", icon: "box" },
];

export function Dock({ current }: { current: string }) {
  return (
    <nav className={styles.dock} aria-label="주 메뉴">
      <ul>
        {LINKS.map(({ href, title, short, icon }) => (
          <li key={href}>
            <Link href={href} aria-current={href === current ? "page" : undefined}>
              <PixelIcon name={icon} size={24} />
              <span>{short ?? title}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
