import type { Rarity } from "@/modules/avatar/catalog";

/** 정사각형으로 그리고 화면에 맞춰 가운데만 보여 준다. 중요한 것은 모두 가운데 110칸 안에 둔다. */
export const SCENE = 240;
export type Phase = "idle" | "shake" | "burst" | "reveal";

interface Tone { light: string; deep: string; sparks: readonly string[]; count: number; shake: number }
/** 등급마다 빛의 색, 조각의 수, 흔들리는 시간(ms)이 다르다. */
const TONES: Readonly<Partial<Record<Rarity, Tone>>> = {
  uncommon: { light: "214 226 150", deep: "122 156 84", sparks: ["#dfe8a4", "#9ab46c", "#f6ead2"], count: 70, shake: 1300 },
  rare: { light: "164 204 240", deep: "88 122 190", sparks: ["#cfe6f8", "#7fa8dc", "#f6ead2", "#b9a4e0"], count: 130, shake: 1700 },
  epic: { light: "255 220 138", deep: "206 122 74", sparks: ["#fff3c4", "#f0b95f", "#e58f6a", "#e6a4c0", "#f6ead2"], count: 240, shake: 2500 },
};
const PLAIN: Tone = { light: "255 224 160", deep: "168 116 95", sparks: ["#ffe6a4", "#f0b95f"], count: 40, shake: 1300 };
export const toneOf = (rarity: Rarity | null) => (rarity && TONES[rarity]) || PLAIN;

const X = SCENE / 2, CHEST_Y = 128, MOUTH = CHEST_Y + 20;
type Rect = readonly [color: string, x: number, y: number, w: number, h: number];
/** 상자마다 나무와 쇠의 색이 다르다. */
const WOODS = { mascot: ["#e08cb0", "#ffd8a8", "#a85480", "#6c3458"], hangout: ["#3c4468", "#f0c050", "#2c3050", "#1e2038"], hair: ["#b0605e", "#d88a7c", "#7c3f4a", "#5a2a38"], outfit: ["#566a9c", "#7f97c8", "#3b4a78", "#2a3458"], gala: ["#8a4470", "#c078a0", "#5f2c54", "#44203e"], treasure: ["#3f7a72", "#6fb0a0", "#2a5656", "#1e4044"], effect: ["#6a4ab0", "#a88af0", "#463080", "#2c2058"], police: ["#34508a", "#6f94d0", "#243868", "#1a2848"], legend: ["#a8702c", "#e8b85c", "#7a4a24", "#54301c"],
  wuxia: ["#3c6c9c", "#a8d8f0", "#28486c", "#1c3048"], dessert: ["#e88ca4", "#fff0dc", "#a8586c", "#6c3848"], mood: ["#7c6cc0", "#ffd8a8", "#50448c", "#342c60"],
  season: ["#c8708c", "#f4b8c8", "#8c4864", "#602f48"], critter: ["#5c9c64", "#a0d890", "#3c6c4c", "#284a38"], myth: ["#c89848", "#fff0b8", "#8c6430", "#604020"], folklore: ["#a83c3c", "#e88468", "#702834", "#4c1c28"],
  night: ["#4a3868", "#8468ac", "#30244c", "#1e1834"], machine: ["#8c6444", "#c89c6c", "#5c4034", "#3c2a26"], fable: ["#c8586c", "#ffb0a8", "#8c3850", "#5c2438"], nature: ["#7c8c3c", "#c0d068", "#546030", "#384024"], adventure: ["#7c5434", "#b88850", "#543828", "#38261e"] } as const;

function chest(ctx: CanvasRenderingContext2D, boxId: string, open: boolean, dx: number, dy: number, squash: number) {
  const [wood, bright, dark, deep] = WOODS[boxId as keyof typeof WOODS] ?? WOODS.hair;
  const lid: Rect[] = open
    ? [["#33202a", 2, 0, 20, 9], [wood, 3, 1, 18, 6], [bright, 3, 1, 18, 1], [deep, 3, 7, 18, 1], ["#d9a441", 4, 1, 2, 7], ["#d9a441", 18, 1, 2, 7], ["#ffe6a4", 3, 9, 18, 2], ["#fff8dc", 6, 9, 12, 2]]
    : [["#33202a", 2, 4, 20, 8], [wood, 3, 5, 18, 6], [bright, 4, 5, 16, 1], [dark, 3, 10, 18, 1], ["#d9a441", 4, 5, 2, 6], ["#d9a441", 18, 5, 2, 6], ["#fff0b8", 4, 5, 1, 2], ["#fff0b8", 18, 5, 1, 2]];
  const body: Rect[] = [
    ["#33202a", 1, 11, 22, 11], [dark, 2, 12, 20, 9], [wood, 2, 12, 20, 6], [bright, 2, 12, 20, 1], [dark, 2, 16, 20, 1], [deep, 2, 20, 20, 1],
    ["#d9a441", 4, 12, 2, 9], ["#d9a441", 18, 12, 2, 9], ["#fff0b8", 4, 12, 1, 3], ["#fff0b8", 18, 12, 1, 3], ["#a8703a", 4, 19, 2, 2], ["#a8703a", 18, 19, 2, 2],
    ["#33202a", 9, 11, 6, 6], ["#d9a441", 10, 11, 4, 5], ["#fff0b8", 10, 11, 3, 1], ["#33202a", 11, 13, 2, 2],
  ];
  const sy = 2 - squash, sx = 2 + squash * 0.7;
  for (const [color, x, y, w, h] of [...lid, ...body]) {
    ctx.fillStyle = color;
    const x0 = Math.round(X + dx + (x - 12) * sx), x1 = Math.round(X + dx + (x + w - 12) * sx);
    const base = CHEST_Y + 44 + dy, y0 = Math.round(base - (22 - y) * sy), y1 = Math.round(base - (22 - y - h) * sy);
    ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  }
}

/** 밤의 등불 사당. 움직이지 않으므로 한 번만 그려 둔다. */
function drawRoom(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SCENE;
  const ctx = canvas.getContext("2d")!;
  const sky = ["#171b35", "#1d2240", "#262a4e", "#33315c", "#453a69", "#5d4872", "#7a5877"];
  sky.forEach((color, i) => { ctx.fillStyle = color; ctx.fillRect(0, i * 22, SCENE, 23); });
  // 하늘 띠의 경계를 점으로 섞는다.
  sky.slice(1).forEach((color, i) => { ctx.fillStyle = color; for (let x = 0; x < SCENE; x += 2) { ctx.fillRect(x, (i + 1) * 22 - 1, 1, 1); if (x % 4 === 0) ctx.fillRect(x + 1, (i + 1) * 22 - 3, 1, 1); } });
  const roof = (cx: number, y: number, half: number) => {
    ctx.fillStyle = "#1a1c33";
    for (let i = 0; i < 16; i++) ctx.fillRect(Math.round(cx - half * (0.35 + i / 22)), y + i, Math.round(2 * half * (0.35 + i / 22)), 1);
    ctx.fillRect(cx - half * 0.8, y + 16, half * 1.6, 60);
    ctx.fillStyle = "#e0a45c";
    for (const x of [-0.4, 0.2]) ctx.fillRect(Math.round(cx + half * x), y + 24, 4, 6);
  };
  roof(26, 104, 30); roof(214, 100, 32); roof(78, 118, 20); roof(166, 120, 19);
  ctx.fillStyle = "#2a2743"; ctx.fillRect(0, 152, SCENE, 88);
  for (let row = 0, y = 152; y < SCENE; row++, y += 8 + row * 2) {
    ctx.fillStyle = "#201e37"; ctx.fillRect(0, y, SCENE, 1);
    ctx.fillStyle = "#37324f"; ctx.fillRect(0, y + 1, SCENE, 1);
    ctx.fillStyle = "#201e37";
    const step = 22 + row * 5;
    for (let x = X % step - step + (row % 2) * (step / 2); x < SCENE; x += step) ctx.fillRect(Math.round(x), y, 1, 8 + row * 2);
  }
  // 단. 위에서 아래로 넓어지는 두 겹의 돌
  const slab = (y: number, half: number, h: number) => {
    ctx.fillStyle = "#1c1a30"; ctx.fillRect(X - half - 1, y - 1, half * 2 + 2, h + 2);
    ctx.fillStyle = "#6d6484"; ctx.fillRect(X - half, y, half * 2, h);
    ctx.fillStyle = "#978bab"; ctx.fillRect(X - half, y, half * 2, 2);
    ctx.fillStyle = "#4b4564"; ctx.fillRect(X - half, y + h - 3, half * 2, 3);
    for (let x = -half + 12; x < half; x += 17) ctx.fillRect(X + x, y + 3, 1, h - 5);
  };
  slab(180, 48, 14); slab(168, 36, 13);
  for (const x of [X - 45, X + 45]) {
    ctx.fillStyle = "#241f33"; ctx.fillRect(x - 1, 118, 3, 64); ctx.fillRect(x - 7, 108, 15, 3); ctx.fillRect(x - 6, 128, 13, 2); ctx.fillRect(x - 4, 105, 9, 3);
    ctx.fillStyle = "#e58f5a"; ctx.fillRect(x - 5, 111, 11, 17);
    ctx.fillStyle = "#ffd98a"; ctx.fillRect(x - 3, 113, 7, 13);
    ctx.fillStyle = "#fff3c4"; ctx.fillRect(x - 1, 116, 3, 7);
    ctx.fillStyle = "#a85c44"; ctx.fillRect(x - 5, 119, 11, 1);
  }
  return canvas;
}

interface Spark { x: number; y: number; vx: number; vy: number; life: number; age: number; size: number; color: string; fall: number }

const glow = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rgb: string, alpha: number) => {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgb(${rgb} / ${alpha})`);
  g.addColorStop(1, `rgb(${rgb} / 0)`);
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
};

/** 상자 하나의 장면. draw를 매 프레임 부른다. */
export function createScene(canvas: HTMLCanvasElement, boxId: string) {
  const ctx = canvas.getContext("2d")!, room = drawRoom();
  let phase: Phase = "idle", since = 0, last = 0, tone = PLAIN, sparks: Spark[] = [], owed = 0;
  const between = (a: number, b: number) => a + Math.random() * (b - a);
  const color = () => tone.sparks[Math.floor(Math.random() * tone.sparks.length)]!;

  return {
    set(next: Phase, rarity: Rarity | null, now: number) {
      tone = toneOf(rarity);
      if (next === phase) return;
      phase = next; since = now;
      if (next === "idle") sparks = [];
      if (next === "burst") for (let i = 0; i < tone.count; i++) {
        const angle = between(-Math.PI * 0.95, -Math.PI * 0.05), speed = between(40, 175);
        sparks.push({ x: X + between(-14, 14), y: MOUTH, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: between(0.8, 2.4), age: 0, size: Math.random() < 0.25 ? 3 : 2, color: color(), fall: 90 });
      }
    },
    draw(now: number) {
      const t = now / 1000, p = (now - since) / 1000, dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      ctx.drawImage(room, 0, 0);
      ctx.fillStyle = "#f6ead2";
      for (let i = 0; i < 34; i++) { ctx.globalAlpha = 0.35 + 0.3 * Math.sin(t * 1.3 + i * 2.1); ctx.fillRect((i * 67) % SCENE, (i * 41) % 92, 1, 1); }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "lighter";
      const flicker = 0.34 + 0.03 * Math.sin(t * 7) + 0.02 * Math.sin(t * 13);
      for (const x of [X - 45, X + 45]) { glow(ctx, x, 119, 44, "255 176 96", flicker); glow(ctx, x, 186, 26, "255 160 90", 0.16); }

      const opened = phase === "burst" || phase === "reveal";
      const swell = phase === "shake" ? Math.min(1, p / (tone.shake / 1000)) : 0;
      if (opened) {
        const strength = phase === "burst" ? Math.min(1, p / 0.25) : 1;
        // 천천히 도는 빛살
        ctx.save();
        ctx.beginPath(); ctx.rect(0, 0, SCENE, 176); ctx.clip();
        const rays = tone.count > 200 ? 14 : 9;
        for (let i = 0; i < rays; i++) {
          const a = t * 0.16 + (i / rays) * Math.PI * 2, half = 0.075;
          const g = ctx.createRadialGradient(X, MOUTH, 6, X, MOUTH, 165);
          g.addColorStop(0, `rgb(${tone.light} / ${0.32 * strength})`); g.addColorStop(1, `rgb(${tone.deep} / 0)`);
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.moveTo(X, MOUTH); ctx.lineTo(X + Math.cos(a - half) * 180, MOUTH + Math.sin(a - half) * 180); ctx.lineTo(X + Math.cos(a + half) * 180, MOUTH + Math.sin(a + half) * 180); ctx.fill();
        }
        ctx.restore();
        // 위로 솟는 빛기둥
        const height = MOUTH * Math.min(1, p / 0.3 + Number(phase === "reveal"));
        for (const [half, alpha] of [[26, 0.13], [18, 0.16], [10, 0.2]] as const) {
          const g = ctx.createLinearGradient(0, MOUTH, 0, MOUTH - height);
          g.addColorStop(0, `rgb(${tone.light} / ${alpha * 1.6})`); g.addColorStop(1, `rgb(${tone.deep} / 0)`);
          ctx.fillStyle = g; ctx.fillRect(X - half, MOUTH - height, half * 2, height);
        }
        glow(ctx, X, MOUTH, 88, tone.light, 0.42 * strength);
      } else glow(ctx, X, MOUTH + 6, 40 + swell * 34, tone.light, 0.1 + 0.04 * Math.sin(t * 2) + swell * 0.4);

      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = "rgb(16 12 30 / 0.45)"; ctx.fillRect(X - 26, 171, 52, 3); ctx.fillRect(X - 22, 174, 44, 1);
      // 덜컹거림이 점점 빨라지고 커진다. 열리는 순간에는 살짝 눌렸다가 튄다.
      const beat = phase === "shake" ? Math.max(0, Math.sin(p * (9 + swell * 16))) : 0;
      const dx = phase === "shake" ? Math.sin(p * 46) * (0.6 + swell * 2.4) * beat : 0, dy = -beat * swell * 6;
      const squash = phase === "burst" ? Math.max(0, 0.45 - p * 1.6) * Math.cos(p * 26) : phase === "idle" ? 0.02 + 0.02 * Math.sin(t * 2) : 0;
      chest(ctx, boxId, opened, dx, dy, squash);
      if (swell > 0.15) { ctx.fillStyle = `rgb(${tone.light} / ${swell})`; ctx.fillRect(Math.round(X - 19 + dx), Math.round(CHEST_Y + 21 + dy), 38, 2); }

      const rate = phase === "shake" ? 14 + swell * 46 : phase === "reveal" ? Math.min(34, tone.count / 6) : phase === "idle" ? 5 : 0;
      for (owed += rate * dt; owed >= 1; owed--) {
        if (phase === "reveal") sparks.push({ x: between(X - 70, X + 70), y: -4, vx: between(-8, 8), vy: between(18, 40), life: between(3, 5), age: 0, size: Math.random() < 0.3 ? 3 : 2, color: color(), fall: 0 });
        else { const a = between(0, Math.PI * 2), r = between(26, 52); sparks.push(phase === "shake" ? { x: X + Math.cos(a) * r, y: MOUTH + Math.sin(a) * r * 0.8, vx: -Math.cos(a) * r * 1.6, vy: -Math.sin(a) * r * 1.3, life: 0.6, age: 0, size: 2, color: color(), fall: 0 } : { x: X + between(-24, 24), y: MOUTH + 6, vx: between(-4, 4), vy: between(-20, -9), life: between(1.5, 3), age: 0, size: 1, color: color(), fall: 0 }); }
      }
      sparks = sparks.filter((s) => (s.age += dt) < s.life);
      for (const s of sparks) {
        s.vy += s.fall * dt; s.vx *= 1 - 0.6 * dt;
        s.x += (s.vx + (phase === "reveal" ? Math.sin(t * 2 + s.life * 9) * 6 : 0)) * dt; s.y += s.vy * dt;
        ctx.globalAlpha = Math.min(1, (s.life - s.age) * 2.2);
        ctx.fillStyle = s.color;
        const x = Math.round(s.x), y = Math.round(s.y);
        if (s.size === 3) { ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3); } else ctx.fillRect(x, y, s.size, s.size);
      }
      ctx.globalAlpha = 1;
      // 한 번만 부드럽게 밝아진다. 거듭 번쩍이지 않는다.
      if (phase === "burst" && p < 0.5) { ctx.fillStyle = `rgb(${tone.light} / ${0.6 * (1 - p / 0.5)})`; ctx.fillRect(0, 0, SCENE, SCENE); }
    },
  };
}
