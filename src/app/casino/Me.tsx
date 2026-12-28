"use client";

import { createContext, useContext, type ReactNode } from "react";
import { titleOf } from "@/modules/avatar/catalog";
import { AvatarPreview } from "@/ui/AvatarPreview";
import styles from "./casino.module.css";

interface Self { name: string; items: readonly string[] }
const MeContext = createContext<Self>({ name: "", items: [] });

/** 도박장의 모든 화면이 내 모습을 함께 쓴다. */
export const MeProvider = ({ name, items, children }: Self & { children: ReactNode }) => <MeContext value={{ name, items }}>{children}</MeContext>;

/** 배경 앞에 선 내 캐릭터. */
export function Me() {
  const { name, items } = useContext(MeContext);
  return (
    <section className={styles.me} aria-label="내 캐릭터">
      <AvatarPreview items={items} scale={2} scenery animated />
      <p><strong>{name}</strong>{titleOf(items)}</p>
    </section>
  );
}
