"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import ui from "./controls.module.css";
import { effects, music } from "./audio";
import { sfx } from "./sound";
import styles from "./sound.module.css";

const ROWS = [{ name: "효과음", dial: effects }, { name: "배경음악", dial: music }] as const;

function Dial({ name, dial }: (typeof ROWS)[number]) {
  const { on, volume } = dial.use(), sample = () => { if (dial === effects) sfx("good"); };
  return (
    <div className={styles.dial}>
      <label className={styles.switch}><input type="checkbox" checked={on} onChange={(e) => { dial.set({ on: e.target.checked, volume: volume || dial.first.volume }); sample(); }} />{name} 켜기</label>
      <div className={styles.volume}>
        <span>{name} 크기 <output>{volume}</output></span>
        <input type="range" aria-label={`${name} 크기`} min="0" max="100" step="5" value={volume} disabled={!on} onChange={(e) => { dial.set({ on, volume: Number(e.target.value) }); sample(); }} />
      </div>
    </div>
  );
}

function Panel({ onClose }: { onClose(): void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} className={styles.panel} aria-labelledby="sound-title" onClose={onClose}>
      <header>
        <h2 id="sound-title">소리</h2>
        <button type="button" className={ui.secondary} onClick={() => ref.current?.close()}>닫기</button>
      </header>
      {ROWS.map((row) => <Dial key={row.name} {...row} />)}
      <p>이 기기에만 저장돼요.</p>
    </dialog>
  );
}

/** 단추는 클릭이 통과하는 자리(광장과 방의 머리말)에도 놓인다. 창은 그 영향을 받지 않게 body에 그린다. */
const float = (panel: React.ReactNode) => createPortal(panel, document.body);

/** 효과음과 배경음악을 켜고 끄고 크기를 맞추는 단추. className을 주지 않으면 화면 머리말에 어울리는 모양이다. */
export function SoundButton({ className = styles.button }: { className?: string }) {
  const [open, setOpen] = useState(false), all = [effects.use(), music.use()], heard = all.some(({ on, volume }) => on && volume > 0);
  return (
    <>
      <button type="button" className={className} aria-label={heard ? "소리" : "소리, 꺼져 있음"} onClick={() => setOpen(true)}>{heard ? "소리" : "소리 꺼짐"}</button>
      {open && float(<Panel onClose={() => setOpen(false)} />)}
    </>
  );
}
