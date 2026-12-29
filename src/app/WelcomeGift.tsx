"use client";

import { useRef, useState, useTransition } from "react";
import { fx } from "@/ui/fx";
import { sfx } from "@/ui/sound";
import Link from "@/ui/Link";
import { takeWelcomeGift } from "./events/actions";
import styles from "./page.module.css";

/** 광장에 처음 온 사람이 받는 선물. 받은 뒤에는 그 화면에 있는 동안 뽑기로 가는 길을 보여 준다. */
export function WelcomeGift({ waiting, points }: { waiting: boolean; points: number }) {
  const [state, setState] = useState<"idle" | "got" | "failed">("idle"), [pending, start] = useTransition();
  const box = useRef<HTMLLIElement>(null), amount = `${points.toLocaleString("ko-KR")}포인트`;
  if (!waiting && state !== "got") return null;
  const press = () => start(async () => {
    try {
      await takeWelcomeGift();
      fx.cheer(box.current, 3);
      sfx("coins", { wait: 0.9 });
      setState("got");
    } catch {
      setState("failed");
    }
  });
  return (
    <li ref={box} data-call className={styles.welcome}>
      {state === "got"
        ? <><span role="status">{amount}를 받았어요</span> <Link href="/gacha">상자 열러 가기</Link></>
        : <>첫 접속 선물 <button type="button" className={styles.gift} onClick={press} disabled={pending}>{pending ? "꺼내는 중" : state === "failed" ? "다시 받기" : `${amount} 받기`}</button></>}
    </li>
  );
}
