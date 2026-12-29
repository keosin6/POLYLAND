"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { findItem, RARITY_NAMES } from "@/modules/avatar/catalog";
import { perkOf } from "@/modules/avatar/perks";
import { TurnableAvatar } from "@/ui/TurnableAvatar";
import ui from "@/ui/controls.module.css";
import { ChestScene } from "./ChestScene";
import styles from "./gacha.module.css";
import { toneOf, type Phase } from "./scene";
import { sfx, type SoundName } from "@/ui/sound";

const BURST = 620;

interface Props {
  boxId: string;
  /** 서버가 정한 아이템. 아직 응답을 기다리면 null */
  prizeId: string | null;
  /** 나온 아이템을 입은 모습 */
  look: readonly string[];
  note: ReactNode;
  actions: ReactNode;
  onClose: () => void;
}

const Grade = ({ id }: { id: string }) => { const perk = perkOf(id); return <>{RARITY_NAMES[findItem(id)!.rarity]}{perk > 0 && `, 게임 포인트 +${perk}%`}</>; };

/** 화면을 채우는 뽑기 연출. 결과는 이미 서버에 저장되어 있어 건너뛰거나 닫아도 사라지지 않는다. */
export function Opening({ boxId, prizeId, look, note, actions, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null), begun = useRef(0);
  const [phase, setPhase] = useState<Phase>("shake");
  const [skip, setSkip] = useState(false);
  const prize = prizeId ? findItem(prizeId)! : null, rarity = prize?.rarity ?? null;

  useEffect(() => { begun.current = performance.now(); dialog.current?.showModal(); }, []);
  useEffect(() => {
    if (!rarity) return;
    const quick = skip || matchMedia("(prefers-reduced-motion: reduce)").matches;
    const wait = quick ? 0 : Math.max(500, toneOf(rarity).shake - (performance.now() - begun.current));
    const timers = [setTimeout(() => setPhase(quick ? "reveal" : "burst"), wait), setTimeout(() => setPhase("reveal"), wait + (quick ? 0 : BURST))];
    return () => timers.forEach(clearTimeout);
  }, [rarity, skip]);

  // 상자가 점점 빠르고 높게 덜컹거리다가 열리고, 등급이 높을수록 화려한 소리가 난다.
  useEffect(() => {
    if (phase !== "shake") { sfx(phase === "burst" ? "burst" : `prize-${rarity ?? "uncommon"}` as SoundName); return; }
    let timer: ReturnType<typeof setTimeout>, n = 0;
    const knock = () => { sfx("rattle", { pitch: 1 + Math.min(0.8, n * 0.05) }); timer = setTimeout(knock, Math.max(110, 420 - n++ * 32)); };
    knock();
    return () => clearTimeout(timer);
  }, [phase, rarity]);

  const shown = phase === "reveal" && prize;
  return (
    <dialog ref={dialog} className={styles.opening} aria-label="뽑기" onCancel={(e) => { e.preventDefault(); if (shown) onClose(); else setSkip(true); }}>
      <ChestScene boxId={boxId} phase={phase} rarity={rarity} className={styles.backdrop} />
      {shown ? (
        <div className={styles.reveal} data-rarity={prize.rarity}>
          <div className={styles.figure}><TurnableAvatar items={look} scale={5} view="item" /></div>
          <div className={styles.card}>
            <div role="status">
              <p className={styles.rarity}><Grade id={prize.id} /></p>
              <p className={styles.name}><b>{prize.name}</b> 나왔어요!</p>
            </div>
            {note}
            <div className={styles.buttons}>{actions}<button type="button" className={ui.secondary} onClick={onClose}>닫기</button></div>
          </div>
        </div>
      ) : (
        <div className={styles.waiting}>
          <p role="status">상자를 여는 중이에요</p>
          <button type="button" className={ui.secondary} onClick={() => setSkip(true)} disabled={skip}>건너뛰기</button>
        </div>
      )}
    </dialog>
  );
}
