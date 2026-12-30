"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { fx } from "@/ui/fx";
import { sfx } from "@/ui/sound";
import { EveryoneSheet } from "./admin/SendForms";
import styles from "./page.module.css";

/** 관리자가 광장에서 바로 모두에게 포인트를 뿌린다. 받은 사람은 같은 자리에서 선물 소식을 본다. */
export function Sprinkle(props: { people: number; each: number; total: number }) {
  const [open, setOpen] = useState(false), [done, setDone] = useState(""), dialog = useRef<HTMLDialogElement>(null), box = useRef<HTMLLIElement>(null);
  useEffect(() => { if (open) dialog.current?.showModal(); }, [open]);
  return (
    <li ref={box}>
      {done && <span role="status">{done} </span>}
      <button type="button" className={styles.gift} onClick={() => { setDone(""); setOpen(true); }}>{done ? "더 뿌리기" : "포인트 뿌리기"}</button>
      {open && createPortal(
        <dialog ref={dialog} className={styles.sprinkle} aria-labelledby="sprinkle-title" onClose={() => setOpen(false)}>
          <h2 id="sprinkle-title">모두에게 포인트 뿌리기</h2>
          <EveryoneSheet {...props} onClose={() => dialog.current?.close()} onDone={(message) => { setDone(message); dialog.current?.close(); fx.cheer(box.current, 3); sfx("coins", { wait: 0.9 }); }} />
        </dialog>, document.body)}
    </li>
  );
}
