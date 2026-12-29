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

/** 말풍선이 떠 있는 시간 */
const SAY_MS = 7000;
/** 함께 있는 사람들의 이름표와 말풍선 */
export function createNames(layer: HTMLElement | null, move: MoveTag) {
  const names = new Map<string, HTMLElement>(), said = new Map<string, { body: string; until: number }>();
  /** 내 캐릭터에는 이름표가 없고, 말할 때만 말풍선이 뜬다. */
  let mine: HTMLElement | null = null;
  const bubble = (el: HTMLElement, who: string) => {
    const line = said.get(who), body = line && line.until > performance.now() ? line.body : "";
    if (line && !body) said.delete(who);
    if ((el.dataset.say ?? "") !== body) { if (body) el.dataset.say = body; else delete el.dataset.say; }
    return !!body;
  };
  return {
    /** who가 비어 있으면 내가 한 말이다. */
    say(who: string, body: string) { said.set(who, { body, until: performance.now() + SAY_MS }); },
    place(people: Iterable<{ nickname: string; x: number; z: number }>, project: Project, me: { x: number; z: number }) {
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
        bubble(name, nickname);
        const p = project(x, NAME_Y, z);
        move(name, p.visible, p.x, p.y, "translate(-50%, -100%)");
      }
      for (const [nickname, name] of names) if (!here.has(nickname)) { name.remove(); names.delete(nickname); }
      if (said.has("") || mine) {
        if (!mine) { mine = document.createElement("i"); layer?.append(mine); }
        const talking = bubble(mine, ""), p = project(me.x, NAME_Y, me.z);
        move(mine, talking && p.visible, p.x, p.y, "translate(-50%, -100%)");
      }
      return others;
    },
    clear() { for (const name of names.values()) name.remove(); names.clear(); mine?.remove(); mine = null; },
  };
}
