import { useEffect, useEffectEvent } from "react";

const KEYS: Record<string, readonly [number, number]> = {
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0],
};

/** 방향키와 WASD로 걷고 Enter로 가까운 것에 다가간다. onEnter는 할 일이 있었으면 true를 돌려준다. */
export function useWalkKeys(enabled: boolean, onWalk: (x: number, z: number) => void, onEnter: () => boolean) {
  const walk = useEffectEvent(onWalk), enter = useEffectEvent(onEnter);
  useEffect(() => {
    if (!enabled) return;
    const held = new Set<string>();
    const sync = () => {
      let x = 0, z = 0;
      for (const code of held) { x += KEYS[code]![0]; z += KEYS[code]![1]; }
      walk(Math.sign(x), Math.sign(z));
    };
    const down = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const onControl = e.target instanceof Element && e.target.closest("a, button, input, textarea, select");
      if (e.code === "Enter" && !onControl && enter()) e.preventDefault();
      if (!(e.code in KEYS) || (onControl && onControl.matches("input, textarea, select"))) return;
      e.preventDefault();
      held.add(e.code);
      sync();
    };
    const up = (e: KeyboardEvent) => { if (held.delete(e.code)) sync(); };
    const clear = () => { held.clear(); sync(); };
    addEventListener("keydown", down);
    addEventListener("keyup", up);
    addEventListener("blur", clear);
    return () => {
      removeEventListener("keydown", down);
      removeEventListener("keyup", up);
      removeEventListener("blur", clear);
      if (held.size) walk(0, 0);
    };
  }, [enabled]);
}
