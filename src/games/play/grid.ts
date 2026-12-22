import { useState, type KeyboardEvent } from "react";

/** 칸이 많은 판의 키보드 이동. 탭으로는 한 번에 들어오고 방향키로 칸을 옮긴다. */
export function useGrid(width: number, count: number) {
  const [focus, setFocus] = useState(0);
  const cell = (i: number) => ({ "data-cell": i, tabIndex: i === focus ? 0 : -1, onFocus: () => setFocus(i) });
  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -width, ArrowDown: width }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = focus + step;
    if (next < 0 || next >= count || (Math.abs(step) === 1 && width > 1 && Math.floor(next / width) !== Math.floor(focus / width))) return;
    setFocus(next);
    e.currentTarget.querySelector<HTMLElement>(`[data-cell="${next}"]`)?.focus();
  };
  return { focus, cell, onKeyDown };
}
