"use client";

import { useRouter } from "next/navigation";
import { startTransition, useOptimistic, type MouseEvent } from "react";
import Link from "@/ui/Link";
import styles from "./hall.module.css";

/** 지금 고른 값. 빈 값은 주소에 넣지 않는다. 고른 것을 비우는 탭은 빈 글자를 준다. undefined는 서버에서 건너올 때 사라진다. */
export interface Choice { game?: string; mode?: string; period?: string }
interface Tab { id: string; title: string; to: Choice }
export interface TabGroup { label: string; by: keyof Choice; tabs: readonly Tab[] }

const hrefOf = (choice: Choice) => {
  const params = new URLSearchParams((["game", "mode", "period"] as const).flatMap((key) => { const value = choice[key]; return value && value !== "all" ? [[key, value]] : []; }));
  return params.size ? `/hall?${params}` : "/hall";
};

/** 앞서 누른 탭의 화면이 오기 전에 다른 탭을 눌러도, 둘 다 고른 것으로 친다. */
export function Filters({ choice, groups }: { choice: Choice; groups: readonly TabGroup[] }) {
  const router = useRouter();
  const [now, pick] = useOptimistic(choice, (old: Choice, next: Choice) => ({ ...old, ...next }));
  const go = (e: MouseEvent, to: Choice) => {
    // 새 창으로 여는 누르기는 브라우저에 맡긴다.
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    startTransition(() => { pick(to); router.push(hrefOf({ ...now, ...to }), { scroll: false }); });
  };
  return (
    <div className={styles.filters}>
      {groups.map(({ label, by, tabs }) => (
        <nav key={label} className={styles.tabs} aria-label={label}>
          {tabs.map((t) => <Link key={t.id} href={hrefOf({ ...now, ...t.to })} aria-current={(now[by] ?? "") === t.to[by] ? "true" : undefined} onClick={(e) => go(e, t.to)}>{t.title}</Link>)}
        </nav>
      ))}
    </div>
  );
}
