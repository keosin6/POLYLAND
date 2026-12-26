"use client";

import { useEffect, useRef, useState } from "react";
import ui from "@/ui/controls.module.css";
import { QUALITIES, QUALITY_NAMES, type Quality, type QualityChoice } from "./quality";
import map from "./map.module.css";
import styles from "./quality.module.css";

const ABOUT: Record<QualityChoice, string> = { auto: "이 기기에 맞춰 저절로 골라요", high: "그림자와 흐림 효과를 모두 켜요", medium: "먼 곳의 흐림 효과를 꺼요", low: "그림자를 끄고 가장 가볍게 그려요" };

export function QualityPanel({ choice, now, report, onChoose, onClose }: { choice: QualityChoice; now: Quality; report: { device: string; software: boolean; fps: number }; onChoose(choice: QualityChoice): void; onClose(): void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} className={`${map.map} ${styles.panel}`} aria-labelledby="quality-title" onClose={onClose}>
      <header>
        <h2 id="quality-title">광장 화질</h2>
        <button type="button" className={ui.secondary} onClick={() => ref.current?.close()}>닫기</button>
      </header>
      <fieldset className={styles.choices}>
        <legend>끊기면 낮은 화질을 골라 주세요</legend>
        {(["auto", ...QUALITIES] as const).map((q) => (
          <label key={q}><input type="radio" name="quality" checked={choice === q} onChange={() => onChoose(q)} /><span><strong>{QUALITY_NAMES[q]}{q === "auto" && choice === "auto" ? ` (지금은 ${QUALITY_NAMES[now]})` : ""}</strong>{ABOUT[q]}</span></label>
        ))}
      </fieldset>
      <dl className={styles.device}>
        <div><dt>1초에 그린 장면</dt><dd>{report.fps ? `${report.fps}번` : "재는 중"}</dd></div>
        <div><dt>그래픽 장치</dt><dd>{report.device}</dd></div>
      </dl>
      <p>계속 끊기면 이 화면을 찍어 운영진에게 보내 주세요.</p>
    </dialog>
  );
}

/** 브라우저의 그래픽 가속이 꺼져 있으면 어떤 화질로도 느리다. 켜는 방법을 알려 준다. */
export function SoftwareNotice() {
  const [open, setOpen] = useState(true);
  if (!open) return null;
  return (
    <div className={styles.software} role="status">
      <p><strong>이 브라우저는 그래픽 카드를 쓰지 않고 있어요</strong>그래서 광장이 많이 끊길 수 있어요. 크롬이나 엣지의 설정에서 &lsquo;그래픽 가속&rsquo;을 찾아 켜고 브라우저를 다시 시작해 주세요.</p>
      <button type="button" className={ui.secondary} onClick={() => setOpen(false)}>닫기</button>
    </div>
  );
}
