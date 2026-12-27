import { findItem, isMasked, wearItem } from "@/modules/avatar/catalog";
import { setLook, type ThemeSet } from "@/modules/avatar/sets";
import { AvatarPreview } from "./AvatarPreview";

/** 내 캐릭터가 세트 한 벌을 갖춰 입은 모습 */
export function SetPicture({ set, worn, scale }: { set: ThemeSet; worn: readonly string[]; scale: number }) {
  // 머리나 탈이 든 세트는 지금 쓴 모자를 벗어야 제 모습이 보인다.
  const pieces = setLook(set), hatless = isMasked(pieces) || pieces.some((id) => findItem(id)?.slot === "hair");
  return <AvatarPreview items={pieces.reduce(wearItem, worn.filter((id) => !hatless || findItem(id)?.slot !== "hat"))} scale={scale} view="wide" animated />;
}
