import type { DuelGameId } from "@/modules/duel/games";

/** 체스 말. k 테두리, 1 몸, 2 밝은 곳, y 금빛 */
export const CHESS_ART: readonly (readonly string[])[] = [
  [],
  ["............", "............", "....kkkk....", "...k2111k...", "...k2111k...", "....k11k....", "...kkkkkk...", "....k11k....", "....k21k....", "...k2111k...", "..k211111k..", "..kkkkkkkk.."],
  ["....kk.kk...", "...k2kk1k...", "...k21111k..", "..k21k1111k.", ".k211111111k", ".k2111kk111k", "..kkkk.k111k", "....kk211k..", "...k2111k...", "..k21111k...", "..k211111k..", ".kkkkkkkkkk."],
  [".....kk.....", "....k21k....", "...k21k1k...", "..k21k111k..", "..k211111k..", "...k2111k...", "....kkkk....", "....k21k....", "....k21k....", "...k2111k...", "..k211111k..", ".kkkkkkkkkk."],
  ["............", ".kkk.kk.kkk.", ".k2kkkkkk1k.", ".k21111111k.", "..kkkkkkkk..", "...k2111k...", "...k2111k...", "...k2111k...", "...k2111k...", "..k211111k..", ".k21111111k.", ".kkkkkkkkkk."],
  [".k...kk...k.", "kyk.kyyk.kyk", ".kk.k11k.kk.", ".k1kk21kk1k.", ".k21111111k.", ".k21111111k.", "..k211111k..", "..kkkkkkkk..", "...k2111k...", "..k211111k..", ".k21111111k.", ".kkkkkkkkkk."],
  [".....kk.....", "....kyyk....", "...kyyyyk...", "....kyyk....", "..kkk11kkk..", ".k211kk111k.", ".k21111111k.", "..k211111k..", "..kkkkkkkk..", "...k2111k...", "..k211111k..", ".kkkkkkkkkk."],
];
export const CHESS_COLORS = [{ "1": "#e6d3ae", "2": "#fff6df", k: "#3a2430" }, { "1": "#4a4560", "2": "#7d779c", k: "#171320" }] as const;

/** 고르는 화면의 그림 */
export const GAME_ART: Readonly<Record<DuelGameId, readonly string[]>> = {
  chess: CHESS_ART[2]!.map((r) => r.replaceAll("1", "c").replaceAll("2", "w")),
  janggi: ["...kkkkkk...", "..kwwwwwwk..", ".kwwwggwwwk.", "kwwggggggwwk", "kwwwwggwwwwk", "kwwggggggwwk", "kwwgwggwgwwk", "kwwggggggwwk", "kcwwwggwwwck", ".kcwwggwwck.", "..kcccccck..", "...kkkkkk..."],
  omok: ["............", "..kkk..kkk..", ".kkskkkwwwk.", ".kkkkkkwwwk.", ".kkkkkkwwwk.", "..kkk..kkk..", "..kkk..kkk..", ".kwwwkkkskk.", ".kwwwkkkkkk.", ".kwwwkkkkkk.", "..kkk..kkk..", "............"],
  othello: ["kkkkkkkkkkkk", "kggggkkggggk", "kgkkggggwwgk", "kkkkkkkwwwwk", "kkkkkkkwwwwk", "kgkkgkkgwwgk", "kkkkkkkkkkkk", "kgwwgkkgkkgk", "kwwwwkkkkkkk", "kwwwwkkkkkkk", "kgwwggggkkgk", "kkkkkkkkkkkk"],
  alkkagi: ["............", ".........kk.", "........kkkk", "........kkkk", "...o.....kk.", "..o.........", ".o...kk.....", "....kwwk....", "o..kwwwwk...", "...kwwwwk...", "....kwwk....", ".....kk....."],
};
