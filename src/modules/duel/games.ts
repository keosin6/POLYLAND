import { alkkagi, alkkagiMind } from "./alkkagi";
import { chess, chessMind } from "./chess";
import { janggi, janggiMind } from "./janggi";
import { omok, omokMind } from "./omok";
import { othello, othelloMind } from "./othello";
import type { Mind, Rules, Side } from "./types";

/** games 표에 함께 넣어 운영실에서 여닫는다. */
export const DUEL_ID = "duel";
const S = 1000;
export const DUEL_GAMES = [
  { id: "chess", title: "체스", tagline: "킹을 막다른 곳으로 몰아요", sides: ["백", "흑"], turnMs: 90 * S },
  { id: "janggi", title: "장기", tagline: "상차림을 고르고 궁을 노려요", sides: ["초", "한"], turnMs: 90 * S },
  { id: "omok", title: "오목", tagline: "다섯 알을 먼저 이어요", sides: ["흑", "백"], turnMs: 45 * S },
  { id: "othello", title: "오델로", tagline: "상대 돌을 끼워 뒤집어요", sides: ["흑", "백"], turnMs: 45 * S },
  { id: "alkkagi", title: "알까기", tagline: "돌을 튕겨 상대 돌을 떨어뜨려요", sides: ["흑", "백"], turnMs: 45 * S },
] as const;
export type DuelGameId = (typeof DUEL_GAMES)[number]["id"];
export const findDuel = (id: string) => DUEL_GAMES.find((g) => g.id === id);

// 놀이마다 상태와 수의 모양이 달라, 묶어서 다룰 때는 모양을 모른 채로 둔다. 수는 언제나 accept를 거친다.
export type AnyState = { turn: Side };
type Any = Rules<AnyState, unknown>;
export const RULES = { chess, janggi, omok, othello, alkkagi } as unknown as Readonly<Record<DuelGameId, Any>>;
const MINDS = { chess: chessMind, janggi: janggiMind, omok: omokMind, othello: othelloMind, alkkagi: alkkagiMind } as unknown as Readonly<Record<DuelGameId, (state: AnyState, mind: Mind) => unknown>>;
export const chooseMove = (id: DuelGameId, state: AnyState, mind: Mind) => MINDS[id](state, mind);
