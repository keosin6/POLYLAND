import type { ReactNode } from "react";
import { requireUser } from "@/modules/auth/session";
import { Dock } from "./Dock";
import { DESTINATIONS } from "./navigation";
import { isIconName, PixelIcon } from "./PixelIcon";
import styles from "./section.module.css";

/** 광장 밖 화면의 공통 틀. 조직원만 볼 수 있다. */
export async function SectionPage({ href, children, ...own }: { href: string; children: ReactNode; title?: string; summary?: string; icon?: string }) {
  await requireUser();
  const section = { ...DESTINATIONS.find((d) => d.href === href)! };
  if (own.title) section.title = own.title;
  if (own.summary) section.summary = own.summary;
  if (own.icon && isIconName(own.icon)) section.icon = own.icon;
  return (
    <div className={styles.page}>
      <header className={styles.masthead}>
        <div className={styles.eaves} aria-hidden="true" />
        <div className={styles.title}>
          <PixelIcon name={section.icon} size={48} />
          <div>
            <h1>{section.title}</h1>
            <p>{section.summary}</p>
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
