import type { Vec2 } from "./movement";

const KEY = "polyland:place";
export const savePlace = ({ x, z }: Vec2) => { try { sessionStorage.setItem(KEY, JSON.stringify([x, z])); } catch { /* 저장이 막혀 있으면 광장 가운데에서 다시 시작한다. */ } };
/** 건물이나 게임에 들어갔다 오면 나갔던 자리에서 다시 시작한다. */
export const lastPlace = (): Vec2 | undefined => {
  try {
    const [x, z] = JSON.parse(sessionStorage.getItem(KEY) ?? "[]") as unknown[];
    return Number.isFinite(x) && Number.isFinite(z) ? { x: x as number, z: z as number } : undefined;
  } catch {
    return undefined;
  }
};
