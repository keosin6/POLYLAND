/** 슬롯머신의 그림. quick.ts의 SYMBOLS 차례 */
export const SYMBOL_ART: readonly (readonly string[])[] = [
  ["......kk......", ".....kyyk.....", "kkk.kyYYyk.kkk", "kyykyYYYYykyyk", "kyyyyyyyyyyyyk", ".kyybbbbbbyyk.", ".kyybBwwBbyyk.", ".kyybwwwwbyyk.", ".kyybBwwBbyyk.", ".kyybbbbbbyyk.", "..kyyybbyyyk..", "...kyyyyyyk...", "....kkyykk....", "......kk......"],
  ["......kk......", ".....krbk.....", "....kkkkkk....", "...kBBkBBBk...", "..kBBwkBBwBk..", ".kkkkkkkkkkkk.", "kwwwwwwwwwwwwk", "kYwbbbbbbbbwrk", "kwwwwwwwwwwwwk", "kbbbbbbbbbbbbk", "kkkkkkkkkkkkkk", ".kssk....kssk.", ".kssk....kssk.", "..kk......kk.."],
  ["....kkkkkk....", "..kkpPPpppkk..", ".kpPpyppbppPk.", ".kpppppppppyk.", "kpbppkkkkpppPk", "kpppkk..kkpppk", "kPyppk..kppbpk", "kppppkkkkppppk", "kNpbppppppypNk", ".kNppyppbppNk.", ".kNNNppppNNNk.", "..kkNNNNNNkk..", "....kkkkkk....", ".............."],
  ["...s...s......", "....s...s.....", "...s...s......", ".kkkkkkkkkk...", ".kwwwwwwwwkkk.", ".kNnnnnnnNk.kk", ".kwwwwwwwwk..k", ".kwwrwwrwwk..k", ".kwrrrrrrwk.kk", ".kwwrrrrwwkkk.", ".kwwwrrwwwk...", "..kwwwwwwk....", ".kkkkkkkkkk...", ".ksssssssssk.."],
  ["..............", "..kkk.........", ".k...k........", "kk...kkkkkkkkk", "k.kkkyYYYYYYYk", "..kyyyyyyyyyyk", ".kyyyyyykkkkkk", ".kyykkyyyk....", ".kykkkkyyk....", ".kykkkkyyk....", ".kyykkyyyk....", "..kyyyyyk.....", "...kkkkk......", ".............."],
];

/** 경주하는 동물. quick.ts의 RACERS 차례이고 오른쪽을 본다. */
export const RACER_ART: readonly (readonly string[])[] = [
  ["........kk.kk.", ".......kwk.kwk", ".......kpkkpk.", "........kwwwk.", ".kkkkkkkwwwwwk", "kwwwwwwwwwkwpk", "kwwwwwwwwwwwk.", ".kwwwwwwwwkk..", "..kwk...kwk...", "..kk....kk...."],
  [".........k..k.", "kk.......kokok", ".ok......kooook".slice(0, 14), ".ok.kkkkkookok", ".kokooNooooook", "..kooNoooopok.", "...koooooookk.", "...kooooook...", "...kok..kok...", "...kk...kk...."],
  ["..............", ".k.....kkkkk..", "kck....kncccnk", "kck.kkkkncckcn", ".kckcccccccccn", "..kcccccccwwk.", "..kcccccccckk.", "..kcwwwwwck...", "..kck...kck...", "..kk....kk...."],
  ["........kkkk..", ".......kYYYYk.", ".......kYYkYk.", "k......kYYYYoo", "kk..kkkkYYYoo.", "kYkkYYYYYYYk..", "kYYYyyyyYYYk..", ".kYYYyyYYYk...", "..kkYYYYkk....", "....o..o......"],
  ["..............", "....kkkkk.....", "..kkgGGgGkk...", ".kgGgggGggGkkk", ".kGgGGgggGkGkG".replace(/G$/, "k"), "kgggGgGGgggkGG".replace(/G$/, "k"), "kkkkkkkkkkkkGk", ".kGGGGGGGGGGk.", ".kGk....kGk...", "..k......k...."],
];
export const CHEST_ART = ["............", "..kkkkkkkk..", ".kNNNNNNNNk.", "kNNNNNNNNNNk", "kNnnnnnnnnNk", "kkkkyYYykkkk", "kNNNyYYyNNNk", "kNNNyyyyNNNk", "kNNNNNNNNNNk", "knnnnnnnnnnk", "kkkkkkkkkkkk", "............"] as const;
export const GEM_ART = ["............", "....YY......", "...YyyY..Y..", "..kkkkkkkk..", ".kyYyYyYyyk.", "kyYBYyrYyYyk", "kkkkkkkkkkkk", "kNNNyYYyNNNk", "kNNNyyyyNNNk", "knnnnnnnnnnk", "kkkkkkkkkkkk", "............"] as const;
export const TRAP_ART = ["............", "k..k..k..k..", "ks.ks.ks.ks.", "kskkskkskks.", ".kwwwwwwwwk.", ".krrrrrrrrk.", ".krrrrrrrrk.", ".kwwwwwwwwk.", ".skkskkskksk", ".sk.sk.sk.sk", "..k..k..k..k", "............"] as const;
