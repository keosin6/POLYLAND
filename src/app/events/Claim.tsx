"use client";

import { useRef, useState, useTransition } from "react";
import ui from "@/ui/controls.module.css";
import { fx } from "@/ui/fx";
import { claim } from "./actions";
import styles from "./events.module.css";

export function Claim({ id, title, ready }: { id: string; title: string; ready: number }) {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<{ error: boolean; text: string } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const press = () => start(async () => {
    try {
      const { claimed, message } = await claim(id);
      if (message) return setResult({ error: true, text: message });
      const points = claimed.reduce((sum, c) => sum + c.points, 0), items = claimed.flatMap((c) => c.items);
      if (claimed.length) fx.cheer(box.current?.closest("section"), items.length ? 3 : 2);
      setResult({ error: false, text: claimed.length ? `${points.toLocaleString("ko-KR")}포인트를 받았어요.${items.length ? ` 함께 온 선물: ${items.join(", ")}. 의상실에서 바로 쓸 수 있어요.` : ""}` : "이미 받은 보상이에요." });
    } catch {
      setResult({ error: true, text: "서버에 연결하지 못했어요. 다시 눌러 주세요. 두 번 받지는 않아요." });
    }
  });
  return (
    <div ref={box} className={styles.claim}>
      {ready > 0 && <button type="button" className={ui.primary} onClick={press} disabled={pending} aria-label={`${title} 보상 ${ready}개 받기`}>{pending ? "선물을 꺼내는 중" : `보상 ${ready}개 받기`}</button>}
      {result && <p className={result.error ? ui.error : undefined} role={result.error ? "alert" : "status"}>{result.text}</p>}
    </div>
  );
}
