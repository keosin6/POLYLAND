import type { ReactNode } from "react";
import { requireUser } from "@/modules/auth/session";
import { Dock } from "./Dock";
import { DESTINATIONS } from "./navigation";
import { isIconName, PixelIcon } from "./PixelIcon";
import styles from "./section.module.css";

/** 광장 밖 화면의 공통 틀. 조직원만 볼 수 있다. href는 아래 메뉴에서 켜 둘 항목이다. */
export async function SectionPage({ href, children, ...own }: { href: string; children: ReactNode; title?: string; summary?: string; icon?: string }) {
  await requireUser();
  const home = DESTINATIONS.find((d) => d.href === href);
  const title = own.title ?? home?.title, summary = own.summary ?? home?.summary;
  const icon = own.icon && isIconName(own.icon) ? own.icon : (home?.icon ?? "plaza");
  return (
    <div className={styles.page}>
      <header className={styles.masthead}>
        <div className={styles.eaves} aria-hidden="true" />
        <div className={styles.title}>
          <PixelIcon name={icon} size={48} />
          <div>
            <h1>{title}</h1>
            <p>{summary}</p>
          </div>
        </div>
      </header>
      <main className={styles.content}>{children}</main>
      <div className={styles.dock}><Dock current={href} /></div>
    </div>
  );
}

/** 아직 열리지 않은 화면에 무엇이 들어올지 알린다. 가짜 데이터는 보여 주지 않는다. */
export function Upcoming({ features }: { features: readonly (readonly [name: string, detail: string])[] }) {
  return (
    <section>
      <h2 className={styles.heading}>아직 문을 열지 않았어요</h2>
      <p className={styles.lead}>이곳에는 다음 기능이 들어올 예정이에요.</p>
      <dl className={styles.features}>
        {features.map(([name, detail]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{detail}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
