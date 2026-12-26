import { shuffled, type Roll } from "./cards";
import { BUY_IN, SEATS, STAKE, type TableConfig, type TableGameId } from "./config";
import { readPoker } from "./poker";
import { compareSeotda, pairsOf, readHand, SEOTDA_DECK, type Pair } from "./seotda";

/**
 * 섯다와 포커가 함께 쓰는 탁자의 규칙. 화면, 네트워크, DB를 모르고, 시각과 난수를 밖에서 받는다.
 * 칩은 자리(stack)와 판(hand.players의 total)에만 있다. 새로 앉거나 일어날 때만 총합이 바뀐다.
 */
export const TURN_MS = 25_000;
/** 3장 섯다에서 겨룰 두 장을 고르는 시간 */
export const PICK_MS = 12_000;
const RESULT_MS = 7_000;
const BOT_MS = 1_600;
/** 이만큼 소식이 없으면 일어난 것으로 본다. */
export const ABSENT_MS = 60_000;
/** 연달아 이만큼 차례를 넘기면 일어난다. */
const MISSED_TURNS = 3;

export interface Seat { id: string; name: string; look: string[]; stack: number; bot: boolean; seen: number; missed: number; /** 앉을 때 만든 casino_rounds의 id */ round: string | null }
export interface Player { id: string; seat: number; name: string; cards: number[]; /** 이번 바퀴에 낸 칩 */ bet: number; /** 이 판에 낸 칩 모두 */ total: number; folded: boolean; acted: boolean; /** 3장 섯다에서 고른 두 장 */ keep?: Pair }
export interface Hand { deck: number[]; board: number[]; players: Player[]; /** 이번 바퀴에 맞춰야 하는 칩 */ current: number; raise: number; turn: number; first: number; replays: number; /** 3장 섯다에서 걸기가 끝나고 두 장을 고르는 중. 이때 turn은 -1이다. */ picking?: boolean }
export interface ResultRow { id: string; name: string; seat: number; cards: number[] | null; label: string; won: number; net: number }
export interface TableResult { rows: ResultRow[]; board: number[]; pot: number }
export interface TableState { seats: (Seat | null)[]; button: number; hand: Hand | null; /** 차례나 결과 화면이 끝나는 때 */ until: number; last: TableResult | null; /** 바뀔 때마다 커진다. 늦게 도착한 선택을 거른다. */ step: number }

export interface CashOut { id: string; round: string | null; stack: number }
export interface Transfer { from: string; to: string; amount: number }
/** 규칙이 진행되며 밖에서 처리할 일. */
export interface Effects { out: CashOut[]; transfers: Transfer[] }
export const noEffects = (): Effects => ({ out: [], transfers: [] });

export type Action = { kind: "fold" } | { kind: "call" } | { kind: "raise"; to: number };
interface Context { config: TableConfig; now: number; roll: Roll; effects: Effects }

export const emptyTable = (): TableState => ({ seats: Array<Seat | null>(SEATS).fill(null), button: -1, hand: null, until: 0, last: null, step: 0 });
const seatOf = (s: TableState, id: string) => s.seats.find((x) => x?.id === id) ?? null;
export const potOf = (hand: Hand) => hand.players.reduce((n, p) => n + p.total, 0);
/** 탁자 위의 모든 칩. */
export const chipsOn = (s: TableState) => s.seats.reduce((n, x) => n + (x?.stack ?? 0), 0) + (s.hand ? potOf(s.hand) : 0);
/** 겨룰 두 장. 고르지 않았으면 가장 센 두 장이다. */
const pairOf = (p: Player): Pair => p.keep ?? pairsOf(p.cards)[0]!;
const live = (hand: Hand) => hand.players.filter((p) => !p.folded);

function pay(s: TableState, p: Player, amount: number) {
  const seat = seatOf(s, p.id)!, paid = Math.min(amount, seat.stack);
  seat.stack -= paid; p.bet += paid; p.total += paid;
}

export interface Options { call: number; minTo: number; maxTo: number; pot: number }
/** 지금 차례인 사람이 고를 수 있는 것. minTo가 maxTo보다 크면 더 걸 수 없다. */
export function optionsFor(s: TableState): Options | null {
  const p = s.hand?.players[s.hand.turn];
  if (!p) return null;
  const hand = s.hand!, { stack } = seatOf(s, p.id)!, maxTo = p.bet + stack;
  const rivals = hand.players.some((o) => o !== p && !o.folded && (seatOf(s, o.id)?.stack ?? 0) > 0);
  const minTo = rivals && maxTo > hand.current ? Math.min(maxTo, hand.current + hand.raise) : maxTo + 1;
  return { call: Math.min(stack, hand.current - p.bet), minTo, maxTo, pot: potOf(hand) };
}

/** from 다음부터 돌며 아직 선택해야 하는 사람을 찾는다. */
function nextTurn(s: TableState, from: number): number {
  const { players, current } = s.hand!, open = players.filter((p) => !p.folded && seatOf(s, p.id)!.stack > 0);
  for (let i = 1; i <= players.length; i++) {
    const at = (from + i) % players.length, p = players[at]!;
    if (!open.includes(p)) continue;
    // 상대가 모두 가진 것을 다 걸었으면 맞춘 사람은 더 고를 것이 없다.
    if (p.bet < current || (!p.acted && open.length > 1)) return at;
  }
  return -1;
}

function startClock(s: TableState, c: Context) {
  const p = s.hand!.players[s.hand!.turn]!;
  s.until = c.now + (seatOf(s, p.id)!.bot ? BOT_MS : TURN_MS);
}

function deal(s: TableState, c: Context) {
  const ready = s.seats.flatMap((x, i) => (x && x.stack >= STAKE ? [i] : []));
  const poker = c.config.game === "poker";
  s.button = ready.find((i) => i > s.button) ?? ready[0]!;
  const order = [...ready.filter((i) => i >= s.button), ...ready.filter((i) => i < s.button)];
  const deck = shuffled(poker ? 52 : SEOTDA_DECK, c.roll);
  const players = order.map((i): Player => ({ id: s.seats[i]!.id, name: s.seats[i]!.name, seat: i, cards: [deck.pop()!, deck.pop()!], bet: 0, total: 0, folded: false, acted: false }));
  s.last = null;
  s.hand = { deck, board: [], players, current: 0, raise: STAKE, turn: 0, first: 0, replays: 0 };
  if (poker) {
    // 둘이 하면 버튼이 작은 블라인드다.
    const small = players.length === 2 ? 0 : 1, big = (small + 1) % players.length;
    pay(s, players[small]!, STAKE / 2);
    pay(s, players[big]!, STAKE);
    s.hand.current = STAKE;
    s.hand.first = (s.hand.turn = nextTurn(s, big));
  } else {
    for (const p of players) { pay(s, p, STAKE); p.bet = 0; }
    s.hand.turn = nextTurn(s, players.length - 1);
  }
  if (s.hand.turn < 0) endStreet(s, c); else startClock(s, c);
}

function finish(s: TableState, c: Context, scores: Map<string, number>, shown: boolean) {
  const hand = s.hand!, alive = live(hand), won = new Map(hand.players.map((p) => [p.id, 0]));
  const levels = [...new Set(alive.map((p) => p.total))].sort((a, b) => a - b);
  levels.forEach((level, i) => {
    const below = levels[i - 1] ?? 0, top = i === levels.length - 1;
    // 죽은 사람이 더 낸 칩은 맨 위 몫에 넣는다.
    const pot = hand.players.reduce((n, p) => n + Math.max(0, (top ? p.total : Math.min(p.total, level)) - below), 0);
    const rivals = alive.filter((p) => p.total >= level), best = Math.max(...rivals.map((p) => scores.get(p.id)!));
    const winners = rivals.filter((p) => scores.get(p.id) === best);
    winners.forEach((p, k) => won.set(p.id, won.get(p.id)! + Math.floor(pot / winners.length) + Number(k < pot % winners.length)));
  });
  for (const p of alive) seatOf(s, p.id)!.stack += won.get(p.id)!;
  const rows = hand.players.map((p): ResultRow => ({
    id: p.id, name: p.name, seat: p.seat, cards: shown && !p.folded ? p.cards : null, won: won.get(p.id)!, net: won.get(p.id)! - p.total,
    label: p.folded ? "다이" : !shown ? "모두 물러났어요" : c.config.game === "seotda" ? readHand(p.cards).name : readPoker([...p.cards, ...hand.board]).name,
  }));
  s.last = { rows, board: hand.board, pot: potOf(hand) };
  s.hand = null;
  s.until = c.now + RESULT_MS;
  if (!c.config.real) return;
  const gains = rows.filter((r) => r.net > 0), gained = gains.reduce((n, r) => n + r.net, 0);
  for (const from of rows.filter((r) => r.net < 0)) for (const to of gains) {
    const amount = Math.round((-from.net * to.net) / gained);
    if (amount) c.effects.transfers.push({ from: from.id, to: to.id, amount });
  }
}

/** 이번 바퀴의 걸기가 끝났다. 다음 카드를 펴거나 패를 겨룬다. */
function endStreet(s: TableState, c: Context) {
  const hand = s.hand!;
  if (c.config.group === "seotda3") {
    if (hand.players.some((p) => !p.folded && p.cards.length < 3)) {
      for (const p of live(hand)) p.cards.push(hand.deck.pop()!);
      return openStreet(s, c, hand.players.length - 1);
    }
    hand.picking = true;
    hand.turn = -1;
    s.until = c.now + PICK_MS;
    return endPicking(s, c);
  }
  if (c.config.game === "seotda") return showSeotda(s, c);
  if (hand.board.length === 5) return finish(s, c, new Map(live(hand).map((p) => [p.id, readPoker([...p.cards, ...hand.board]).score])), true);
  for (let n = hand.board.length ? 1 : 3; n > 0; n--) hand.board.push(hand.deck.pop()!);
  openStreet(s, c, 0);
}

/** 살아 있는 사람이 모두 골랐으면 겨룬다. 컴퓨터는 가장 센 두 장을 쓰므로 기다리지 않는다. */
function endPicking(s: TableState, c: Context) {
  if (live(s.hand!).every((p) => p.keep || seatOf(s, p.id)!.bot)) showSeotda(s, c);
}

/** 3장 섯다에서 겨룰 두 장을 고른다. 한 번 고르면 바꾸지 못한다. */
export function pick(s: TableState, c: Context, id: string, cards: Pair) {
  const p = s.hand?.picking ? s.hand.players.find((o) => o.id === id && !o.folded && !o.keep) : undefined, chosen = p && pairsOf(p.cards).find((pair) => pair.every((x) => cards.includes(x)));
  if (!chosen) throw new Error("고를 수 없는 패");
  p.keep = chosen;
  s.step++;
  endPicking(s, c);
}

/** 패를 펴서 겨룬다. 구사가 나오면 살아 있는 사람끼리 패를 새로 받는다. */
function showSeotda(s: TableState, c: Context) {
  const hand = s.hand!, alive = live(hand);
  for (const p of alive) p.cards = pairOf(p);
  const { scores, replay } = compareSeotda(alive.map((p) => p.cards));
  if (!replay || hand.replays >= 5) return finish(s, c, new Map(alive.map((p, i) => [p.id, scores[i]!])), true);
  hand.deck = shuffled(SEOTDA_DECK, c.roll);
  for (const p of alive) { p.cards = [hand.deck.pop()!, hand.deck.pop()!]; delete p.keep; }
  delete hand.picking;
  hand.replays++;
  openStreet(s, c, hand.players.length - 1);
}

function openStreet(s: TableState, c: Context, after: number) {
  const hand = s.hand!;
  for (const p of hand.players) { p.bet = 0; p.acted = false; }
  hand.current = 0;
  hand.raise = STAKE;
  hand.turn = nextTurn(s, after);
  if (hand.turn < 0) endStreet(s, c); else startClock(s, c);
}

function proceed(s: TableState, c: Context, from: number) {
  const hand = s.hand!, alive = live(hand);
  if (alive.length === 1) return finish(s, c, new Map([[alive[0]!.id, 1]]), false);
  hand.turn = nextTurn(s, from);
  if (hand.turn < 0) endStreet(s, c); else startClock(s, c);
}

/** 지금 차례인 사람의 선택을 적용한다. 규칙에 어긋나면 예외를 던진다. */
export function act(s: TableState, c: Context, id: string, action: Action) {
  const hand = s.hand, p = hand?.players[hand.turn];
  if (!hand || p?.id !== id) throw new Error("차례가 아니다");
  const options = optionsFor(s)!, turn = hand.turn;
  if (action.kind === "fold") p.folded = true;
  else if (action.kind === "call") pay(s, p, options.call);
  else {
    if (!Number.isSafeInteger(action.to) || action.to < options.minTo || action.to > options.maxTo) throw new Error("걸 수 없는 칩");
    hand.raise = Math.max(hand.raise, action.to - hand.current);
    pay(s, p, action.to - p.bet);
    hand.current = action.to;
    for (const o of hand.players) if (o !== p) o.acted = false;
  }
  p.acted = true;
  s.step++;
  proceed(s, c, turn);
}

export function sit(s: TableState, seat: Omit<Seat, "stack" | "missed">, now: number): boolean {
  let at = s.seats.indexOf(null);
  // 자리가 없으면 컴퓨터가 비켜 준다. 판에 들어가 있는 컴퓨터는 그 판이 끝난 뒤에 비켜 준다.
  if (at < 0) at = s.seats.findIndex((x) => x!.bot && !s.hand?.players.some((p) => p.id === x!.id));
  if (at < 0 || seatOf(s, seat.id)) return false;
  s.seats[at] = { ...seat, stack: BUY_IN, missed: 0 };
  if (!s.hand && s.until < now + 2000) s.until = now + 2000;
  s.step++;
  return true;
}

/** 자리에서 일어난다. 판에 들어가 있으면 죽고, 이미 건 칩은 두고 간다. */
export function leave(s: TableState, c: Context, id: string) {
  const at = s.seats.findIndex((x) => x?.id === id), seat = s.seats[at];
  if (!seat) return;
  const hand = s.hand, index = hand ? hand.players.findIndex((p) => p.id === id && !p.folded) : -1;
  if (hand && index >= 0) {
    hand.players[index]!.folded = true;
    if (live(hand).length === 1 || hand.turn === index) proceed(s, c, index);
    else if (hand.picking) endPicking(s, c);
  }
  if (!seat.bot) c.effects.out.push({ id, round: seat.round, stack: seat.stack });
  s.seats[at] = null;
  s.step++;
}

const BOTS = [
  { name: "달토끼", look: ["hair.buns", "outfit.festival", "face.calm", "shoes.boots"] },
  { name: "부엉이", look: ["hair.slick", "outfit.scholar", "face.calm", "shoes.boots"] },
] as const;

/** 연습 탁자에 사람이 셋보다 적으면 컴퓨터가 함께 앉는다. 판 사이에만 바꾼다. */
function arrangeBots(s: TableState, c: Context) {
  if (c.config.real) return;
  const people = s.seats.filter((x) => x && !x.bot).length, want = people ? Math.max(0, Math.min(BOTS.length, 3 - people)) : 0;
  BOTS.forEach((bot, i) => {
    const id = `bot-${i}`, at = s.seats.findIndex((x) => x?.id === id);
    if (i >= want) { if (at >= 0) { s.seats[at] = null; s.step++; } return; }
    if (at >= 0) { if (s.seats[at]!.stack < STAKE * 5) s.seats[at]!.stack = BUY_IN; return; }
    const free = s.seats.lastIndexOf(null);
    if (free >= 0) { s.seats[free] = { id, name: bot.name, look: [...bot.look], stack: BUY_IN, bot: true, seen: 0, missed: 0, round: null }; s.step++; }
  });
}

/** 자기 패만 보고 정한다. 다른 사람의 패와 남은 더미는 보지 않는다. */
function botAction(s: TableState, c: Context): Action {
  const hand = s.hand!, p = hand.players[hand.turn]!, o = optionsFor(s)!;
  let strength: number;
  if (c.config.game === "seotda") {
    const { rank } = readHand(pairOf(p));
    strength = rank >= 71 ? 0.95 : rank >= 55 ? 0.75 : rank / 14;
    // 한 장을 더 받을 수 있으면 약한 패도 조금 더 버틴다. 셋이 되면 모두가 세지므로 그만큼 낮춰 본다.
    if (c.config.group === "seotda3" && rank < 71) strength = p.cards.length === 2 ? Math.max(0.4, strength) : strength * 0.85;
  }
  else if (hand.board.length) strength = [0.18, 0.5, 0.72, 0.84, 0.92, 0.94, 0.97, 0.99, 1][readPoker([...p.cards, ...hand.board]).kind]!;
  else { const [a, b] = p.cards.map((x) => x % 13) as [number, number]; strength = a === b ? 0.6 + a / 30 : (a + b) / 34 + (Math.floor(p.cards[0]! / 13) === Math.floor(p.cards[1]! / 13) ? 0.06 : 0); }
  const mood = c.roll(100) / 100, felt = strength + (mood - 0.5) * 0.3, price = o.call / (o.pot + o.call || 1);
  if (o.minTo <= o.maxTo && (felt > (hand.current > STAKE * 4 ? 1 : 0.8) || (mood > 0.96 && hand.current <= STAKE))) return { kind: "raise", to: Math.min(o.maxTo, Math.max(o.minTo, hand.current + Math.ceil(o.pot / 2))) };
  return o.call === 0 || felt > price + (hand.current > STAKE * 8 ? 0.35 : 0.12) ? { kind: "call" } : { kind: "fold" };
}

/** 아무도 바꾸지 않아도 진행할 일이 있는지. 없으면 DB를 잠그거나 쓰지 않는다. */
export function needsWork(s: TableState, config: TableConfig, now: number): boolean {
  const people = s.seats.filter((x) => x && !x.bot) as Seat[];
  if (people.some((x) => now - x.seen > ABSENT_MS)) return true;
  if (now < s.until) return false;
  return !!s.hand || (config.real ? people.filter((x) => x.stack >= STAKE).length > 1 || people.some((x) => x.stack < STAKE) : s.seats.some(Boolean));
}

/** 지금까지 일어났어야 할 일을 모두 진행한다. 따로 도는 서버가 없어서, 누군가 소식을 물을 때마다 부른다. */
export function advance(s: TableState, c: Context) {
  for (const seat of [...s.seats]) if (seat && !seat.bot && c.now - seat.seen > ABSENT_MS) leave(s, c, seat.id);
  for (let i = 0; i < 60 && c.now >= s.until; i++) {
    if (s.hand?.picking) { showSeotda(s, c); s.step++; continue; }
    if (s.hand) {
      const { id } = s.hand.players[s.hand.turn]!, seat = seatOf(s, id)!;
      if (seat.bot) { act(s, c, id, botAction(s, c)); continue; }
      const o = optionsFor(s)!;
      if (++seat.missed >= MISSED_TURNS) leave(s, c, id);
      else act(s, c, id, { kind: o.call ? "fold" : "call" });
      continue;
    }
    // 칩이 모자라면 일어난다.
    for (const seat of [...s.seats]) if (seat && !seat.bot && seat.stack < STAKE) leave(s, c, seat.id);
    arrangeBots(s, c);
    if (s.seats.filter((x) => x && x.stack >= STAKE).length < 2) break;
    deal(s, c);
    s.step++;
  }
}

// ---- 보여 주기 ----
export interface SeatView { seat: number; id: string; name: string; look: string[]; stack: number; bot: boolean; bet: number; playing: boolean; folded: boolean; turn: boolean; /** 겨룰 두 장으로 고른 것. 내 자리에만 있다. */ keep: Pair | null; /** 보이지 않는 패는 null */ cards: (number | null)[]; label: string | null }
export interface TableView { step: number; game: TableGameId; seats: (SeatView | null)[]; me: string | null; board: number[]; pot: number; /** 차례나 결과 화면이 끝날 때까지 남은 ms */ left: number; options: Options | null; /** 3장 섯다에서 두 장을 고르는 중인지 */ picking: boolean; /** 내가 고를 수 있는 두 장과 족보 */ picks: { cards: Pair; name: string }[] | null; last: TableResult | null; button: number }

/** 이 사람이 봐도 되는 것만 남긴다. 다른 사람의 패와 더미는 보내지 않는다. */
export function viewTable(s: TableState, config: TableConfig, userId: string, now: number): TableView {
  const { hand } = s, turn = hand?.players[hand.turn], picker = hand?.picking ? hand.players.find((p) => p.id === userId && !p.folded && !p.keep) : undefined;
  return {
    step: s.step, game: config.game, me: seatOf(s, userId) ? userId : null, board: hand?.board ?? s.last?.board ?? [], pot: hand ? potOf(hand) : (s.last?.pot ?? 0),
    left: Math.max(0, s.until - now), options: turn?.id === userId ? optionsFor(s) : null, last: s.last, picking: !!hand?.picking, picks: picker ? pairsOf(picker.cards).map((cards) => ({ cards, name: readHand(cards).name })) : null, button: s.button,
    seats: s.seats.map((x, i) => {
      if (!x) return null;
      const p = hand?.players.find((o) => o.id === x.id), mine = !!p && x.id === userId;
      const label = mine ? (config.game === "seotda" ? readHand(pairOf(p)).name : hand!.board.length ? readPoker([...p.cards, ...hand!.board]).name : null) : null;
      return { seat: i, id: x.id, name: x.name, look: x.look, stack: x.stack, bot: x.bot, bet: p?.bet ?? 0, playing: !!p, folded: p?.folded ?? false, turn: !!turn && turn.id === x.id, keep: (mine && p.keep) || null, cards: p ? (mine ? p.cards : p.cards.map(() => null)) : [], label };
    }),
  };
}
