"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { wakeSound } from "./audio";
import { setTune, startMusic } from "./music";
import { tapSound } from "./sound";
import { tuneFor } from "./tunes";

/** 어느 화면에서나 단추를 누르는 소리를 내고, 화면에 어울리는 음악을 튼다. 화면마다 따로 붙이지 않아도 된다. */
export function Sounds() {
  const tune = tuneFor(usePathname());
  useEffect(startMusic, []);
  useEffect(() => setTune(tune), [tune]);
  useEffect(() => {
    const click = (e: MouseEvent) => { wakeSound(); tapSound(e.target); };
    const wakes = ["pointerdown", "pointerup", "keydown"] as const;
    for (const w of wakes) addEventListener(w, wakeSound, { capture: true, passive: true });
    addEventListener("click", click, true);
    return () => { for (const w of wakes) removeEventListener(w, wakeSound, true); removeEventListener("click", click, true); };
  }, []);
  return null;
}
