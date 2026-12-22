import Link from "next/link";
import { DESTINATIONS } from "./navigation";
import { PixelIcon, type IconName } from "./PixelIcon";
import styles from "./dock.module.css";

const LINKS: readonly { href: string; title: string; short?: string; icon: IconName }[] = [{ href: "/", title: "광장", icon: "plaza" }, ...DESTINATIONS];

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
