import Link from "@/ui/Link";
import { DESTINATIONS } from "./navigation";
import { PixelIcon, type IconName } from "./PixelIcon";
import styles from "./dock.module.css";

const [arcade, ...rest] = DESTINATIONS;
/** 아래 메뉴는 건물 안으로 바로 들어간다. 목록 화면은 방 안의 "목록"에서 연다. href는 지금 있는 곳을 켜 두는 데 쓴다.
 * 노는 곳 셋(오락실, 대결장, 도박장)을 나란히 둔다. */
const LINKS: readonly { href: string; inside?: string; title: string; short?: string; icon: IconName }[] = [
  { href: "/", title: "광장", icon: "plaza" }, arcade!, { href: "/duel", inside: "/duel/inside", title: "대결장", icon: "duel" }, { href: "/casino", inside: "/casino/inside", title: "도박장", icon: "casino" }, ...rest, { href: "/gacha", inside: "/gacha/inside", title: "뽑기", icon: "box" },
];

export function Dock({ current }: { current: string }) {
  return (
    <nav className={styles.dock} aria-label="주 메뉴">
      <ul>
        {LINKS.map(({ href, inside, title, short, icon }) => (
          <li key={href}>
            <Link href={inside ?? href} data-door aria-current={href === current ? "page" : undefined}>
              <PixelIcon name={icon} size={24} />
              <span>{short ?? title}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
