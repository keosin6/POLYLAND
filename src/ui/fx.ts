import styles from "./fx.module.css";
import { sfx } from "./sound";

/**
 * 모든 게임이 함께 쓰는 화면 효과. 게임은 "여기서 무엇이 일어났다"만 알리고 그림은 이곳이 맡는다.
 * 화면을 1/3로 줄인 캔버스 하나에 점으로 그리고, 보여 줄 것이 없으면 아무 일도 하지 않는다.
 * 동작 줄이기를 켠 기기에서는 글만 잠깐 보인다.
 */
/** 화면 좌표. 요소에서 얻은 점은 그 요소를 기억해, 화면이 밀리거나 스크롤되어도 효과가 판을 따라간다. */
export type Point = readonly [x: number, y: number, on?: Anchor];
interface Anchor { el: Element; left: number; top: number }
type Where = Element | Point | null | undefined;
type Shape = "dot" | "spark" | "star" | "paper" | "coin" | "smoke" | "ember" | "drop";
interface Bit { shape: Shape | "ring" | "glow" | "flash" | "rays"; color: string; x: number; y: number; vx: number; vy: number; fall: number; drag: number; size: number; age: number; life: number; seed: number; w: number; h: number; on?: Anchor; goal?: readonly [number, number] }

/** 노을 진 마을에서 딴 색. 원색과 네온은 쓰지 않는다. */
export const HUES = {
  gold: ["#fff4cf", "#ffd98b", "#f0b95f", "#c98a3c"],
  party: ["#f0b95f", "#fff0d0", "#de8265", "#abc67c", "#8fbdd0", "#c39ad0"],
  fire: ["#fff0c0", "#ffc566", "#ef8a45", "#b8432f"],
  smoke: ["#8d86a0", "#6b647f", "#4c465e"],
  dust: ["#e2d3b4", "#bda886", "#94806a"],
  water: ["#f0fbff", "#b4dcec", "#7fb2d0"],
  leaf: ["#dcefb0", "#abc67c", "#7f9b57"],
  bad: ["#f2b0a0", "#d8685a", "#8f3a3c"],
  star: ["#ffffff", "#fff0bf", "#ffd98b"],
} as const;

const PX = 3, MAX = 700, TAU = Math.PI * 2;
interface Word { el: HTMLSpanElement; on?: Anchor }
let layer: HTMLDivElement | null = null, ctx: CanvasRenderingContext2D | null = null, bits: Bit[] = [], words: Word[] = [], raf = 0, last = 0, over: Element | null = null;

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
/** 광장의 화질을 낮춘 기기에서는 점도 줄인다. */
const amount = () => { try { return localStorage.getItem("polyland:quality") === "low" ? 0.45 : 1; } catch { return 1; } };
const rand = (from: number, to: number) => from + Math.random() * (to - from);
const any = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)]!;

/** 요소 안의 한 점을 화면 좌표로 바꾼다. fx와 fy는 0에서 1 사이. */
export function pointIn(el: Element | null | undefined, fx = 0.5, fy = 0.5): Point | null {
  const box = el?.getBoundingClientRect();
  return el && box && box.width ? [box.left + box.width * fx, box.top + box.height * fy, { el, left: box.left, top: box.top }] : null;
}
const place = (at: Where): Point | null => (!at ? null : at instanceof Element ? pointIn(at) : at);

function open(): boolean {
  if (!layer) {
    layer = document.createElement("div");
    layer.className = styles.layer!;
    layer.popover = "manual";
    layer.setAttribute("aria-hidden", "true");
    const canvas = document.createElement("canvas");
    layer.append(canvas);
    ctx = canvas.getContext("2d");
  }
  if (!layer.isConnected) document.body.append(layer);
  // 대화 상자가 새로 열렸으면 그 위로 다시 올린다.
  const modal = document.querySelector("dialog:modal");
  if (layer.matches(":popover-open") && modal !== over) layer.hidePopover();
  over = modal;
  if (!layer.matches(":popover-open")) layer.showPopover();
  return !!ctx;
}
function rest() { if (!bits.length && !words.length && layer?.matches(":popover-open")) layer.hidePopover(); }

function add(list: Bit[]) {
  if (!list.length || document.hidden || !open()) return;
  bits.push(...list);
  if (bits.length > MAX) bits = bits.slice(-MAX);
  wake();
}
function wake() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }

/** 이 장면에서 기준 요소들이 처음 자리에서 얼마나 움직였는지. 같은 요소는 한 번만 잰다. */
function tracker() {
  const boxes = new Map<Element, DOMRect | null>();
  return (on: Anchor | undefined): readonly [number, number] => {
    if (!on) return [0, 0];
    let box = boxes.get(on.el);
    if (box === undefined) boxes.set(on.el, (box = on.el.isConnected ? on.el.getBoundingClientRect() : null));
    // 사라진 요소의 효과는 그 자리에서 마저 끝난다.
    return box?.width ? [box.left - on.left, box.top - on.top] : [0, 0];
  };
}

function frame(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000), c = ctx!, w = Math.ceil(innerWidth / PX), h = Math.ceil(innerHeight / PX);
  last = now;
  if (c.canvas.width !== w || c.canvas.height !== h) { c.canvas.width = w; c.canvas.height = h; } else c.clearRect(0, 0, w, h);
  const moved = tracker();
  let kept = 0;
  for (const b of bits) {
    b.age += dt;
    if (b.age >= b.life) continue;
    bits[kept++] = b;
    if (b.age < 0) continue;
    const [dx, dy] = moved(b.on);
    c.setTransform(1, 0, 0, 1, Math.round(dx / PX), Math.round(dy / PX));
    paint(c, b, dt);
  }
  bits.length = kept;
  c.setTransform(1, 0, 0, 1, 0, 0);
  for (const w of words) { const [dx, dy] = moved(w.on); w.el.style.translate = dx || dy ? `${Math.round(dx)}px ${Math.round(dy)}px` : ""; }
  c.globalAlpha = 1;
  c.globalCompositeOperation = "source-over";
  if (kept || words.length) raf = requestAnimationFrame(frame);
  else { raf = 0; c.clearRect(0, 0, w, h); rest(); }
}

function paint(c: CanvasRenderingContext2D, b: Bit, dt: number) {
  const p = b.age / b.life, out = 1 - p, box = (x: number, y: number, w: number, h: number) => c.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
  if (b.goal) { const k = p * p; b.x += (b.goal[0] - b.x) * Math.min(1, k * dt * 26); b.y += (b.goal[1] - b.y) * Math.min(1, k * dt * 26); }
  const slow = Math.exp(-b.drag * dt);
  b.vx *= slow; b.vy = b.vy * slow + b.fall * dt;
  b.x += b.vx * dt; b.y += b.vy * dt;
  c.fillStyle = b.color;
  c.globalCompositeOperation = b.shape === "glow" || b.shape === "rays" || b.shape === "ember" ? "lighter" : "source-over";
  c.globalAlpha = p < 0.65 ? 1 : out / 0.35;
  const { x, y, size } = b;
  switch (b.shape) {
    case "dot": case "drop": box(x - size / 2, y - size / 2, size, b.shape === "drop" ? size * 1.6 : size); break;
    case "ember": { const s = Math.max(1, size * out); box(x - s / 2, y - s / 2, s, s); break; }
    case "spark": { const len = Math.hypot(b.vx, b.vy) * 0.045 * size, n = Math.max(1, Math.round(len)), v = Math.hypot(b.vx, b.vy) || 1; for (let i = 0; i < n; i++) box(x - (b.vx / v) * i, y - (b.vy / v) * i, 1, 1); break; }
    case "star": { const s = Math.max(1, Math.round(size * Math.sin(Math.min(1, p * 1.15) * Math.PI))); box(x - s, y, s * 2 + 1, 1); box(x, y - s, 1, s * 2 + 1); if (s > 1) box(x - 1, y - 1, 3, 3); break; }
    case "paper": { const turn = Math.abs(Math.cos(b.age * 9 + b.seed)); box(x + Math.sin(b.age * 4 + b.seed) * 2, y, size, Math.max(1, size * 0.8 * turn)); break; }
    case "coin": { const turn = Math.abs(Math.cos(b.age * 11 + b.seed)), cw = Math.max(1, size * turn); c.fillStyle = "#8a5a2c"; box(x - cw / 2 - 1, y - size / 2, cw + 2, size); box(x - cw / 2, y - size / 2 - 1, cw, size + 2); c.fillStyle = "#f0b95f"; box(x - cw / 2, y - size / 2, cw, size); c.fillStyle = "#fff0c4"; box(x - cw / 2, y - size / 2, Math.max(1, cw / 3), size - 1); break; }
    case "smoke": { const s = size * (0.6 + p * 1.2); c.globalAlpha = 0.7 * out; box(x - s / 2, y - s / 2 + 1, s, s - 2); box(x - s / 2 + 1, y - s / 2, s - 2, s); break; }
    case "ring": { const r = size * (1 - out ** 3), n = Math.max(8, Math.round(r * 5)), t = Math.max(1, Math.round(3 * out)); c.globalAlpha = out; for (let i = 0; i < n; i++) box(x + Math.cos((i / n) * TAU) * r, y + Math.sin((i / n) * TAU) * r, t, t); break; }
    case "glow": { const r = size * (0.7 + p * 0.4); for (let i = 4; i; i--) { c.globalAlpha = 0.13 * out; c.beginPath(); c.arc(Math.round(x), Math.round(y), (r * i) / 4, 0, TAU); c.fill(); } break; }
    case "flash": c.globalAlpha = 0.6 * out * out; box(x, y, b.w, b.h); break;
    case "rays": {
      c.globalAlpha = 0.2 * Math.sin(p * Math.PI);
      for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + b.age * 0.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * size, y + Math.sin(a) * size); c.lineTo(x + Math.cos(a + 0.28) * size, y + Math.sin(a + 0.28) * size); c.fill(); }
    }
  }
}

interface Burst { n?: number; colors?: readonly string[]; shape?: Shape; /** 튀는 빠르기(화면 픽셀/초) */ speed?: number; size?: number; life?: number; /** 아래로 끌리는 세기 */ fall?: number; /** 향하는 쪽(라디안, 위는 -π/2)과 벌어지는 폭 */ to?: number; wide?: number; /** 처음 흩어진 폭 */ spread?: number; /** 늦게 시작하기(초) */ wait?: number }
const bit = (b: Partial<Bit> & Pick<Bit, "shape" | "color" | "x" | "y" | "life">): Bit => ({ vx: 0, vy: 0, fall: 0, drag: 0, size: 2, age: 0, seed: Math.random() * 9, w: 0, h: 0, ...b });

function burst(at: Where, { n = 14, colors = HUES.star, shape = "dot", speed = 220, size = 2, life = 0.6, fall = 500, to = 0, wide = TAU, spread = 0, wait = 0 }: Burst = {}) {
  const from = place(at);
  if (!from || calm()) return;
  add(Array.from({ length: Math.max(1, Math.round(n * amount())) }, () => {
    const a = to + (Math.random() - 0.5) * wide, v = (speed * rand(0.35, 1)) / PX;
    return bit({ shape, on: from[2], color: any(colors), x: (from[0] + rand(-spread, spread)) / PX, y: (from[1] + rand(-spread, spread)) / PX, vx: Math.cos(a) * v, vy: Math.sin(a) * v, fall: fall / PX, drag: shape === "smoke" ? 2.5 : shape === "paper" ? 1.6 : 1, size: size * rand(0.7, 1.3), life: life * rand(0.65, 1.15), age: -wait });
  }));
}

function ring(at: Where, color: string = HUES.gold[1], radius = 60, { life = 0.45, wait = 0 } = {}) {
  const from = place(at);
  if (from && !calm()) add([bit({ shape: "ring", on: from[2], color, x: from[0] / PX, y: from[1] / PX, size: radius / PX, life, age: -wait })]);
}

function glow(at: Where, color: string = HUES.gold[2], radius = 70, { life = 0.5, wait = 0 } = {}) {
  const from = place(at);
  if (from && !calm()) add([bit({ shape: "glow", on: from[2], color, x: from[0] / PX, y: from[1] / PX, size: radius / PX, life, age: -wait })]);
}

/** 요소의 일부를 밝힌다. 자리는 요소 안의 비율(왼쪽, 위, 폭, 높이). */
function flash(el: Element | null | undefined, color: string = HUES.star[1], [x, y, w, h]: readonly [number, number, number, number] = [0, 0, 1, 1], { life = 0.32, wait = 0 } = {}) {
  const box = el?.getBoundingClientRect();
  if (el && box && !calm()) add([bit({ shape: "flash", on: { el, left: box.left, top: box.top }, color, x: (box.left + box.width * x) / PX, y: (box.top + box.height * y) / PX, w: (box.width * w) / PX, h: (box.height * h) / PX, life, age: -wait })]);
}

/** 동전이 한곳에서 다른 곳으로 날아간다. */
function fly(from: Where, to: Where, { n = 10, shape = "coin", colors = HUES.gold, wait = 0 }: Pick<Burst, "n" | "shape" | "colors" | "wait"> = {}) {
  const a = place(from), b = place(to);
  if (!a || !b || calm()) return;
  add(Array.from({ length: Math.max(1, Math.round(n * amount())) }, (_, i) => bit({ shape, on: b[2], color: any(colors), x: a[0] / PX, y: a[1] / PX, vx: rand(-60, 60), vy: rand(-70, 10), drag: 3, size: shape === "coin" ? 4 : 2, life: rand(0.6, 0.85), age: -wait - i * 0.03, goal: [b[0] / PX, b[1] / PX] })));
}

function word(at: Where, text: string, { color = "#fff0c4", size = 30, life = 900, rise = 46, wait = 0 } = {}) {
  const from = place(at);
  if (!from || document.hidden || !open()) return;
  const el = document.createElement("span");
  el.className = styles.word!;
  el.dataset.word = text;
  el.style.setProperty("--size", `${size}px`);
  el.style.setProperty("--color", color);
  layer!.append(el);
  // 화면 밖으로 잘리지 않게 안쪽으로 민다.
  const half = el.offsetWidth / 2 + 8, x = Math.max(half, Math.min(innerWidth - half, from[0])), y = Math.max(size + rise, from[1]);
  const put = (dy: number, scale: number) => `translate(${Math.round(x)}px, ${Math.round(y + dy)}px) translate(-50%, -50%) scale(${scale})`;
  const entry: Word = { el, on: from[2] };
  words.push(entry);
  wake();
  const move = calm()
    ? el.animate([{ opacity: 1, transform: put(0, 1) }, { opacity: 1, transform: put(0, 1) }], { duration: life, delay: wait * 1000, fill: "backwards" })
    : el.animate([{ opacity: 0, transform: put(8, 0.4) }, { opacity: 1, transform: put(-6, 1.25), offset: 0.14 }, { opacity: 1, transform: put(-10, 1), offset: 0.26 }, { opacity: 1, transform: put(-rise * 0.6, 1), offset: 0.75 }, { opacity: 0, transform: put(-rise, 1) }], { duration: life, delay: wait * 1000, fill: "backwards" });
  move.finished.catch(() => {}).finally(() => { el.remove(); words = words.filter((w) => w !== entry); rest(); });
}

/** 화면이 아니라 놀이판만 흔든다. power는 흔들리는 폭(픽셀). */
function shake(el: Element | null | undefined, power = 6, ms = 260) {
  if (!el || calm()) return;
  const steps = Math.max(4, Math.round(ms / 45));
  el.animate(Array.from({ length: steps + 1 }, (_, i) => { const k = power * (1 - i / steps); return { transform: i === steps ? "none" : `translate(${Math.round((i % 2 ? -1 : 1) * k)}px, ${Math.round((i % 4 < 2 ? 1 : -1) * k * 0.5)}px)` }; }), { duration: ms });
}

/** 크기가 살짝 튀게 한다. */
function pop(el: Element | null | undefined, scale = 1.18, ms = 220) {
  if (el && !calm()) el.animate([{ transform: "scale(1)" }, { transform: `scale(${scale})`, offset: 0.35 }, { transform: "scale(1)" }], { duration: ms });
}

/** 터지는 폭발: 불꽃, 연기, 파편. */
function blast(at: Where, power = 1, wait = 0) {
  sfx("boom", { loud: Math.min(1, power), pitch: 1.25 - Math.min(1.5, power) * 0.25, wait });
  glow(at, HUES.fire[2], 110 * power, { life: 0.4, wait });
  ring(at, HUES.fire[1], 100 * power, { wait });
  burst(at, { n: 26 * power, colors: HUES.fire, shape: "ember", speed: 420 * power, size: 5, fall: 260, life: 0.65, wait });
  burst(at, { n: 12 * power, colors: HUES.fire, shape: "spark", speed: 620 * power, size: 2, fall: 500, life: 0.5, wait });
  burst(at, { n: 9 * power, colors: HUES.smoke, shape: "smoke", speed: 130 * power, size: 9, fall: -110, life: 1, wait: wait + 0.06 });
}

/** 축하. level 1은 작은 승리, 2는 이긴 판, 3은 좀처럼 없는 일. */
function cheer(el: Element | null | undefined, level: 1 | 2 | 3 = 2) {
  const middle = pointIn(el, 0.5, 0.45);
  if (!middle) return;
  sfx(`cheer${level}`);
  if (level > 1) add(calm() ? [] : [bit({ shape: "rays", on: middle[2], color: "#e0a045", x: middle[0] / PX, y: middle[1] / PX, size: (level === 3 ? 420 : 260) / PX, life: level === 3 ? 2 : 1.3 })]);
  ring(middle, HUES.gold[1], 90 * level);
  burst(middle, { n: 12 * level, shape: "star", colors: HUES.star, speed: 330, size: 4, fall: 80, life: 0.9 });
  for (let i = 0; i < level; i++) for (const side of [0, 1]) burst(pointIn(el, side, 0.95), { n: 26, shape: "paper", colors: HUES.party, speed: 900, size: 3.4, fall: 620, to: side ? -Math.PI * 0.64 : -Math.PI * 0.36, wide: 0.7, life: 1.8, wait: i * 0.28 });
}

/** 딴 만큼 쏟아지는 동전. */
function coins(at: Where, n = 14, wait = 0) {
  sfx("coins", { wait });
  glow(at, HUES.gold[2], 90, { wait });
  burst(at, { n, shape: "coin", colors: HUES.gold, speed: 520, size: 4.4, fall: 1100, to: -Math.PI / 2, wide: 1.7, life: 1, wait });
  burst(at, { n: n * 0.8, shape: "star", colors: HUES.star, speed: 260, size: 3, fall: 60, life: 0.7, wait });
}

const puff = (at: Where, n = 7, wait = 0) => burst(at, { n, shape: "smoke", colors: HUES.dust, speed: 120, size: 4, fall: -40, life: 0.5, wait });

/** 남은 효과를 모두 치운다. 새 판이 시작되는데 지난 판의 "2배!"가 남아 있으면 헷갈린다. */
function clear() { bits.length = 0; for (const w of words) for (const a of w.el.getAnimations()) a.cancel(); }

export const fx = { clear, burst, ring, glow, flash, fly, word, shake, pop, blast, cheer, coins, puff };
