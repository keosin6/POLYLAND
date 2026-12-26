import { useEffect, useRef } from "react";

/** 값이 바뀐 뒤 화면에 그려지면 한 번 부른다. 처음 값에는 부르지 않는다. 효과처럼 꾸미는 일에만 쓴다. */
export function useChange<T>(value: T, run: (now: T, before: T) => void) {
  const old = useRef(value), latest = useRef(run);
  useEffect(() => { latest.current = run; });
  useEffect(() => {
    const before = old.current;
    if (Object.is(before, value)) return;
    old.current = value;
    latest.current(value, before);
  }, [value]);
}
