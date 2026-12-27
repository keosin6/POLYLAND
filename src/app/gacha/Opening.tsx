"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { findItem, RARITY_NAMES } from "@/modules/avatar/catalog";
import { pictureView } from "@/ui/pictureView";
import { TurnableAvatar } from "@/ui/TurnableAvatar";
import ui from "@/ui/controls.module.css";
import { ChestScene } from "./ChestScene";
import styles from "./gacha.module.css";
import { toneOf, type Phase } from "./scene";

const BURST = 620;

/** 크게 보여 줄 때는 늘 온몸을 담고, 멀리 퍼지는 효과면 더 넓게 담는다. */
const PrizeFigure = ({ look, slot, id }: { look: readonly string[]; slot: string; id: string }) => <TurnableAvatar items={look} scale={5} view={pictureView(slot, id) === "aura" ? "aura" : "wide"} />;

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

  const shown = phase === "reveal" && prize;
  return (
    <dialog ref={dialog} className={styles.opening} aria-label="뽑기" onCancel={(e) => { e.preventDefault(); if (shown) onClose(); else setSkip(true); }}>
      <ChestScene boxId={boxId} phase={phase} rarity={rarity} className={styles.backdrop} />
      {shown ? (
        <div className={styles.reveal} data-rarity={prize.rarity}>
          <div className={styles.figure}><PrizeFigure look={look} slot={prize.slot} id={prize.id} /></div>
          <div className={styles.card}>
            <div role="status">
              <p className={styles.rarity}>{RARITY_NAMES[prize.rarity]}</p>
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
