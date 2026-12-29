import { FACE_KINDS, LOOKS, type FaceKind } from "./looks";
import { HAIRDOS } from "./hairdos";
import { HAIR_KINDS, type HairKind } from "./hairkit";

/** 종류가 많은 칸을 나누어 보는 갈래. 머리와 얼굴에만 있다. */
export type Kind = HairKind | FaceKind;
export const KINDS: Readonly<Record<string, readonly (readonly [Kind, string])[]>> = { hair: HAIR_KINDS, face: FACE_KINDS };

// 미용실과 성형외과가 생기기 전부터 있던 아이템. 여기에 없는 머리는 긴 머리, 얼굴은 재미있는 표정이다.
const EARLIER: Partial<Record<Kind, string>> = {
  short: "short-chestnut part side-sweep crop messy bowl slick spiky wolf pompadour undercut feather-cut lion mohawk quiff wildfire shaved icicle split-tone",
  bob: "bob-ink bob-wheat tucked-bob star-bob butterfly-clips", curl: "cloud big-curls",
  tied: "side-tail ponytail low-tail half-up warrior-tail comet-tail frost-ponytail", twin: "twin-tails drill-tails ribbon-twins cotton-tail",
  braid: "braid mermaid-braid crown-braid twin-braids flower-halo fishtail", bun: "buns top-knot binyeo star-buns moon-loops warlord-knot",
  soft: "calm bright shy freckles", cool: "sharp smug", happy: "smile wink cat-grin", makeup: "serene-lashes",
  mystic: "odd-eyes ruby-eyes starry-eyes star-eyes rainbow-eyes glowing-eyes abyss-eyes ember-eyes",
};
const HAIR = new Set<string>(HAIR_KINDS.map(([id]) => id));
const BY_ID = new Map<string, Kind>([
  ...[...HAIRDOS, ...LOOKS].map((i) => [i.part.id, i.kind] as const),
  ...Object.entries(EARLIER).flatMap(([kind, ids]) => ids.split(" ").map((id) => [`${HAIR.has(kind) ? "hair" : "face"}.${id}`, kind as Kind] as const)),
]);
export const kindOf = (id: string): Kind | null => BY_ID.get(id) ?? (id.startsWith("hair.") ? "long" : id.startsWith("face.") ? "mood" : null);
