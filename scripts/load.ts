/**
 * 여러 명이 저마다 다른 게임을 동시에 할 때 서버가 버티는지 잰다. 이 컴퓨터의 서버와 DB에만 쓴다.
 * 서버는 가짜 디스코드로 띄워 둔다: NODE_OPTIONS="--import ./tests/e2e/support/mock-discord.mjs" pnpm start
 * 사용: pnpm load [사람 수=50] [초=40] [casino | yut | duel]
 * yut을 붙이면 모두 윷놀이 큰마당에 모인다.
 * duel을 붙이면 둘씩 짝지어 대결한다.
 * casino를 붙이면 탁자 여섯 곳을 채우고 나머지는 크래시와 블랙잭을 한다.
 */
import { drizzle } from "drizzle-orm/postgres-js";
import { eq } from "drizzle-orm";
import { connect } from "../src/db/connect";
import * as schema from "../src/db/schema";
import { GAME_CATALOG, modesOf } from "../src/games/catalog";
import { GAME_CORES } from "../src/games/cores";
import type { ReplayEvent } from "../src/games/sdk/types";
import { STARTER_HAIR, STARTER_OUTFITS } from "../src/modules/avatar/catalog";
import { TABLES } from "../src/modules/casino/config";
import type { TableView } from "../src/modules/casino/table";
import { chooseMove, DUEL_GAMES, type DuelGameId } from "../src/modules/duel/games";
import type { DuelNews, DuelView } from "../src/modules/duel/duels";
import { swap } from "../src/modules/duel/room";
import type { RoomNews, RoomView } from "../src/modules/yut/rooms";
import { applyPoints } from "../src/modules/points/ledger";
import { completeWelcome } from "../src/modules/profile/profile";

const { APP_URL = "http://localhost:3000", DATABASE_URL = "" } = process.env;
const local = (url: string) => ["localhost", "127.0.0.1"].includes(new URL(url).hostname);
if (!local(APP_URL) || !local(DATABASE_URL)) throw new Error("이 컴퓨터의 서버와 DB에서만 쓸 수 있어요");
const people = Number(process.argv[2] ?? 50), seconds = Number(process.argv[3] ?? 40), inCasino = process.argv[4] === "casino", inYut = process.argv[4] === "yut", inDuel = process.argv[4] === "duel";

const client = connect(DATABASE_URL, { max: 5 });
const db = drizzle(client, { schema });
const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));
const pick = <T>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)]!;
const times = new Map<string, number[]>(), errors = new Map<string, number>(), ended = new Map<string, number>();
const add = (map: Map<string, number>, key: string) => map.set(key, (map.get(key) ?? 0) + 1);

class Player {
  cookie = "";
  id = "";
  constructor(readonly index: number) {}

  async call(kind: string, path: string, body?: unknown): Promise<{ status: number; data: unknown }> {
    const from = performance.now();
    try {
      const response = await fetch(APP_URL + path, {
        method: body === undefined ? "GET" : "POST", redirect: "manual",
        headers: { cookie: this.cookie, origin: new URL(APP_URL).origin, "x-forwarded-for": `10.8.${this.index >> 8}.${this.index & 255}`, ...(body !== undefined && { "content-type": "application/json" }) },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      for (const c of response.headers.getSetCookie()) this.cookie = [...this.cookie.split("; ").filter((x) => x && !x.startsWith(`${c.split("=")[0]}=`)), c.split(";")[0]].join("; ");
      const text = await response.text();
      if (kind) times.set(kind, [...(times.get(kind) ?? []), performance.now() - from]);
      // 아무렇게나 두므로 규칙에 어긋난 수가 섞인다. 그것은 오류로 세지 않는다.
      if (kind && response.status !== 200 && !(kind === "한 수" && response.status === 400)) add(errors, `${kind} ${response.status} ${text.slice(0, 80)}`);
      return { status: response.status, data: response.headers.get("content-type")?.includes("json") && text ? JSON.parse(text) : response.headers.get("location") };
    } catch (error) {
      add(errors, `${kind} 연결 실패 ${String((error as Error).cause ?? error)}`);
      return { status: 0, data: null };
    }
  }

  async enter() {
    const discordId = `7${Date.now()}${String(this.index).padStart(4, "0")}`;
    const { data } = await this.call("", "/api/auth/sign-in/social", { provider: "discord", callbackURL: "/" });
    const state = new URL((data as { url: string }).url).searchParams.get("state");
    const names = Buffer.from(JSON.stringify({ nick: `부하${discordId.slice(-9)}` })).toString("base64url");
    await this.call("", `/api/auth/callback/discord?code=member.${discordId}.${names}&state=${state}`);
    const [account] = await db.select().from(schema.accounts).where(eq(schema.accounts.accountId, discordId));
    if (!account) throw new Error("로그인하지 못했어요");
    this.id = account.userId;
    await completeWelcome(db, account.userId, { hair: STARTER_HAIR[0]!.id, outfit: STARTER_OUTFITS[0]!.id, hat: true, hairColor: null });
    if (inCasino || inDuel) await applyPoints(db, { userId: account.userId, amount: 1000, reason: "admin_adjust", idempotencyKey: `admin:load-${discordId}` });
  }

  /** 도박장에서 화면과 같은 간격으로 소식을 묻고, 차례가 오면 고른다. */
  async gamble(until: number) {
    // 넷 중 셋은 탁자에 여섯씩 앉고, 하나는 혼자 하는 놀이를 돈다.
    const table = this.index % 4 === 3 ? undefined : TABLES[Math.floor((this.index - Math.floor(this.index / 4)) / 6)];
    await this.call("화면", table ? `/casino/table/${table.id}` : "/casino/crash");
    if (table) {
      const path = `/api/casino/table/${table.id}`;
      await this.call("앉기", path, { kind: "sit" });
      while (Date.now() < until) {
        const { data } = await this.call("소식", path, { kind: "look" }), view = (data as { view?: TableView } | null)?.view;
        if (!view?.me) await this.call("앉기", path, { kind: "sit" });
        if (view?.picks) { await sleep(500 + Math.random() * 1500); await this.call("패 고르기", path, { kind: "pick", cards: view.picks[0]!.cards }); }
        const o = view?.options;
        if (o) { await sleep(600 + Math.random() * 900); await this.call("걸기", path, { kind: "act", step: view.step, action: Math.random() < 0.2 ? { kind: "fold" } : Math.random() < 0.15 && o.minTo <= o.maxTo ? { kind: "raise", to: o.minTo } : { kind: "call" } }); }
        await sleep(2500);
      }
      return void (await this.call("일어나기", path, { kind: "leave" }));
    }
    while (Date.now() < until) {
      const { data } = await this.call("크래시 시작", "/api/casino/crash", { do: "start", bet: 10, auto: 1.5 }), id = (data as { view?: { id: string } } | null)?.view?.id;
      if (id) await this.call("", "/api/casino/crash", { do: "watch", id });
      const dealt = await this.call("블랙잭", "/api/casino/blackjack", { do: "start", bet: 10 }), hand = (dealt.data as { view?: { id: string; outcome: string | null } } | null)?.view;
      await sleep(1000);
      if (hand && !hand.outcome) await this.call("블랙잭", "/api/casino/blackjack", { do: "move", id: hand.id, move: "stand", count: 2 });
      await sleep(1000);
      const quick = await this.call("슬롯머신", "/api/casino/slots", { bet: 10, pick: "go" });
      for (const { data: reply } of [data, dealt.data, quick.data].map((x) => ({ data: x as { raid?: { id: string } | null } | null }))) if (reply?.raid) {
        const run = await this.call("도망치기", "/api/casino/raid", { do: "start", id: reply.raid.id }), keys = (run.data as { view: { keys: string[] } }).view.keys;
        await this.call("도망치기", "/api/casino/raid", { do: "finish", id: reply.raid.id, pressed: keys });
      }
      await sleep(1000);
    }
  }

  /** 다섯 놀이로 나뉘어 상대를 찾고, 화면과 같은 간격으로 묻고 둔다. */
  async duel(until: number) {
    const game = DUEL_GAMES[Math.floor(this.index / 2) % DUEL_GAMES.length]!.id as DuelGameId;
    await this.call("화면", "/duel");
    while (Date.now() < until) {
      const { data } = await this.call("상대 찾기", "/api/duel", { game, setup: "inner", stake: 10 }), id = (data as { id?: string } | null)?.id;
      if (!id) { add(errors, `상대 찾기 ${JSON.stringify(data).slice(0, 80)}`); return; }
      await this.call("방 화면", `/duel/${id}`);
      let step = -1, view: DuelView | undefined;
      const send = async (kind: string, action: object) => {
        const { data } = await this.call(kind, `/api/duel/${id}`, { step, ...action }), news = (data as { news?: DuelNews } | null)?.news;
        if (!news) return add(errors, `${kind} ${JSON.stringify(data).slice(0, 80)}`);
        step = news.step; view = news.view ?? view;
      };
      await send("소식", { kind: "look" });
      while (view && view.phase !== "over" && Date.now() < until) {
        const seat = view.seats[0]?.id === this.id ? 0 : 1;
        if (view.phase === "play" && swap(view, view.game!.turn) === seat) {
          await sleep(1500 + Math.random() * 2500);
          await send("두기", { kind: "move", moves: view.moves, move: chooseMove(game, view.game!, { level: "easy", random: Math.random, clock: () => performance.now() }) as object });
        } else { await sleep(2000); await send("소식", { kind: "look" }); }
      }
      await this.call("나가기", `/api/duel/${id}`, { kind: "leave", step });
    }
  }

  /** 한 마당에 모두 모여 화면과 같은 간격으로 묻고, 차례가 오면 던지고 옮긴다. */
  async yut(until: number) {
    const path = "/api/yut/big", known = { step: -1, roster: -1 };
    let view: RoomView | undefined, me = "";
    const send = async (kind: string, action: object) => {
      const { data } = await this.call(kind, path, { ...known, event: view?.event ?? 0, ...action }), news = (data as { news?: RoomNews } | null)?.news;
      if (!news) return add(errors, `${kind} ${JSON.stringify(data).slice(0, 80)}`);
      Object.assign(known, { step: news.step, roster: news.roster });
      view = news.view ?? view;
    };
    await this.call("화면", "/yut/big");
    await send("들어가기", { kind: "join", team: null });
    me = this.id;
    while (Date.now() < until) {
      if (view && view.phase !== "play" && view.host === me) { await sleep(3000); await send("시작", { kind: "start" }); }
      while (view?.phase === "play" && view.actor === me && Date.now() < until) {
        await sleep(1200 + Math.random() * 1500);
        const o = view.options[0];
        if (view.stage === "throw") await send("던지기", { kind: "throw" }); else await send("옮기기", { kind: "move", piece: o!.piece, roll: o!.roll });
      }
      await sleep(3000);
      await send("소식", { kind: "look" });
    }
    await send("나가기", { kind: "leave" });
  }

  /** 한 판을 사람의 속도로 끝까지 한다. */
  async play(gameId: string, until: number) {
    const game = GAME_CATALOG.find((g) => g.id === gameId)!, core = GAME_CORES[gameId]!, mode = pick(modesOf(game)).id;
    await this.call("화면", `/arcade/${gameId}`);
    const begun = Date.now(), { status, data } = await this.call("시작", "/api/runs", { gameId, mode });
    if (status !== 200) return void (await sleep(3000));
    const { runId, seed, view } = data as { runId: string; seed: string | null; view: Record<string, unknown> };
    if (game.verification === "server") {
      for (let turn = 0, now = view; turn < 200 && Date.now() < until; turn++) {
        await sleep(700 + Math.random() * 1100);
        const reply = await this.call("한 수", `/api/runs/${runId}/input`, { input: serverMove(gameId, mode, now, turn) });
        if (reply.status !== 200) continue;
        const { view: next, result } = reply.data as { view: Record<string, unknown>; result: { status: string } | null };
        now = next;
        if (result) { add(ended, `${result.status}`); break; }
      }
      return;
    }
    let state = core.init(seed!, mode), tick = 0;
    const events: ReplayEvent[] = [], inputs = REALTIME[gameId]!;
    while (!core.result(state).over && tick < 200_000) {
      for (const input of inputs(tick, state as Record<string, unknown>)) {
        try { state = core.apply(state, input); events.push({ tick, input }); } catch { /* 지금은 할 수 없는 입력 */ }
        if (core.result(state).over) break;
      }
      if (core.result(state).over) break;
      if (core.tick) { state = core.tick(state); tick++; }
    }
    const wait = Math.max(3000, (core.minDurationMs?.(state) ?? 0) + 300) - (Date.now() - begun);
    if (Date.now() + wait > until) return;
    await sleep(wait);
    const done = await this.call("끝", `/api/runs/${runId}/finish`, { events, endTick: tick });
    add(ended, (done.data as { status?: string } | null)?.status ?? "오류");
    await this.call("화면", `/arcade/${gameId}`);
  }
}

let toggle = 0;
const REALTIME: Record<string, (tick: number, state: Record<string, unknown>) => unknown[]> = {
  "2048": () => (Math.random() < 0.004 ? ["end"] : [pick(["up", "down", "left", "right"])]),
  reaction: () => [180 + Math.floor(Math.random() * 200)],
  "block-stack": (t) => (t % 12 ? [] : [pick(["left", "right", "cw", "hard"])]),
  snake: (t) => (t % 4 ? [] : [["right", "down", "left", "up"][Math.floor(t / 4) % 4]]),
  "bubble-shooter": () => [{ dx: Math.floor(Math.random() * 1600) - 800, dy: 100 + Math.floor(Math.random() * 900) }],
  "endless-run": (t) => (t % 25 ? [] : ["jump"]),
  fishing: (t) => (t % 9 ? [] : [++toggle % 2 ? "down" : "up"]),
  "whack-a-mole": (_, s) => (Math.random() < 0.05 ? (s.up as { hole: number }[]).slice(0, 1).map(({ hole }) => ({ hole })) : []),
  typing: (_, s) => (Math.random() < 0.02 ? (s.words as { text: string }[]).slice(0, 1).map(({ text }) => text) : []),
};

function serverMove(gameId: string, mode: string, view: Record<string, unknown>, turn: number): unknown {
  const n = (max: number) => Math.floor(Math.random() * max);
  switch (gameId) {
    case "minesweeper": return { cells: [n(81)] };
    case "sudoku": return turn ? { grid: Array.from({ length: 81 }, (_, i) => { const c = String(view.puzzle ?? "")[i]; return c && c !== "0" ? c : 1 + n(9); }).join("") } : { start: true };
    case "gomoku": { const board = String(view.board), side = Math.sqrt(board.length), near = [...board].flatMap((c, i) => (c === "." && Math.abs((i % side) - side / 2) < 4 && Math.abs(i / side - side / 2) < 4 ? [i] : [])); return { cell: pick(near) }; }
    case "solitaire": return turn > 25 ? "end" : "draw";
    case "tic-tac-toe": return view.ended ? { next: true } : { cell: pick([...String(view.board)].flatMap((c, i) => (c === "." ? [i] : []))) };
    case "memory-cards": return { card: n(mode === "easy" ? 12 : 16) };
    default: return { digits: [..."1234567890"].sort(() => Math.random() - 0.5).slice(0, mode === "easy" ? 3 : 4).join("") };
  }
}

const players = Array.from({ length: people }, (_, i) => new Player(i));
for (let i = 0; i < people; i += 10) await Promise.all(players.slice(i, i + 10).map((p) => p.enter()));
console.log(`${people}명이 들어왔어요. ${seconds}초 동안 게임해요.`);
const games = GAME_CATALOG.filter((g) => g.status === "live").map((g) => g.id), until = Date.now() + seconds * 1000;
await Promise.all(players.map(async (p) => { if (inCasino) return p.gamble(until); if (inYut) return p.yut(until); if (inDuel) return p.duel(until); for (let i = p.index; Date.now() < until; i++) await p.play(games[i % games.length]!, until); }));

// 마지막으로 모두가 같은 순간에 새 판을 연다.
await Promise.all(players.map((p) => p.call("동시에 시작", "/api/runs", { gameId: "2048", mode: "default" })));

for (const [kind, list] of times) {
  const sorted = list.sort((a, b) => a - b), at = (q: number) => Math.round(sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * q))]!);
  console.log(`${kind}: ${list.length}번, 보통 ${at(0.5)}ms, 느린 5% ${at(0.95)}ms, 최대 ${at(1)}ms`);
}
console.log("끝난 판", Object.fromEntries(ended));
console.log("오류", errors.size ? Object.fromEntries(errors) : "없음");
await client.end();
