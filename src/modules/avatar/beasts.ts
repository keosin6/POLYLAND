import { ellipse, type Point } from "./shading";
import { Z, type Brush, type DrawnPart } from "./sprite";

// 몸 밖의 넓은 자리를 쓰는 큰 친구. 글자 하나가 점 하나이고 장면마다 다리, 꼬리, 날개가 움직인다.
type Palette = Readonly<Record<string, string>>;
const LINE = "#1d1826";
/** rows를 찍고 둘레에 외곽선을 두른다. step이 홀수인 장면에는 other를 쓴다. */
export const beast = (id: string, x: number, y: number, colors: Palette, rows: readonly string[], other: readonly string[] = rows, extra?: (b: Brush, at: (x: number) => number) => void): DrawnPart => ({
  id, slot: "pet", moves: true,
  draw(b) {
    const art = b.frame % 2 ? other : rows, flip = b.facing === "back", at = (u: number) => (flip ? 31 - u : u);
    const on = (dx: number, dy: number) => (art[dy]?.[dx] ?? " ") !== " ";
    for (let dy = -1; dy <= art.length; dy++) for (let dx = -1; dx <= art[0]!.length; dx++) {
      const key = art[dy]?.[dx] ?? " ";
      if (key !== " ") b.dot("float", colors[key]!, at(x + dx), y + dy, 1, 1, Z.accessory);
      else if (on(dx - 1, dy) || on(dx + 1, dy) || on(dx, dy - 1) || on(dx, dy + 1)) b.dot("float", LINE, at(x + dx), y + dy, 1, 1, Z.accessory - 0.1);
    }
    extra?.(b, at);
  },
});
export const swap = (rows: readonly string[], changes: Readonly<Record<number, string>>) => rows.map((r, i) => changes[i] ?? r);

const wolf = [
  "           w  w ",
  "           sw sw",
  "           wwwww",
  " s         wbwbw",
  "ss        wwwwkw",
  "sw      wwwwwpw ",
  "sww  wwwwwlww   ",
  " swwwwswwlll    ",
  "  wwswwwslw     ",
  "   sww  swl     ",
  "   sw   sw      ",
  "   dd   dd      ",
];
export const frostWolf = beast("pet.frost-wolf", -15, 26, { w: "#eef6ff", s: "#9fbce0", d: "#6f8cc0", l: "#ffffff", b: "#3f9ce8", k: "#24304a", p: "#c8d8f0" }, wolf, swap(wolf, { 2: "s          wwwww", 3: "ss         wbwbw", 4: "ss        wwwwkw", 5: " sw     wwwwwpw " }));
const fox = [
  "            f  f",
  "            pf fp",
  "  ttt       fffff",
  " ttlttt     fkfkf",
  " tlllttt   fffwfn",
  "  tllltt  fffwww ",
  "   ttlttffffffw  ",
  "    ttffcfffww   ",
  "      fffcfff    ",
  "      sf   sf    ",
  "      sf   sf    ",
  "      cc   cc    ",
];
export const crystalFox = beast("pet.crystal-fox", -15, 26, { f: "#e6b4f0", p: "#ff9cd0", t: "#b48af0", l: "#f4e4ff", k: "#3c2460", w: "#fff4ff", n: "#4a2c5c", c: "#8fe4f8", s: "#a874d0" }, fox.map((r) => r.padEnd(17)), swap(fox, { 1: "  ttt       pf fp", 2: " tttttt     fffff", 3: " tlllttt    fkfkf", 4: "  llltttt  fffwfn" }).map((r) => r.padEnd(17)));
const jelly = [
  "     pppp     ",
  "   pplllppp   ",
  "  pllwlllppp  ",
  " pllwwlllpppv ",
  " plllllpppppv ",
  "pplklllklppvvv",
  "pplkllllkppvvv",
  "vppllccllppvvv",
  " v vv vv vv v ",
  " y v  yv  v y ",
  "  v y  v y v  ",
  " v  v y  v  v ",
  "    y  v    y ",
  "     v   y    ",
];
export const moonJelly = beast("pet.moon-jelly", -14, 5, { p: "#c88af0", l: "#eccaff", w: "#ffffff", v: "#8a5ad8", k: "#3a1f6a", c: "#ff8ac0", y: "#ffd0f0" }, jelly, swap(jelly, { 8: "  v vv vv vv  ", 9: " v y  vy  v  y", 10: " y  v  v y v  ", 11: "  v  y v  v   ", 12: "   v   y   v  ", 13: "   y    v     " }));
const carp = [
  "        r       ",
  "       orr      ",
  "o     orrooo    ",
  "ro   orowoowwo  ",
  "rro orowoorwwwo ",
  " rroorwwoowwkwo ",
  " rrroowwwwoowwwp",
  " rroorwwwwwwwwo ",
  "rro  owwowwwoo  ",
  "ro    ooorwo r  ",
  "o       rr      ",
  "                ",
];
export const goldenCarp = beast("pet.golden-carp", -15, 4, { r: "#e0502c", o: "#f8b040", w: "#fff4dc", k: "#2a1828", p: "#f0a0a0" }, carp, swap(carp, { 2: "      orrooo    ", 3: "o    orowoowwo  ", 4: "rooooorowoorwwwo".slice(0, 16), 8: " ro  owwowwwoo  ", 9: " o    ooorwo  r ", 10: "       rr       " }));
const drone = [
  "gggggg    gggggg",
  "  dd        dd  ",
  "  dnnnrrbbnnnd  ",
  "   nnnnnnnnnn   ",
  "  nnwwnnnnwwnn  ",
  "  nwcccnnccckn  ",
  "  nnwcnyynwcnn  ",
  "   nnnyyyynnn   ",
  "    dnnnnnnd    ",
  "    d ssss d    ",
];
export const policeDrone = beast("pet.police-drone", -15, 4, { g: "#c4ccd8", d: "#515c7c", n: "#34508a", r: "#f0503c", b: "#4f8cf8", w: "#ffffff", c: "#8fe4f8", k: "#3f9cc8", y: "#f2c868", s: "#ffe9b0" }, drone, swap(drone, { 0: " gggg      gggg ", 2: "  dnnnbbrrnnnd  " }));
const hound = [
  "         bb  bb",
  "         bbnnnnb",
  "        bnnyynnn",
  "b       btktktb ",
  "bb       tttttk ",
  " b    bbbttttr  ",
  " bbbbbbbbbtt r  ",
  "  bbvvvvvbtt    ",
  "  bbvyyvvbt     ",
  "  tb vvv bt     ",
  "  tt     tt     ",
  "  tt     tt     ",
].map((r) => r.padEnd(16));
export const patrolHound = beast("pet.police-dog", -15, 26, { b: "#4a3436", t: "#c98a4c", n: "#34508a", y: "#f2c868", k: "#1d141c", r: "#e8788c", v: "#2c3a6c" }, hound, swap(hound, { 2: "b       bnnyynnn", 3: "bb      btktktb ", 4: " b       tttttk ", 5: " bb   bbbttttt  " }));
const griffin = [
  "  ww        yy  ",
  " wwsw      wwwy ",
  " wsswww   wwkwyo",
  "  wsswww  wwwwoo",
  "   wsswwwwwwww  ",
  "    wsswwwwws   ",
  "t   ggsswwgs    ",
  "tg  gggggggg    ",
  " gggggggdgg     ",
  "  gdgg dgdg     ",
  "   dg   yy y    ",
  "   dd   y y     ",
];
export const babyGriffin = beast("pet.griffin", -15, 26, { w: "#fbf4e6", s: "#c9b49c", y: "#f0b040", o: "#d8843a", k: "#2a1828", g: "#c98a4a", d: "#94603a", t: "#7a4a34" }, griffin, swap(griffin, { 0: "            yy  ", 1: "           wwwy ", 2: "          wwkwyo", 3: " wwww     wwwwoo", 4: "wwsswwwwwwwwww  ", 5: "  wwsswwwwws    " }));
const teddy = [
  "  bb     bb  ", " bpbb   bbpb ", " bbbbbbbbbbb ", "  bbbbbbbbb  ", "  bkbbbbbkb  ", "  bbblllbbb  ", "  pbblklbbp  ", "   rrrrrrr   ", "  bbrrrrrbb  ", " bbbllrllbbb ", " bb llrll bb ", "  bbbllbbbb  ", " bbbb   bbbb ", " bllb   bllb ",
];
export const ribbonTeddy = beast("pet.teddy", -14, 24, { b: "#b47a4c", p: "#f0b0a8", k: "#241822", l: "#f0d8ac", r: "#d0485c" }, teddy);
const cloud = [
  "      wwww      ", "   wwwwwwwww    ", "  wwwwwwwwwwww  ", " wwwkwwwkwwwwws ", " wwwkwwwkwwwwss ", "wwpwwrrwwpwwwsss", "wwwwwwwwwwwwssss", " swwwwwwwwwssss ", "  sssswsssss    ",
];
export const cloudPuff = beast("pet.cloud", -15, 7, { w: "#fbf8ff", s: "#c0c8ec", k: "#3a3a68", p: "#ffb4c0", r: "#d86a80" }, cloud);
const turtle = [
  "      ggggg      ", "    ggylgylgg    ", "   gylggylggyg   ", "  gglggylggylgg  ", "  gyggylggylgyg ".padEnd(17), " bbbbbbbbbbbbbb  ", "  lllllllllll ttt", " tt  tt  tt  tktk", " tt  tt  tt  tttt",
];
export const jadeTurtle = beast("pet.jade-turtle", -15, 28, { g: "#3f8c74", y: "#f0cc68", l: "#7fcca0", b: "#c89a4c", t: "#a4d8a0", k: "#20302c" }, turtle);

/** 어깨 위에 앉은 작은 용 */
export const shoulderDragon: DrawnPart = {
  id: "pet.shoulder-dragon", slot: "pet", moves: true,
  draw(b) {
    const k = b.facing === "back" ? -1 : 1, up = b.frame % 2 ? 2.6 : 0, cx = 24, at = (p: readonly Point[]): Point[] => { const q = p.map(([x, y]) => [cx + (x - cx) * k, y] as const); return k < 0 ? q.reverse() : q; }, z = Z.accessory;
    const x = b.facing === "side" ? 2 : -4;
    b.shape("torso", "#8a4ac0", at([[x + 4, 20], [x - 4, 10 + up], [x - 12, 11 + up * 1.6], [x - 9, 15 + up], [x - 10, 19 + up * 0.5], [x - 4, 20], [x, 24]]), { z: z - 1, fade: { to: "#e080d0", from: 11, until: 23 } });
    b.shape("torso", "#5a5ac8", at([[x + 8, 18], [x + 10, 23], [x + 7, 29], [x, 30], [x - 6, 34], [x - 10, 40], [x - 7, 41], [x - 1, 35], [x + 9, 32], [x + 14, 26], [x + 13, 18]]), { soft: true, z });
    b.shape("torso", "#6f74e0", at([[x + 5, 13], [x + 9, 10], [x + 15, 11], [x + 17, 16], [x + 13, 20], [x + 7, 19]]), { soft: true, z: z + 1, lift: 0.1 });
    for (const [u, v] of [[8, 11], [13, 11]] as const) b.shape("torso", "#f4d890", at([[x + u - 1, v], [x + u - 3, v - 6], [x + u + 2, v - 0.6]]), { z: z + 2 });
    if (b.facing !== "back") { const d = Math.round((x + 8) / 1.5); b.dot("torso", "#ffe070", d, 9, 1, 2, z + 3); b.dot("torso", "#1d1826", d, 10, 1, 1, z + 3); b.dot("torso", "#ffe070", d + 3, 9, 1, 2, z + 3); b.dot("torso", "#1d1826", d + 3, 10, 1, 1, z + 3); }
    b.shape("torso", "#f0b8e8", at([[x + 9, 21], [x + 13, 21], [x + 12, 27], [x + 8, 28]]), { z: z + 1, cast: false });
  },
};
/** 둘레를 도는 작은 정령 셋 */
export const spiritTrio: DrawnPart = {
  id: "pet.spirit-trio", slot: "pet",
  draw(b) {
    const sprite = (x: number, y: number, c: string, d: string, leaf: string) => { b.shape("float", c, ellipse(x, y, 4.6, 4.2), { z: Z.accessory }); b.shape("float", leaf, [[x, y - 3], [x - 4, y - 8], [x + 0.6, y - 6.6]], { z: Z.accessory }); b.shape("float", leaf, [[x, y - 3], [x + 4.4, y - 7.6], [x + 0.4, y - 5]], { z: Z.accessory, lift: 0.1 }); const u = Math.round(x / 1.5), v = Math.round(y / 1.5); for (const e of [-1, 1]) b.dot("float", "#241c34", u + e, v, 1, 2, Z.accessory + 1); b.dot("float", d, u - 2, v + 2, 1, 1, Z.accessory + 1); b.dot("float", d, u + 2, v + 2, 1, 1, Z.accessory + 1); };
    sprite(-8, 14, "#9ae08a", "#f0a0a0", "#4f9c5c"); sprite(55, 20, "#8fd4f8", "#f0a0c0", "#4a84d0"); sprite(-6, 42, "#ffd070", "#f08a70", "#e0803c");
  },
};
