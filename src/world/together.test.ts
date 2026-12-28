import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { waitFor } from "@/modules/plaza/plaza";
import type { WorldPerson } from "./scene";
import { joinPlaza } from "./together";
import { createWalker, type TrailPoint } from "./walker";

vi.mock("@/modules/avatar/sprite", async (load) => ({ ...(await load<object>()), loadSheets: async () => undefined }));

const SPEED = 4, FRAME = 25;
/** 서버 하나와 여러 사람을 가짜 시간으로 돌린다. route는 t(ms)일 때 걸어온 시간(ms)이다. */
async function meet(routes: ((t: number) => number)[], seconds: number) {
  const there = new Map<number, { nickname: string; look: string[]; trail: TrailPoint[] }>(), limit = 60_000;
  let requests = 0, caller = 0;
  vi.stubGlobal("document", { hidden: false, addEventListener() {}, removeEventListener() {} });
  vi.stubGlobal("fetch", async (_: string, { body }: { body: string }) => {
    const raw = JSON.parse(body) as { trail?: TrailPoint[]; idle: number }, me = raw.trail ? Math.round(raw.trail.at(-1)![2]) : caller;
    await new Promise((r) => setTimeout(r, 60 + ((requests * 37) % 120)));
    if (!raw.trail) { there.delete(me); return Response.json({ wait: null, people: [] }); }
    requests++;
    const people = [...there].filter(([id]) => id !== me).map(([, p]) => p);
    there.set(me, { nickname: `n${me}`, look: [], trail: raw.trail });
    return Response.json({ wait: waitFor(requests, limit, people.length, raw.idle), people });
  });
  const start = Date.now(), shown = new Map<string, ReturnType<typeof createWalker>>();
  const joined = routes.map((_, i) => joinPlaza({ onStatus() {}, setPeople(people: readonly WorldPerson[]) {
    if (i === 0) for (const p of people) { const w = shown.get(p.nickname); if (w) w.push(p.trail); else shown.set(p.nickname, createWalker(p.trail)); }
  } }));
  const lags: number[] = [], stops: boolean[] = [];
  for (let t = 0; t < seconds * 1000; t += FRAME) {
    vi.setSystemTime(start + t);
    // 저마다 다른 때에 들어온다.
    routes.forEach((route, i) => { if (t < i * 470) return; caller = i; joined[i]!.move((route(t) / 1000) * SPEED, i); });
    await vi.advanceTimersByTimeAsync(FRAME);
    const walker = shown.get("n1");
    if (!walker) continue;
    const step = walker.step(FRAME), real = (routes[1]!(t) / 1000) * SPEED;
    // 걷는 중에 몇 초 전 자리에 보이는지
    if (t > 10_000 && routes[1]!(t) !== routes[1]!(t - FRAME)) { lags.push((real - step.x) / SPEED); stops.push(!step.moving); }
  }
  joined.forEach((j) => j.stop());
  lags.sort((a, b) => a - b);
  return { usual: lags[lags.length >> 1]!, late: lags[Math.floor(lags.length * 0.95)]!, stalled: stops.filter(Boolean).length / stops.length, perMinute: (requests / routes.length / seconds) * 60 };
}

beforeEach(() => { vi.useFakeTimers({ now: 1_800_000_000_000 }); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

const walking = (t: number) => t, standing = () => 0;
/** 4초 걷고 5초 서 있기를 되풀이한다. */
const strolling = (t: number) => Math.floor(t / 9000) * 4000 + Math.min(4000, t % 9000);

it("둘이 있으면 2초 안팎 뒤에서 따라오고, 섰다 걸어도 더 밀리지 않는다", async () => {
  const on = await meet([walking, walking], 90), off = await meet([walking, strolling], 90), watching = await meet([standing, walking], 90);
  if (process.env.SHOW) console.log(JSON.stringify({ on, off, watching, ten: await meet(Array(10).fill(walking), 60), quiet: await meet([standing, standing], 60) }));
  expect(on.usual).toBeLessThan(2.2);
  expect(on.stalled).toBeLessThan(0.05);
  expect(off.usual).toBeLessThan(2.2);
  expect(watching.usual).toBeLessThan(3.5);
});

it("모두 서 있으면 덜 묻는다", async () => {
  expect((await meet([standing, standing], 28)).perMinute).toBeLessThan((await meet([standing, walking], 28)).perMinute * 0.7);
});
