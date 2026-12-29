"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import ui from "./controls.module.css";
import { sfx, setSound, useSound } from "./sound";
import styles from "./sound.module.css";

function Panel({ onClose }: { onClose(): void }) {
  const ref = useRef<HTMLDialogElement>(null), { on, volume } = useSound();
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} className={styles.panel} aria-labelledby="sound-title" onClose={onClose}>
      <header>
        <h2 id="sound-title">효과음</h2>
        <button type="button" className={ui.secondary} onClick={() => ref.current?.close()}>닫기</button>
      </header>
      <label className={styles.switch}><input type="checkbox" checked={on} onChange={(e) => { setSound({ on: e.target.checked, volume: volume || 70 }); sfx("good"); }} />효과음 켜기</label>
      <label className={styles.volume}>
        <span>크기 <output>{volume}</output></span>
        <input type="range" min="0" max="100" step="5" value={volume} disabled={!on} onChange={(e) => { setSound({ on, volume: Number(e.target.value) }); sfx("good"); }} />
      </label>
      <p>이 기기에만 저장돼요.</p>
    </dialog>
  );
}

/** 단추는 클릭이 통과하는 자리(광장과 방의 머리말)에도 놓인다. 창은 그 영향을 받지 않게 body에 그린다. */
const float = (panel: React.ReactNode) => createPortal(panel, document.body);

/** 효과음을 켜고 끄고 크기를 맞추는 단추. className을 주지 않으면 화면 머리말에 어울리는 모양이다. */
export function SoundButton({ className = styles.button }: { className?: string }) {
  const [open, setOpen] = useState(false), { on, volume } = useSound();
  return (
    <>
      <button type="button" className={className} aria-label={on && volume ? "소리" : "소리, 꺼져 있음"} onClick={() => setOpen(true)}>{on && volume ? "소리" : "소리 꺼짐"}</button>
      {open && float(<Panel onClose={() => setOpen(false)} />)}
    </>
  );
}
