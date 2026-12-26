import { describe, expect, it } from "vitest";
import { blackjackPayout, handValue, playBlackjack, dealBlackjack, type BlackjackState } from "./blackjack";
import { RANK_NAMES, SUITS, type Roll } from "./cards";
import { BUY_IN, STAKE, TABLES } from "./config";
import { crashEndsAt, multiplierAt, rollCrash, settleCrash, timeOf } from "./crash";
import { readPoker } from "./poker";
import { compareSeotda, pairsOf, readHand } from "./seotda";
import { ABSENT_MS, act, advance, chipsOn, emptyTable, leave, needsWork, noEffects, optionsFor, pick, PICK_MS, sit, TURN_MS, viewTable, type Action, type TableState } from "./table";

/** 같은 씨앗이면 같은 결과가 나오는 난수 */
const seeded = (seed: number): Roll => (max) => { seed = (seed * 1664525 + 1013904223) >>> 0; return Math.floor((seed / 2 ** 32) * max); };
const card = (text: string) => ["s", "h", "d", "c"].indexOf(text.at(-1)!) * 13 + RANK_NAMES.indexOf(text.slice(0, -1) as (typeof RANK_NAMES)[number]);
const cards = (text: string) => text.split(" ").map(card);

describe("크래시", () => {
  it("정한 배수에 닿은 뒤에만 받고, 꺼진 뒤에는 받지 못한다", () => {
    const state = { point: 3, auto: null };
    expect(settleCrash(state, 1000, false)).toBeNull();
    expect(settleCrash(state, timeOf(2) + 1, true)).toBe(2);
    expect(settleCrash(state, timeOf(3) + 1, true)).toBe(0);
    expect(settleCrash({ point: 3, auto: 2 }, timeOf(2) - 5, false)).toBeNull();
    expect(settleCrash({ point: 3, auto: 2 }, 60_000, false)).toBe(2);
    expect(settleCrash({ point: 3, auto: 4 }, 60_000, true)).toBe(0);
    expect(settleCrash({ point: 20, auto: null }, 60_000, false)).toBe(20);
    expect(settleCrash({ point: 1, auto: null }, 0, true)).toBe(0);
    expect(crashEndsAt({ point: 3, auto: 2 })).toBe(timeOf(2));
    expect(multiplierAt(999_999)).toBe(20);
  });
  it("어느 배수를 노려도 평균으로 97%쯤 돌려받는다", () => {
    // 난수 대신 모든 경우를 고르게 넣어 정확히 센다.
    const n = 100_000, points = Array.from({ length: n }, (_, i) => rollCrash(() => i * 10));
    for (const m of [1.1, 1.5, 2, 5, 10, 20]) expect((points.filter((p) => p >= m).length / n) * m, `${m}배`).toBeCloseTo(0.97, 2);
  });
});

describe("블랙잭", () => {
  const state = (player: string, dealer: string, deck: string): BlackjackState => ({ player: cards(player), dealer: cards(dealer), deck: cards(deck).reverse(), doubled: false, outcome: null });
  it("A를 유리하게 세고, 딜러는 17에서 멈춘다", () => {
    expect(handValue(cards("As Kd"))).toEqual({ total: 21, soft: true });
    expect(handValue(cards("As Ad 9c")).total).toBe(21);
    expect(handValue(cards("As Kd 9c")).total).toBe(20);
    expect(playBlackjack(state("10s 9d", "10h 6d", "Kc"), "stand")).toMatchObject({ outcome: "win" });
    expect(playBlackjack(state("10s 7d", "10h 7c", "4c"), "stand")).toMatchObject({ outcome: "push", dealer: cards("10h 7c") });
    expect(playBlackjack(state("10s 7d", "10h 8c", "4c"), "stand").outcome).toBe("lose");
    expect(playBlackjack(state("10s 7d", "10h 8c", "Kc"), "hit").outcome).toBe("bust");
    expect(playBlackjack(state("5s 6d", "10h 8c", "Kc"), "double")).toMatchObject({ outcome: "win", doubled: true });
  });
  it("배당과 처음 두 장의 21", () => {
    expect(["blackjack", "win", "push", "lose", "bust"].map((o) => blackjackPayout(o as "win", 50))).toEqual([125, 100, 50, 0, 0]);
    const roll = seeded(7), n = 40_000, naturals = Array.from({ length: n }, () => dealBlackjack(roll)).filter((s) => handValue(s.player).total === 21);
    expect(naturals.length / n).toBeCloseTo(0.048, 2);
    expect(naturals.every((s) => s.outcome === "blackjack" || s.outcome === "push")).toBe(true);
  });
});

describe("섯다 족보", () => {
  // 앞장은 (달-1)*2, 뒷장은 그 다음 번호
  const h = (a: number, b: number, mainA = true, mainB = true) => [(a - 1) * 2 + Number(!mainA), (b - 1) * 2 + Number(!mainB)];
  it("이름과 순서", () => {
    expect([h(3, 8), h(1, 8), h(1, 3), h(10, 10, true, false), h(1, 1, true, false), h(1, 2), h(1, 4), h(1, 9), h(1, 10), h(4, 10), h(4, 6), h(2, 7), h(3, 5), h(2, 8)].map((x) => readHand(x).name))
      .toEqual(["38광땡", "18광땡", "13광땡", "장땡", "1땡", "알리", "독사", "구삥", "장삥", "장사", "세륙", "갑오", "8끗", "망통"]);
    expect(readHand(h(3, 8, false)).name).toBe("1끗");
  });
  const won = (...hands: number[][]) => { const { scores, replay } = compareSeotda(hands); return replay ? "replay" : scores.indexOf(Math.max(...scores)); };
  it("암행어사, 땡잡이, 구사", () => {
    expect(won(h(4, 7), h(1, 8))).toBe(0);
    expect(won(h(4, 7), h(3, 8))).toBe(1);
    expect(won(h(4, 7), h(2, 7))).toBe(1);
    expect(won(h(3, 7), h(9, 9, true, false))).toBe(0);
    expect(won(h(3, 7), h(10, 10, true, false))).toBe(1);
    expect(won(h(3, 7), h(2, 9))).toBe(1);
    expect(won(h(4, 9, false), h(1, 2))).toBe("replay");
    expect(won(h(4, 9, false), h(1, 1, true, false))).toBe(1);
    expect(won(h(4, 9), h(8, 8, true, false))).toBe("replay");
    expect(won(h(4, 9), h(10, 10, true, false))).toBe(1);
  });
});

describe("포커 족보", () => {
  it("종류를 알아보고 순서대로 세다", () => {
    const hands = ["2s 5d 9c Jh Kd 3c 7s", "As Ad 9c Jh Kd 3c 7s", "As Ad Kc Kh 5d 3c 7s", "As Ad Ac Jh Kd 3c 7s", "As 2d 3c 4h 5d Kc Ks", "5d 6c 7s 8h 9d Kc Ks", "2s 5s 9s Js Ks 3c 7d", "As Ad Ac Jh Jd 3c 7s", "2s 2d 2c 2h Kd 3c 7s", "5s 6s 7s 8s 9s Kc Kd", "10s Js Qs Ks As 2c 2d"].map((x) => readPoker(cards(x)));
    expect(hands.map((x) => x.name)).toEqual(["하이 카드", "원 페어", "투 페어", "트리플", "스트레이트", "스트레이트", "플러시", "풀하우스", "포카드", "스트레이트 플러시", "로열 플러시"]);
    hands.slice(1).forEach((x, i) => expect(x.score, x.name).toBeGreaterThan(hands[i]!.score));
  });
  it("같은 족보는 남은 카드로 가르고, 다섯 장이 같으면 비긴다", () => {
    const score = (x: string) => readPoker(cards(x)).score;
    expect(score("As Ad Kc 9h 5d")).toBeGreaterThan(score("Ah Ac Qc Jh 10d"));
    expect(score("As Ks Qd Jc 10h 2s 3d")).toBe(score("As Ks Qd Jc 10h 4s 4d"));
    expect(score("3s 3d 3c 2h 2d 2c As")).toBe(score("3s 3d 3c 2h 2d Kc Qs"));
    expect(new Set(SUITS).size).toBe(4);
  });
});

describe("탁자", () => {
  const configOf = (id: string) => TABLES.find((t) => t.id === id)!;
  const person = (s: TableState, id: string, now = 0) => sit(s, { id, name: id, look: [], bot: false, seen: now, round: `r-${id}` }, now);

  it.each(["seotda-1", "seotda3-1", "poker-1"])("%s: 아무렇게나 3만 번 골라도 칩이 늘거나 줄지 않고, 멈추지 않는다", (id) => {
    const config = configOf(id), roll = seeded(id.length * 31), s = emptyTable();
    let now = 0, inn = 0, out = 0, hands = 0, turns = 0, seen: TableState["last"] = null;
    for (let i = 0; i < 30_000; i++) {
      const effects = noEffects(), c = { config, now, roll, effects };
      for (const x of s.seats) if (x) x.seen = now;
      if (roll(12) === 0 && person(s, `p${roll(9)}`, now)) inn += BUY_IN;
      const someone = s.seats.find((x) => x && roll(700) === 0);
      if (someone) leave(s, c, someone.id);
      advance(s, c);
      const o = optionsFor(s), p = s.hand?.players[s.hand.turn], picker = s.hand?.picking ? s.hand.players.find((x) => !x.folded && !x.keep) : undefined;
      if (picker && roll(12)) { pick(s, c, picker.id, pairsOf(picker.cards)[roll(3)]!); now += 500; } else
      if (o && p && roll(12)) {
        const pick = roll(10), action: Action = pick < 2 ? { kind: "fold" } : pick < 7 || o.minTo > o.maxTo ? { kind: "call" } : { kind: "raise", to: roll(4) ? o.minTo : o.maxTo };
        act(s, c, p.id, action);
        turns++;
        now += 500;
      } else now = Math.max(now + 1, s.until);
      if (s.last && s.last !== seen) {
        seen = s.last;
        hands++;
        expect(s.last.rows.reduce((n, r) => n + r.net, 0)).toBe(0);
      }
      expect(effects.transfers.every((t) => t.amount > 0 && t.from !== t.to)).toBe(true);
      out += effects.out.reduce((n, x) => n + x.stack, 0);
      expect(s.seats.every((x) => !x || x.stack >= 0)).toBe(true);
      if (chipsOn(s) !== inn - out) throw new Error(`${i}번째: 탁자 ${chipsOn(s)}, 장부 ${inn - out}`);
    }
    expect(hands).toBeGreaterThan(1500);
    expect(turns).toBeGreaterThan(10_000);
  });

  it("다른 사람의 패와 남은 더미는 끝날 때까지 보내지 않는다", () => {
    const config = configOf("poker-1"), s = emptyTable(), c = { config, now: 0, roll: seeded(3), effects: noEffects() };
    person(s, "a"); person(s, "b");
    c.now = 3000;
    advance(s, c);
    const mine = viewTable(s, config, "a", 3000), other = viewTable(s, config, "c", 3000);
    expect(mine.seats[0]!.cards).toHaveLength(2);
    expect(mine.seats[0]!.cards.every((x) => x !== null)).toBe(true);
    expect(mine.seats[1]!.cards).toEqual([null, null]);
    expect(other.seats.flatMap((x) => x?.cards ?? []).every((x) => x === null)).toBe(true);
    expect(JSON.stringify(mine)).not.toContain("deck");
    act(s, c, s.hand!.players[s.hand!.turn]!.id, { kind: "fold" });
    // 모두 물러나 끝난 판은 이긴 사람의 패도 보여 주지 않는다.
    expect(s.last!.rows.every((r) => r.cards === null)).toBe(true);
  });

  it("칩을 다 건 사람은 자기가 건 만큼만 겨루고, 남는 칩은 돌아온다", () => {
    const config = configOf("seotda-1"), s = emptyTable(), c = { config, now: 0, roll: seeded(1), effects: noEffects() };
    person(s, "a"); person(s, "b"); person(s, "c");
    s.seats[1]!.stack = 20;
    c.now = 3000;
    advance(s, c);
    s.hand!.players.forEach((p) => { p.cards = p.id === "b" ? [4, 14] : p.id === "c" ? [18, 19] : [2, 15]; });
    while (s.hand) { const p: { id: string } = s.hand.players[s.hand.turn]!; act(s, c, p.id, p.id === "b" ? { kind: "call" } : s.hand.current ? { kind: "call" } : { kind: "raise", to: optionsFor(s)!.maxTo }); }
    // b는 38광땡으로 20개씩 60개를, 나머지 160개는 장땡인 c가 가져간다.
    expect(s.last!.rows.map((r) => [r.id, r.won])).toEqual(expect.arrayContaining([["a", 0], ["b", 60], ["c", 160]]));
    expect(c.effects.transfers.reduce((n, t) => n + t.amount, 0)).toBe(100);
  });

  it("3장 섯다: 두 장, 걸기, 한 장 더, 걸기, 고르기 차례로 가고 고른 두 장으로 겨룬다", () => {
    const config = configOf("seotda3-1"), start = () => {
      const s = emptyTable(), c = { config, now: 0, roll: seeded(5), effects: noEffects() };
      person(s, "a"); person(s, "b"); person(s, "c");
      c.now = 3000;
      advance(s, c);
      const round = () => { for (let i = 0; i < 3; i++) act(s, c, s.hand!.players[s.hand!.turn]!.id, { kind: "call" }); };
      expect(s.hand!.players.map((p) => p.cards.length)).toEqual([2, 2, 2]);
      expect(() => pick(s, c, "a", [0, 1])).toThrow();
      round();
      expect(s.hand!.players.map((p) => p.cards.length)).toEqual([3, 3, 3]);
      expect(new Set(s.hand!.players.flatMap((p) => p.cards)).size).toBe(9);
      round();
      expect(s.hand!.picking).toBe(true);
      const give = (id: string, cards: number[]) => { s.hand!.players.find((p) => p.id === id)!.cards = cards; };
      // a: 3월 광, 7월 앞장, 7월 / b: 9땡과 1월 / c: 2, 5, 8월
      give("a", [4, 12, 13]); give("b", [16, 17, 1]); give("c", [2, 8, 15]);
      return { s, c };
    };
    const { s, c } = start();
    const mine = viewTable(s, config, "a", c.now);
    expect(mine.picks!.map((p) => p.name)).toEqual(["7땡", "땡잡이", "망통"]);
    expect(mine.options).toBeNull();
    expect(viewTable(s, config, "z", c.now)).toMatchObject({ picking: true, picks: null });
    expect(() => pick(s, c, "a", [4, 16])).toThrow();
    // 가장 센 7땡 대신 땡잡이를 골라 9땡을 잡는다.
    pick(s, c, "a", [4, 12]);
    expect(() => pick(s, c, "a", [12, 13])).toThrow();
    expect(viewTable(s, config, "b", c.now).seats.find((x) => x?.id === "a")).toMatchObject({ keep: null, cards: [null, null, null] });
    expect(viewTable(s, config, "a", c.now)).toMatchObject({ picks: null });
    pick(s, c, "c", [2, 8]);
    expect(s.hand).not.toBeNull();
    c.now += PICK_MS;
    advance(s, c);
    // b는 고르지 않아 가장 센 두 장으로 겨뤘다.
    expect(s.last!.rows.map((r) => [r.id, r.label, r.net > 0]).sort()).toEqual([["a", "땡잡이", true], ["b", "9땡", false], ["c", "7끗", false]]);

    // 고르는 중에 남은 사람이 일어나면 기다리지 않고 겨룬다.
    const again = start();
    pick(again.s, again.c, "a", [12, 13]); pick(again.s, again.c, "b", [16, 17]);
    leave(again.s, again.c, "c");
    expect(again.s.last!.rows.find((r) => r.id === "b")!.net).toBe(2 * STAKE);
    expect(chipsOn(again.s)).toBe(3 * BUY_IN - again.c.effects.out[0]!.stack);
  });

  it("차례를 넘기면 죽고, 자리를 비우면 남은 칩을 들고 일어난다", () => {
    const config = configOf("seotda-1"), s = emptyTable(), c = { config, now: 0, roll: seeded(1), effects: noEffects() };
    person(s, "a"); person(s, "b");
    expect(needsWork(s, config, 1000)).toBe(false);
    expect(needsWork(s, config, 2000)).toBe(true);
    c.now = 2000;
    advance(s, c);
    act(s, c, s.hand!.players[0]!.id, { kind: "raise", to: 10 });
    const late = s.hand!.players[s.hand!.turn]!.id;
    c.now += TURN_MS;
    advance(s, c);
    expect(s.last!.rows.find((r) => r.id === late)!.net).toBe(-STAKE);
    s.seats.forEach((x) => { if (x && x.id !== late) x.seen = c.now + ABSENT_MS; });
    c.now += ABSENT_MS + 1;
    advance(s, c);
    expect(c.effects.out).toEqual([{ id: late, round: `r-${late}`, stack: BUY_IN - STAKE }]);
  });

  it.each(["seotda-free", "seotda3-free", "poker-free"])("%s: 혼자 앉아도 컴퓨터와 판이 이어지고, 일어나면 컴퓨터도 떠난다", (id) => {
    const config = configOf(id), s = emptyTable(), c = { config, now: 0, roll: seeded(9), effects: noEffects() };
    person(s, "a");
    let hands = 0, sits = 1, last: TableState["last"] = null;
    for (let i = 0; i < 3000; i++) {
      c.now = Math.max(c.now + 100, s.until);
      if (!s.seats.some((x) => x?.id === "a")) { person(s, "a", c.now); sits++; }
      s.seats.find((x) => x?.id === "a")!.seen = c.now;
      if (s.hand?.players[s.hand.turn]?.id === "a") act(s, c, "a", { kind: "call" });
      advance(s, c);
      if (s.last && s.last !== last) { last = s.last; hands++; }
    }
    // 늘 콜만 하는 사람도 한 번 앉으면 여러 판을 한다.
    expect(hands / sits).toBeGreaterThan(5);
    expect(c.effects.transfers).toEqual([]);
    leave(s, c, "a");
    for (let i = 0; i < 100; i++) { c.now = Math.max(c.now + 1, s.until); advance(s, c); }
    expect(s.seats).toEqual(Array(6).fill(null));
    expect(needsWork(s, config, c.now + 1e9)).toBe(false);
  });
});
