import type { ReactNode } from "react";
import { requireUser } from "@/modules/auth/session";
import { ChatBox } from "./ChatBox";
import { Dock } from "./Dock";
import { DESTINATIONS } from "./navigation";
import { isIconName, PixelIcon } from "./PixelIcon";
import { SoundButton } from "./SoundButton";
import styles from "./section.module.css";

/** 광장 밖 화면의 공통 틀. 조직원만 볼 수 있다. href는 아래 메뉴에서 켜 둘 항목이다. */
export async function SectionPage({ href, children, chat = false, ...own }: { href: string; children: ReactNode; title?: string; summary?: string; icon?: string; /** 여럿이 함께하는 화면이라 채팅을 둔다. */ chat?: boolean }) {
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
          <SoundButton />
        </div>
      </header>
      <main className={styles.content}>{children}</main>
      {chat && <ChatBox asks />}
      <div className={styles.dock}><Dock current={href} /></div>
    </div>
  );
}
