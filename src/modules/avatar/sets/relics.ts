import { beast } from "../beasts";
import { gem, held, mirrored } from "../held";
import { back, wheel, wings } from "../wings";
import { crescent, diamond, ellipse, GOLD, heldArt, INK, isBack, isSide, pack, star, Z, type Piece, type Point } from "./kit";

// 보물 상자를 채우는 날개와 무기, 친구. 한 벌이 아니라 하나씩 쓰는 보물이다.
const polar = (r: number, deg: number, x = 0, y = 0): Point => [x + Math.cos((deg * Math.PI) / 180) * r, y + Math.sin((deg * Math.PI) / 180) * r];

export const RELICS: readonly Piece[] = [
  [wings("back.stained-glass-wings", (put) => {
    // 납 테두리 사이에 색유리를 끼운 날개
    const panes: readonly (readonly [string, readonly Point[]])[] = [
      ["#d8485c", [[4, 22], [11, 33], [17, 42], [20, 36], [14, 26]]], ["#f0a03c", [[17, 42], [24, 48], [28, 44], [25, 37], [20, 36]]], ["#f4d45c", [[14, 26], [20, 36], [25, 37], [26, 29], [19, 23]]], ["#5cb87c", [[25, 37], [28, 44], [31, 37], [30, 30], [26, 29]]],
      ["#4c94dc", [[4, 20], [14, 26], [19, 23], [17, 16], [6, 16]]], ["#8c64d0", [[19, 23], [26, 29], [30, 30], [27, 20], [17, 16]]], ["#e87cac", [[6, 15], [17, 16], [19, 8], [12, 4], [7, 9]]], ["#58c8c8", [[17, 16], [27, 20], [25, 11], [19, 8]]],
    ];
    put("#3a3044", [[2, 23], [11, 35], [17, 44], [24.6, 50], [30, 45], [32, 37], [31.4, 29], [28, 18], [26, 9.6], [19, 6], [12, 2], [6, 7.4], [4.4, 15], [2, 17]]);
    for (const [c, p] of panes) { const cx = p.reduce((s, q) => s + q[0], 0) / p.length, cy = p.reduce((s, q) => s + q[1], 0) / p.length; put(c, p.map(([x, y]) => [cx + (x - cx) * 0.84, cy + (y - cy) * 0.84] as const), { cast: false, lift: 0.2 }); put("#ffffff", ellipse(cx - 1, cy + 1.4, 0.8, 1), { cast: false }); }
  }), "색유리 나비 날개", "epic"],
  [wheel("back.astrolabe", (put, side) => {
    // 겹쳐 도는 황동 고리와 별의 눈금
    const hoop = (r: number, w: number, squeeze: number, tilt: number, c: string) => { const at = (rr: number, a: number): Point => { const [x, y] = polar(rr, a), t = (tilt * Math.PI) / 180, v = y * squeeze; return [x * Math.cos(t) - v * Math.sin(t), 27 + x * Math.sin(t) + v * Math.cos(t)]; }; put(c, [...Array.from({ length: 37 }, (_, i) => at(r, i * 10)), ...Array.from({ length: 37 }, (_, i) => at(r - w, 360 - i * 10))], { lift: 0.12 }); };
    hoop(27, 3, 1, 0, "#c8883c"); for (let i = 0; i < 24; i++) { const [x, y] = polar(25.4, i * 15, 0, 27); put(i % 6 ? "#6c4028" : "#fff0b8", ellipse(x, y, i % 6 ? 0.6 : 1.3, i % 6 ? 0.6 : 1.3), { cast: false }); }
    hoop(23, 2.4, 0.42, 28, "#f0c45c"); hoop(23, 2.4, 0.42, -28, "#d89c48"); hoop(16, 2, 0.8, 0, "#8c5c3c");
    put("#3c4c94", ellipse(0, 27, 8, 8), { lift: 0.1 }); put("#f8e8a8", side ? ellipse(0, 27, 4, 4) : crescent(-1, 27, 5.4), { cast: false, lift: 0.2 }); for (const [a, c] of [[70, "#e87058"], [190, "#58c0d8"], [310, "#f4dc78"]] as const) put(c, ellipse(...polar(21, a, 0, 27), 2.5, 2.5), { lift: 0.2 });
  }), "별을 재는 천구의", "epic"],
  [pack("back.treasure-hoard", (b, put) => {
    // 금화가 넘치는 보물 상자를 통째로 멘다.
    put("#7c4830", [[2, 2], [8, -8], [40, -8], [46, 2], [46, 12], [2, 12]], -0.2); put("#c8883c", [[2, 9], [46, 9], [46, 12], [2, 12]], -0.1); for (const x of [7, 24, 41]) put("#e9b659", [[x - 1.8, -8], [x + 1.8, -8], [x + 1.8, 12], [x - 1.8, 12]], -0.1, { cast: false });
    for (const [x, y, r] of [[4, 18, 4], [9, 14, 4.8], [15, 11, 4.4], [24, 9, 5], [33, 11, 4.4], [39, 14, 4.8], [44, 18, 4], [10, 20, 4.4], [38, 20, 4.4], [24, 16, 5]] as const) { put("#f0c040", ellipse(x, y, r, r * 0.8), 0); put("#fff0a0", ellipse(x - 0.6, y - 0.8, r * 0.44, r * 0.3), 0.1, { cast: false }); }
    put("#d8485c", diamond(6, 12, 3, 4), 0.2); put("#58b8e0", diamond(42, 11.4, 3, 4), 0.2); put("#7cd08c", diamond(35, 8, 2.6, 3.4), 0.2); put("#f8f0e0", ellipse(12.6, 9, 2.2, 2.2), 0.2);
    put("#9c5c38", [[2, 21], [46, 21], [43, 46], [5, 46]], 0.3); for (const x of [6.6, 41.4]) put("#e9b659", [[x - 2.2, 21], [x + 2.2, 21], [x + 1.8, 46], [x - 1.8, 46]], 0.4, { cast: false }); put("#e9b659", [[2, 21], [46, 21], [46, 24.4], [2, 24.4]], 0.4); put("#c8883c", [[4, 34], [44, 34], [43.8, 36], [4.2, 36]], 0.35, { cast: false });
    if (isBack(b)) { put("#e9b659", ellipse(24, 30, 4.6, 5), 0.5); put(INK, [[23, 28.4], [25, 28.4], [25.8, 33], [22.2, 33]], 0.6, { cast: false }); }
  }), "금화가 넘치는 보물 상자", "epic"],
  [wings("back.scroll-wings", (put) => {
    // 주문을 적은 두루마리가 날개처럼 펼쳐진다.
    for (const [i, [deg, l]] of ([[62, 27], [34, 29], [6, 27], [-24, 22]] as const).entries()) {
      const a = (deg * Math.PI) / 180, at = (t: number, w: number): Point => [4 + Math.cos(a) * t - Math.sin(a) * w, 20 - i * 1.6 + Math.sin(a) * t + Math.cos(a) * w + Math.sin(t / 5 + i) * 0.9], steps = 8, edge = (w: number) => Array.from({ length: steps + 1 }, (_, k) => at((l * k) / steps, w));
      put("#f4e4c0", [...edge(3.6), ...edge(-3.6).reverse()], { fade: { to: "#d8b884", from: 14, until: 2 }, lift: i % 2 ? 0.02 : 0.14 }); for (let k = 5; k < l - 3; k += 3) put(k % 2 ? "#b84448" : "#5c4858", [at(k, 2), at(k + 1.1, 2), at(k + 1.1, -2), at(k, -2)], { cast: false }); put("#b84448", [at(l - 1.2, 4.6), at(l + 1.4, 4.6), at(l + 1.4, -4.6), at(l - 1.2, -4.6)]); put(GOLD, ellipse(...at(l, 4.8), 1.3, 1.3)); put(GOLD, ellipse(...at(l, -4.8), 1.3, 1.3));
    }
  }, 0.8), "주문 두루마리 날개", "rare"],
  [back("back.lantern-branch", (b) => {
    // 등불이 주렁주렁 매달린 고목 가지
    const side = isSide(b), z = isBack(b) ? Z.cape + 0.4 : side ? Z.arm + 0.3 : Z.behind, sway = [0, 0.6, 1.2, 0.6, -0.6, 0][b.frame]!, at = ([x, y]: Point): Point => (side ? [12 + (x - 24) * 0.55, y] : [x, y]);
    const limb = (p: readonly (readonly [number, number, number])[]) => b.shape("float", "#6c4838", [...p.map(([x, y, w]) => at([x - w, y])), ...p.map(([x, y, w]) => at([x + w, y])).reverse()], { z, grain: "hair", soft: true });
    limb([[24, 44, 3.4], [23, 28, 3], [16, 12, 2.4], [6, 2, 1.6], [-2, -4, 0.6]]); limb([[24, 40, 3], [26, 24, 2.8], [33, 8, 2.2], [42, 0, 1.6], [51, -3, 0.6]]); limb([[24, 26, 2], [25, 8, 1.8], [23, -8, 1.2], [26, -16, 0.4]]);
    for (const [x, y, c] of [[3, 4, "#f08c4c"], [14, 14, "#f4c050"], [45, 3, "#f08c4c"], [35, 12, "#f4c050"], [25, -10, "#e8605c"]] as const) { const u = x + sway; b.shape("float", INK, [at([x - 0.4, y - 3]), at([x + 0.4, y - 3]), at([u + 0.4, y + 2]), at([u - 0.4, y + 2])], { z: z + 0.1, cast: false }); const [cx, cy] = at([u, y + 6]); b.shape("float", c, ellipse(cx, cy, 3.4, 4), { z: z + 0.2, lift: 0.2 }); b.shape("float", "#fff4c0", ellipse(cx, cy, 1.5, 2.2), { z: z + 0.3, cast: false }); b.shape("float", "#7c3c34", [[cx - 1.6, cy - 4.6], [cx + 1.6, cy - 4.6], [cx + 1.6, cy - 3.2], [cx - 1.6, cy - 3.2]], { z: z + 0.3 }); }
    for (const [x, y] of [[-1, -5], [10, 5], [30, 14], [39, 0], [50, -5], [21, -4], [28, -13]] as const) b.shape("float", "#7cac60", ellipse(...at([x, y]), 2.6, 1.8), { z: z + 0.15 });
  }, true), "등불 나뭇가지", "rare"],

  [held("hand.dragonbone-greatsword", 20, (h) => {
    h.put("#d8c8a8", [[-3.6, 6], [-4.4, 12], [-6.4, 13], [-4.4, 17], [-6.6, 20], [-4.2, 23], [-5.4, 28], [-1.6, 36], [3, 39], [3.6, 30], [4.4, 18], [3.6, 6]], { fade: { to: "#f8f0dc", from: 14, until: 32 } });
    h.put("#c8483c", [[-0.8, 7], [-1.4, 28], [1, 34], [1.8, 28], [1.4, 7]], { cast: false, lift: 0.15 }); h.line("#ffb060", 0.2, 9, 0.2, 30, 0.9, { cast: false });
    h.put("#8c7864", mirrored([[0, 8], [4, 7], [8.4, 10], [7, 5.4], [3, 3], [0, 3]])); gem(h, "#f0703c", 0, 5.6, 2); h.line("#5c3c34", 0, -7, 0, 3, 2.2); for (const y of [-5, -2, 1]) h.line("#d8c8a8", -1.2, y, 1.2, y + 0.8, 0.9, { cast: false }); h.put("#d8c8a8", [[-2.4, -6], [2.4, -6], [0, -11]]);
  }), "용뼈 대검", "epic"],
  [held("hand.hourglass-staff", 12, (h) => {
    h.line("#5c4470", 0, -9, 0, 16, 1.8); for (const y of [-5, 4, 12]) h.line(GOLD, -1.3, y, 1.3, y, 1.4, { cast: false });
    for (const x of [-6, 6]) h.line(GOLD, x, 17, x, 34, 1.4); h.put("#c8e4f4", mirrored([[0, 33], [4.6, 33], [4.2, 29], [0.9, 25.6], [4.2, 22], [4.6, 18], [0, 18]]), { lift: 0.2 }); h.put("#f0b848", mirrored([[0, 30.6], [3.4, 30.6], [0.6, 26.4], [0, 26]]), { cast: false }); h.put("#f0b848", mirrored([[0, 23], [2.6, 20], [3.6, 18.4], [0, 18.4]]), { cast: false }); h.line("#ffe49c", 0, 22, 0, 26, 0.8, { cast: false });
    for (const y of [17, 34]) h.put("#e9b659", [[-7.4, y - 1.4], [7.4, y - 1.4], [6.4, y + 1.4], [-6.4, y + 1.4]], { lift: 0.1 }); h.put("#8c5cc8", diamond(0, 38, 2, 2.8), { lift: 0.2 });
  }), "시간의 모래시계 지팡이", "epic"],
  [held("hand.sun-shield", 0, (h) => {
    for (let i = 0; i < 16; i++) h.put(i % 2 ? "#f0a03c" : "#e07840", [polar(7, i * 22.5 - 9, 4, 0), polar(i % 2 ? 11 : 12.6, i * 22.5, 4, 0), polar(7, i * 22.5 + 9, 4, 0)], { lift: 0.06 });
    h.put("#e9b659", ellipse(4, 0, 8.6, 8.6), { lift: 0.1 }); h.put("#b8483c", ellipse(4, 0, 6.8, 6.8), { cast: false }); h.put("#f8d468", h.back ? ellipse(4, 0, 4, 4) : star(4, 0, 6.6, 3.4, 8), { cast: false, lift: 0.15 });
    if (!h.back) { h.put("#fff0b8", ellipse(4, 0, 3.2, 3.2), { cast: false }); for (const x of [2.7, 5.3]) h.put("#8c4830", ellipse(x, 0.6, 0.6, 0.9), { cast: false }); h.line("#8c4830", 2.8, -1.5, 5.2, -1.5, 0.8, { cast: false }); }
  }), "태양 얼굴 방패", "rare"],
  [held("hand.twin-moon-blade", 28, (h) => {
    h.line("#3c3460", 0, -5, 0, 14, 1.8); for (const y of [-3, 3]) h.line(GOLD, -1.3, y, 1.3, y, 1.4, { cast: false });
    for (const k of [1, -0.24]) { const y0 = k > 0 ? 14 : -5; h.put("#a8b8e8", [[-1, y0 - k], [-5, y0 + k * 3], [-6.4, y0 + k * 9], [-3, y0 + k * 15], [3, y0 + k * 18], [0.6, y0 + k * 12], [0.4, y0 + k * 7], [2, y0 + k * 2], [1, y0 - k]], { fade: { to: "#f4f8ff", from: y0 + k * 3, until: y0 + k * 16 } }); h.line("#ffffff", -5, y0 + k * 5, -2.4, y0 + k * 14.4, 0.8, { cast: false }); h.put("#8c64d0", ellipse(-0.6, y0 + k * 1.4, 1.6, 1.6), { lift: 0.2 }); }
  }), "쌍달 언월도", "epic"],
  [heldArt("hand.star-telescope", ["          ggg", "         gcwg", "        nccwg", "       nnnccg", "      yynnngg", "     nnyynn  ", "    nnnnyy   ", "   nnnnn     ", "  yynnn      ", " nnyyn       ", "nnnnyy       ", "gnnn         ", "ggn          "], { g: "#e9b659", c: "#58b0e0", w: "#e8f8ff", n: "#3c4c94", y: "#f0c45c" }, 3, 9), "별 보는 망원경", "uncommon"],

  [beast("pet.jewel-hermit", -15, 25, { r: "#e86c54", l: "#ffb094", d: "#a83c40", v: "#8c5cd0", p: "#c49cf4", w: "#ffffff", b: "#58b8e8", g: "#6cd0a0", y: "#f4c850", k: INK }, ["      w        ", "     wpv       ", "    wppvv      ", "   yyyyyyy     ", "  wbbppvvgg    ", " wbbbpvvvgggk k", " bbbbyyyvvggr r", "yyyyyyyyyyyyr r", "vppbbbvvggrrrrr", " vppbbvvgrllrr ", "  dd rrrrlrrrll", " dd drrdrrd rrl", " d  dd  d d  rd"], ["      w        ", "     wpv       ", "    wppvv      ", "   yyyyyyy     ", "  wbbppvvgg    ", " wbbbpvvvggg   ", " bbbbyyyvvggk k", "yyyyyyyyyyyyr r", "vppbbbvvggrrrll", " vppbbvvgrllrrl", "  ddrrrrrlrrrrd", "  d drrdrrd d  ", " dd d  dd  d   "]), "보석 껍데기 소라게", "epic"],
  [beast("pet.pocket-golem", -15, 24, { s: "#8c94a0", l: "#c0c8d0", d: "#5c6474", g: "#7cb068", c: "#58d8d0", k: INK }, ["    gggg      ", "   gsssgg     ", "   slllss     ", "   sckscs     ", "   ssssdd     ", " llssssssll   ", "lllslccslsll  ", "lss sccss ssd ", "ss  ssssd  sd ", "sd  dssdd  dd ", "ll  ss ss  ll ", "ll  sd sd  ll ", "   lss lss    ", "   ddd ddd    "], ["    gggg      ", "   gsssgg     ", "   slllss     ", "   sckscs     ", "   ssssdd     ", "  lssssssl    ", " llslccslsll  ", " lsssccssssl  ", "lls ssssd sdl ", "ll  dssdd  dl ", "    ss ss     ", "    sd sd     ", "   lss lss    ", "   ddd ddd    "]), "이끼 낀 꼬마 골렘", "rare"],
  [beast("pet.lamp-genie", -15, 14, { b: "#5c8ce0", l: "#a8d0ff", d: "#3c58a8", y: "#f0c45c", o: "#a86c34", k: INK, w: "#ffffff", r: "#d8485c" }, ["     yy        ", "    yryy       ", "   yyyyyy      ", "   blllbb      ", "   bkbbkb      ", "   bbwwbb      ", " bb ddbb  bb   ", "bbbllllbbbbb   ", "bb yyryyb bb   ", " b bllbb  b    ", "    blbbb      ", "      blb      ", "     bll       ", "    lb         ", "     bl        ", "  y  yyyy   yy ", " y yyllyyyyyy  ", " yyyyyyyyyy    ", "   oyyyyo      ", "    oooo       "], ["     yy        ", "    yryy       ", "   yyyyyy      ", "   blllbb      ", "   bbbbbb      ", "   bkwwkb      ", "bb  ddbb   bb  ", " bbllllbbbbb   ", "  byyryybbb    ", "   bllbb       ", "    bbbbb      ", "     bll       ", "      bbl      ", "       lb      ", "     lb        ", "  y  yyyy   yy ", " y yyllyyyyyy  ", " yyyyyyyyyy    ", "   oyyyyo      ", "    oooo       "]), "요술 등잔 정령", "epic"],
];
