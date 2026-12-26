/** 도박장의 숫자는 모두 여기서 정한다. 포인트는 현금이나 게임 내 재화와 바꾸지 않는다. */
export const DAILY_LOSS_LIMIT = 500;
/** 하루에 사람을 상대로(탁자와 1대1 대결) 이만큼 따면 그날은 포인트를 걸고 새로 겨루지 못한다. 여러 사람이 한 사람에게 몰아주는 일을 막는다. */
export const DAILY_TABLE_WIN_STOP = 1000;
/** 0은 연습이다. */
export const BETS = [0, 10, 30, 50, 100] as const;
/** games 표에 함께 넣어 운영실에서 도박장 전체를 여닫는다. */
export const CASINO_ID = "casino";

export const CASINO_GAMES = [
  { id: "crash", title: "크래시", href: "/casino/crash", tagline: "풍등이 꺼지기 전에 내려받기", kind: "solo" },
  { id: "blackjack", title: "블랙잭", href: "/casino/blackjack", tagline: "딜러보다 21에 가깝게", kind: "solo" },
  { id: "slots", title: "슬롯머신", href: "/casino/slots", tagline: "배지 셋이면 50배", kind: "quick" },
  { id: "roulette", title: "룰렛", href: "/casino/roulette", tagline: "구슬이 멈출 숫자 맞히기", kind: "quick" },
  { id: "dice", title: "홀짝 주사위", href: "/casino/dice", tagline: "주사위 둘의 홀짝과 합", kind: "quick" },
  { id: "race", title: "동물 경주", href: "/casino/race", tagline: "다섯 동물 가운데 1등 고르기", kind: "quick" },
  { id: "plinko", title: "구슬 떨구기", href: "/casino/plinko", tagline: "못 사이로 떨어져 20배까지", kind: "quick" },
  { id: "hilo", title: "하이로우", href: "/casino/hilo", tagline: "다음 카드가 높을까 낮을까", kind: "step" },
  { id: "chests", title: "보물 상자", href: "/casino/chests", tagline: "함정을 피해 욕심껏 열기", kind: "step" },
  { id: "seotda", title: "섯다", href: "/casino#seotda", tagline: "화투 두 장으로 겨루는 배짱", kind: "table" },
  { id: "poker", title: "포커", href: "/casino#poker", tagline: "텍사스 홀덤, 다섯 장의 승부", kind: "table" },
] as const;
export type CasinoGameId = (typeof CASINO_GAMES)[number]["id"];
/** 기록에 남는 이름. duel은 도박장이 아니라 대결장에서 건 포인트다. */
export type RoundGameId = CasinoGameId | "duel";
export type TableGameId = Extract<(typeof CASINO_GAMES)[number], { kind: "table" }>["id"];
export const casinoGame = (id: string) => CASINO_GAMES.find((g) => g.id === id);

/** 도박장에서 따로 보여 주는 탁자 묶음. 2장 섯다와 3장 섯다는 기록과 포인트에서는 같은 섯다다. */
export const TABLE_GROUPS = [
  { id: "seotda", title: "2장 섯다", tagline: "받은 두 장으로 곧장 겨루기" },
  { id: "seotda3", title: "3장 섯다", tagline: "세 장 받아 두 장 골라 겨루기" },
  { id: "poker", title: "포커", tagline: "텍사스 홀덤, 다섯 장의 승부" },
] as const;
export type TableGroupId = (typeof TABLE_GROUPS)[number]["id"];
export const tableGroup = (id: TableGroupId) => TABLE_GROUPS.find((g) => g.id === id)!;

export interface TableConfig { id: string; game: TableGameId; title: string; /** 도박장 목록에서 묶이는 곳. TABLE_GROUPS의 id */ group: TableGroupId; /** 포인트를 거는 탁자인지 */ real: boolean }
export const TABLES: readonly TableConfig[] = [
  { id: "seotda-free", game: "seotda", group: "seotda", title: "2장 섯다 연습 탁자", real: false },
  { id: "seotda-1", game: "seotda", group: "seotda", title: "2장 섯다 매화 탁자", real: true },
  { id: "seotda-2", game: "seotda", group: "seotda", title: "2장 섯다 단풍 탁자", real: true },
  { id: "seotda3-free", game: "seotda", group: "seotda3", title: "3장 섯다 연습 탁자", real: false },
  { id: "seotda3-1", game: "seotda", group: "seotda3", title: "3장 섯다 벚꽃 탁자", real: true },
  { id: "seotda3-2", game: "seotda", group: "seotda3", title: "3장 섯다 국화 탁자", real: true },
  { id: "poker-free", game: "poker", group: "poker", title: "포커 연습 탁자", real: false },
  { id: "poker-1", game: "poker", group: "poker", title: "포커 달빛 탁자", real: true },
  { id: "poker-2", game: "poker", group: "poker", title: "포커 별빛 탁자", real: true },
];
export const findTable = (id: string) => TABLES.find((t) => t.id === id);

/** 앉을 때 가져가는 칩. 포인트를 거는 탁자에서는 칩 하나가 1포인트다. */
export const BUY_IN = 100;
export const SEATS = 6;
/** 섯다는 판돈(앤티), 포커는 큰 블라인드 */
export const STAKE = 2;
