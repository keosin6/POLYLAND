/** 효과에 쓰는 작은 그림. #은 제 색, o는 밝은 색, .은 어두운 색이다. 모두 9x9칸에 들어간다. */
export const CELL = 9;
const glyph = (text: string) => text.split("/");
export const GLYPHS = {
  star: glyph("  o  /  o  /oo#oo/  o  /  o  "),
  twinkle: glyph(" o /o#o/ o "),
  heart: glyph(" ## ## /#oo####/#o#####/ ##### /  ###  /   #   "),
  petal: glyph(" oo/oo#/## "),
  petal2: glyph("o  /##./ ##"),
  leaf: glyph("  #  /#o#o#/ o#o /##o##/  .  "),
  leaf2: glyph(" ## /#o##/ ##./  . "),
  feather: glyph("     oo/   ooo/  oo#o/ oo#oo/ o#oo / #o   /#     "),
  feather2: glyph(" oo   /ooo#  /oo#oo /  #ooo/   #o /     #"),
  flake: glyph("  o  /o # o/ ### /o # o/  o  "),
  crystal: glyph("  o  / oo# /ooo##/oo###/oo##./oo##./ o#. /  #  "),
  note: glyph("  ooo/  o o/  o  / ##  /###  / #   "),
  note2: glyph("  oooo/  o  o/  o  o/ ## ##/### ##/ #  # "),
  bubble: glyph("  ###  / #   # /# oo  #/# o   #/#     #/ #   # /  ###  "),
  coin: glyph(" ### /#oo##/#o.##/##.##/ ### "),
  coin2: glyph(" # /o#./o#./o#./ # "),
  sword: glyph("  o  /  o# /  o# /  o# /  o# /  o# /.###./  .  /  .  "),
  butterfly: glyph("oo   oo/o##.##o/ ##.## /  #.#  / ## ## "),
  butterfly2: glyph(" o o /o#.#o/ #.# / #.# "),
  rune1: glyph("# #/###/ # /###"),
  rune2: glyph(" # /###/# #/ # "),
  rune3: glyph("## / ##/## /  #"),
  rune4: glyph("###/ # /# #/ # "),
  dragon: glyph("  .   . /  ## ## / ###### /##o##o##/########/ ##oo## /  #oo#  /   ##   "),
  scale: glyph(" ### /#ooo#/#ooo#/##### / ### "),
  spark: glyph("o  /## / # / ##/  o"),
} as const satisfies Record<string, readonly string[]>;
export type Glyph = keyof typeof GLYPHS;
export const GLYPH_NAMES = Object.keys(GLYPHS) as Glyph[];
/** 뒤가 비치지 않는 그림. 나머지는 광장에서 빛처럼 조금 비친다. */
export const SOLID: ReadonlySet<string> = new Set<Glyph>(["petal", "petal2", "leaf", "leaf2", "feather", "feather2", "coin", "coin2", "butterfly", "butterfly2", "dragon", "scale", "sword"]);
