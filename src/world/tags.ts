/** 이만큼 가까이 가면 간판이 밝아지고 Enter로 들어간다. */
export const ENTER_DISTANCE = 1.6;
/** 사람의 이름표가 뜨는 높이 */
const NAME_Y = 2.45;
type Project = (x: number, y: number, z: number) => { x: number; y: number; visible: boolean };
export type MoveTag = (el: HTMLElement, visible: boolean, x: number, y: number, anchor: string) => void;

/** 3D 자리에 글자표를 띄운다. 화면 밖의 것은 옮기지 않고, 제자리인 것은 다시 쓰지 않는다. */
export function createTags(): MoveTag {
  const moved = new WeakMap<HTMLElement, string>();
  return (el, visible, x, y, anchor) => {
    const next = visible ? `translate(${Math.round(x)}px, ${Math.round(y)}px) ${anchor}` : "";
    if (moved.get(el) === next) return;
    moved.set(el, next);
    if (next) el.style.transform = next;
    el.style.visibility = next ? "visible" : "hidden";
  };
}

/** 함께 있는 사람들의 이름표 */
export function createNames(layer: HTMLElement | null, move: MoveTag) {
  const names = new Map<string, HTMLElement>();
  return {
    place(people: Iterable<{ nickname: string; x: number; z: number }>, project: Project) {
      const others: { x: number; z: number }[] = [], here = new Set<string>();
      for (const { nickname, x, z } of people) {
        others.push({ x, z });
        here.add(nickname);
        let name = names.get(nickname);
        if (!name) {
          name = document.createElement("span");
          name.textContent = nickname;
          layer?.append(name);
          names.set(nickname, name);
        }
        const p = project(x, NAME_Y, z);
        move(name, p.visible, p.x, p.y, "translate(-50%, -100%)");
      }
      for (const [nickname, name] of names) if (!here.has(nickname)) { name.remove(); names.delete(nickname); }
      return others;
    },
    clear() { for (const name of names.values()) name.remove(); names.clear(); },
  };
}
