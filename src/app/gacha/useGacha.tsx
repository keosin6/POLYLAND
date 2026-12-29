"use client";

import { useRef, useState, useTransition } from "react";
import { saveMyLook } from "@/app/avatar/actions";
import { findItem, wearItem } from "@/modules/avatar/catalog";
import type { BoxStatus } from "@/modules/shop/box";
import ui from "@/ui/controls.module.css";
import { openMyBox } from "./actions";
import { Opening } from "./Opening";
import { sfx } from "@/ui/sound";

export const points = (n: number) => `${n.toLocaleString("ko-KR")}포인트`;

/** 상자를 여는 일. 목록 화면과 걸어 다니는 뽑기방이 함께 쓴다. opening은 여는 동안 화면을 덮는 연출이다. */
export function useGacha(boxes: readonly BoxStatus[], equipped: readonly string[], balance: number) {
  const [draw, setDraw] = useState<{ key: number; boxId: string; itemId: string | null } | null>(null);
  const [message, setMessage] = useState<{ boxId: string; error: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();
  // 응답을 못 받았을 때 다시 눌러도 같은 요청으로 보내, 포인트가 두 번 빠지지 않게 한다.
  const request = useRef<{ boxId: string; id: string } | null>(null);

  const open = (box: BoxStatus) => {
    if (request.current?.boxId !== box.id) request.current = { boxId: box.id, id: crypto.randomUUID() };
    const { id } = request.current;
    setMessage(null);
    setDraw((d) => ({ key: (d?.key ?? 0) + 1, boxId: box.id, itemId: null }));
    startTransition(async () => {
      try {
        const result = await openMyBox(box.id, id, box.price);
        request.current = null;
        if (!result.ok) { setDraw(null); setMessage({ boxId: box.id, error: true, text: result.message }); return; }
        setDraw((d) => d && { ...d, itemId: result.itemId });
        if (result.achievements.length) setMessage({ boxId: box.id, error: false, text: result.achievements.map((a) => `업적 달성: ${a.title}.`).join(" ") });
      } catch {
        setDraw(null);
        setMessage({ boxId: box.id, error: true, text: "서버에 연결하지 못했어요. 다시 누르면 이어서 확인해요." });
      }
    });
  };
  const wear = (boxId: string, itemId: string) => startTransition(async () => {
    try {
      const result = await saveMyLook(wearItem(equipped, itemId));
      sfx(result.ok ? "wear" : "wrong");
      setMessage(result.ok ? { boxId, error: false, text: "입었어요. 광장에서도 이 모습이에요." } : { boxId, error: true, text: result.message });
    } catch {
      setMessage({ boxId, error: true, text: "서버에 연결하지 못했어요. 다시 눌러 주세요." });
    }
  });
  const looking = (id: string) => wearItem(findItem(id)!.slot === "hair" ? equipped.filter((e) => findItem(e)?.slot !== "hat") : equipped, id);
  const note = (boxId: string) => message?.boxId === boxId && <p className={message.error ? ui.error : undefined} role={message.error ? "alert" : undefined}>{message.text}</p>;
  const drawn = draw && boxes.find((b) => b.id === draw.boxId);
  const opening = draw && drawn && (
    <Opening
      key={draw.key} boxId={draw.boxId} prizeId={draw.itemId} look={draw.itemId ? looking(draw.itemId) : equipped} note={note(draw.boxId)} onClose={() => setDraw(null)}
      actions={draw.itemId && (
        <>
          {drawn.odds.length > 0 && balance >= drawn.price && <button type="button" className={ui.primary} disabled={pending} onClick={() => open(drawn)}>{points(drawn.price)}로 또 뽑기</button>}
          {!equipped.includes(draw.itemId) && <button type="button" className={ui.secondary} disabled={pending} onClick={() => wear(draw.boxId, draw.itemId!)}>지금 입기</button>}
        </>
      )}
    />
  );
  return { open, pending, note, opening };
}
