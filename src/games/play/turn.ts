import { useRef, useState } from "react";
import type { GameViewProps } from "../views";

/** server 방식의 게임: 한 번에 하나씩 보내고, 답을 받은 공개 상태만 그린다. */
export function useTurns<V>({ initial, send }: Pick<GameViewProps, "initial" | "send">) {
  const [view, setView] = useState(initial as V);
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);
  const submit = async (input: unknown): Promise<V | null> => {
    if (sending.current) return null;
    sending.current = true;
    setBusy(true);
    const next = (await send(input)) as V | null;
    sending.current = false;
    setBusy(false);
    if (next) setView(next);
    return next;
  };
  return { view, busy, submit };
}
