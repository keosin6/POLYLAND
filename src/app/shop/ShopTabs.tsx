import Link from "@/ui/Link";
import { PixelIcon } from "@/ui/PixelIcon";
import styles from "./shop.module.css";

const TABS = [
  { href: "/shop", icon: "shop", title: "상점", note: "마음에 드는 아이템을 골라 사요" },
  { href: "/shop/boxes", icon: "box", title: "랜덤 상자", note: "여기서만 나오는 머리와 옷이 있어요" },
] as const;

/** 상점과 랜덤 상자를 오가는 큰 탭. */
export function ShopTabs({ current }: { current: (typeof TABS)[number]["href"] }) {
  return (
    <nav className={styles.shopTabs} aria-label="상점 메뉴">
      {TABS.map(({ href, icon, title, note }) => (
        <Link key={href} href={href} aria-current={href === current ? "page" : undefined}>
          <PixelIcon name={icon} size={36} />
          <span><strong>{title}</strong><small>{note}</small></span>
        </Link>
      ))}
    </nav>
  );
}
