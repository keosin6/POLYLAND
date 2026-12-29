"use client";

import { useState, useTransition } from "react";
import ui from "@/ui/controls.module.css";
import { checkInToday } from "./actions";
import { sfx } from "@/ui/sound";

export function CheckIn({ done, reward, streak }: { done: boolean; reward: number; streak: number }) {
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);
  const press = () => start(async () => {
    try {
      const r = await checkInToday();
      if (r.granted) { sfx("stamp"); sfx("coins", { wait: 0.3 }); }
      setMessage({ error: false, text: r.granted ? `출석했어요. ${r.reward}포인트를 받았어요.` : "오늘은 이미 출석했어요." });
    } catch {
      setMessage({ error: true, text: "서버에 연결하지 못했어요. 다시 눌러 주세요. 두 번 받지는 않아요." });
    }
  });
  return (
    <>
      {message ? <p className={message.error ? ui.error : undefined} role={message.error ? "alert" : "status"}>{message.text}</p> : <p>{done ? `오늘 출석을 마쳤어요. ${streak}일째 이어 가고 있어요.` : streak > 1 ? `어제까지 ${streak - 1}일을 이어서 출석했어요.` : "오늘부터 이어서 출석해 보세요."}</p>}
      {!done && <button type="button" className={ui.primary} onClick={press} disabled={pending}>{pending ? "도장을 찍는 중" : `출석하고 ${reward}포인트 받기`}</button>}
    </>
  );
}
