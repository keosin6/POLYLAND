import { kstDate } from "@/lib/time";

/**
 * runs: 보상 기준을 넘긴 판(gameId를 주면 그 게임만), games: 서로 다른 게임, attend: 출석한 날, errands: 전해 준 심부름,
 * gifts: 주민에게 준 선물, duels: 끝까지 둔 1대1 대결, yut: 직접 던진 윷, boxes: 연 상자, all: 이 이벤트의 다른 미션
 */
export type EventMetric = "runs" | "games" | "attend" | "errands" | "gifts" | "duels" | "yut" | "boxes" | "all";
export interface EventMission {
  /** 쌍점(:)을 쓰지 않고, 이벤트가 시작한 뒤에는 바꾸지 않는다. */
  id: string;
  title: string;
  metric: EventMetric;
  gameId?: string;
  target: number;
  points: number;
  items?: readonly string[];
}
export interface EventDef {
  id: string;
  title: string;
  summary: string;
  /** 그림의 배경 아이템 */
  scene: string;
  /** 한국 날짜, 또는 개장일로부터 며칠 뒤인지. 0이면 개장일이다. */
  starts: string | number;
  days: number;
  missions: readonly EventMission[];
}

const mission = (id: string, title: string, metric: EventMetric, target: number, points: number, more: Pick<EventMission, "items" | "gameId"> = {}): EventMission => ({ id, title, metric, target, points, ...more });
/** 나머지를 모두 채우면 받는 마지막 보상 */
const finale = (others: readonly EventMission[], points: number, ...items: string[]): readonly EventMission[] => [...others, mission("all", "미션 모두 채우기", "all", others.length, points, { items })];

/** 개장일을 정하지 않았을 때의 날짜. 운영실에서 바꾼다. */
export const DEFAULT_OPENING = "2027-01-08";

/**
 * 이벤트의 원본. 보상은 모두 더해 1,500~3,000포인트(300포인트 상자 다섯에서 열 개)로 맞춘다. 날짜가 되면 저절로 열리고 끝난다. 따로 켜는 일이나 예약 작업이 없다.
 * 새 이벤트는 여기에 한 줄 더하고, 받는 아이템은 avatar/sets/keepsakes.ts에 그린다.
 */
export const EVENTS: readonly EventDef[] = [
  {
    id: "new-year-2027", title: "새해 해맞이", summary: "첫 해가 떠오르는 나흘 동안 새해 인사를 나눠요.", scene: "background.sunset-rooftop", starts: "2026-12-31", days: 4,
    missions: finale([
      mission("attend-1", "새해 첫 출석하기", "attend", 1, 400),
      mission("errands-2", "주민 심부름 두 번 해내기", "errands", 2, 300),
      mission("runs-5", "기록 다섯 번 남기기", "runs", 5, 300),
    ], 500, "hat.first-sunrise"),
  },
  {
    id: "opening", title: "개장 축제", summary: "폴리랜드가 문을 열었어요. 열흘 동안 곳곳을 돌며 축하 선물을 챙기세요.", scene: "background.police-street", starts: 0, days: 10,
    missions: finale([
      mission("attend-1", "개장 축하 출석하기", "attend", 1, 200, { items: ["title.founder"] }),
      mission("attend-3", "사흘 출석하기", "attend", 3, 200),
      mission("attend-5", "닷새 출석하기", "attend", 5, 250),
      mission("attend-7", "이레 출석하기", "attend", 7, 400, { items: ["pet.party-cat"] }),
      mission("games-5", "다섯 가지 게임에서 기록 남기기", "games", 5, 200),
      mission("runs-30", "기록 서른 번 남기기", "runs", 30, 350),
      mission("errands-5", "주민 심부름 다섯 번 해내기", "errands", 5, 200),
      mission("duels-3", "1대1 대결 세 판 끝까지 두기", "duels", 3, 200),
      mission("boxes-1", "뽑기에서 상자 하나 열기", "boxes", 1, 200),
    ], 800, "back.opening-rosette"),
  },
  {
    id: "neighbors", title: "이웃 사귀기 주간", summary: "주민과 조직원 모두와 가까워지는 이레예요.", scene: "background.lantern-alley", starts: 10, days: 7,
    missions: finale([
      mission("errands-6", "주민 심부름 여섯 번 해내기", "errands", 6, 400),
      mission("gifts-3", "주민에게 선물 세 번 주기", "gifts", 3, 350),
      mission("yut-10", "윷 열 번 던지기", "yut", 10, 300),
      mission("duels-5", "1대1 대결 다섯 판 끝까지 두기", "duels", 5, 350),
    ], 600, "hand.letter-basket"),
  },
  {
    id: "seollal-2027", title: "설날 큰잔치", summary: "놀이마당에 모여 윷을 던지고 세뱃돈을 받아요.", scene: "background.cherry-pavilion", starts: "2027-02-05", days: 5,
    missions: finale([
      mission("attend-1", "세배하러 출석하기", "attend", 1, 500),
      mission("yut-10", "윷 열 번 던지기", "yut", 10, 300),
      mission("yut-30", "윷 서른 번 던지기", "yut", 30, 500, { items: ["title.yut-master"] }),
      mission("errands-4", "주민 심부름 네 번 해내기", "errands", 4, 300),
      mission("runs-10", "기록 열 번 남기기", "runs", 10, 300),
    ], 600, "back.yut-bundle"),
  },
  {
    id: "valentine-2027", title: "마음 나누는 날", summary: "고마운 이웃에게 작은 선물을 건네는 사흘이에요.", scene: "background.candy-hills", starts: "2027-02-13", days: 3,
    missions: finale([
      mission("gifts-3", "주민에게 선물 세 번 주기", "gifts", 3, 400),
      mission("duels-2", "1대1 대결 두 판 끝까지 두기", "duels", 2, 300),
      mission("games-3", "세 가지 게임에서 기록 남기기", "games", 3, 300),
    ], 500, "hat.heart-boppers"),
  },
  {
    id: "fifty-days", title: "개장 50일 잔치", summary: "문을 연 지 쉰 번째 되는 날부터 사흘 동안 함께 축하해요.", scene: "background.firework-river", starts: 49, days: 3,
    missions: finale([
      mission("attend-1", "50일 축하 출석하기", "attend", 1, 600),
      mission("runs-10", "기록 열 번 남기기", "runs", 10, 400),
      mission("games-3", "세 가지 게임에서 기록 남기기", "games", 3, 400),
    ], 600, "hat.fifty-cake"),
  },
  {
    id: "spring-2027", title: "벚꽃 나들이", summary: "꽃이 피어 있는 열흘 동안 마을 곳곳을 걸어요.", scene: "background.cherry-pavilion", starts: "2027-04-02", days: 10,
    missions: finale([
      mission("attend-5", "닷새 출석하기", "attend", 5, 400),
      mission("errands-6", "주민 심부름 여섯 번 해내기", "errands", 6, 400),
      mission("runs-20", "기록 스무 번 남기기", "runs", 20, 400),
      mission("duels-3", "1대1 대결 세 판 끝까지 두기", "duels", 3, 300),
    ], 700, "hand.cherry-lantern"),
  },
  {
    id: "children-2027", title: "어린이날 놀이마당", summary: "오늘만은 모두 어린이예요. 닷새 동안 실컷 놀아요.", scene: "background.flower-hill", starts: "2027-05-01", days: 5,
    missions: finale([
      mission("attend-1", "어린이날 선물 받으러 출석하기", "attend", 1, 400),
      mission("games-5", "다섯 가지 게임에서 기록 남기기", "games", 5, 350),
      mission("runs-15", "기록 열다섯 번 남기기", "runs", 15, 400),
      mission("yut-10", "윷 열 번 던지기", "yut", 10, 300),
    ], 550, "hand.pinwheel"),
  },
  {
    id: "summer-2027", title: "호숫가 여름휴가", summary: "낚싯대를 챙겨 호숫가로 떠나는 여름이에요.", scene: "background.harbor", starts: "2027-07-23", days: 17,
    missions: finale([
      mission("fishing-5", "낚시에서 기록 다섯 번 남기기", "runs", 5, 400, { gameId: "fishing" }),
      mission("attend-7", "이레 출석하기", "attend", 7, 500),
      mission("runs-30", "기록 서른 번 남기기", "runs", 30, 500),
      mission("duels-5", "1대1 대결 다섯 판 끝까지 두기", "duels", 5, 400),
    ], 700, "hat.watermelon"),
  },
  {
    id: "chuseok-2027", title: "한가위 보름달", summary: "송편을 빚고 이웃과 나눠 먹는 엿새예요.", scene: "background.moon-temple", starts: "2027-09-11", days: 6,
    missions: finale([
      mission("attend-1", "한가위 인사하러 출석하기", "attend", 1, 500),
      mission("gifts-3", "주민에게 선물 세 번 주기", "gifts", 3, 400),
      mission("yut-20", "윷 스무 번 던지기", "yut", 20, 400),
      mission("errands-4", "주민 심부름 네 번 해내기", "errands", 4, 300),
    ], 600, "pet.songpyeon"),
  },
  {
    id: "halloween-2027", title: "호박 등불의 밤", summary: "유령 저택에 불이 켜지는 사흘 밤이에요.", scene: "background.haunted-manor", starts: "2027-10-29", days: 3,
    missions: finale([
      mission("runs-10", "기록 열 번 남기기", "runs", 10, 400),
      mission("errands-3", "주민 심부름 세 번 해내기", "errands", 3, 300),
      mission("boxes-1", "뽑기에서 상자 하나 열기", "boxes", 1, 300),
    ], 500, "hand.pumpkin-pail"),
  },
  {
    id: "christmas-2027", title: "눈 오는 성탄 주간", summary: "한 해를 함께한 이웃에게 선물을 전하는 이레예요.", scene: "background.snow-village", starts: "2027-12-20", days: 7,
    missions: finale([
      mission("attend-1", "산타의 선물 받으러 출석하기", "attend", 1, 500),
      mission("gifts-3", "주민에게 선물 세 번 주기", "gifts", 3, 400),
      mission("games-5", "다섯 가지 게임에서 기록 남기기", "games", 5, 400),
      mission("duels-3", "1대1 대결 세 판 끝까지 두기", "duels", 3, 400),
    ], 800, "hat.tiny-tree"),
  },
];

const DAY = 86_400_000;
/** 끝난 뒤에도 이만큼은 받지 않은 보상을 받을 수 있다. 그동안 하루 한 번 도는 작업이 대신 넣어 주기도 한다. */
const CLAIM_MS = 7 * DAY;
const midnight = (day: string) => new Date(`${day}T00:00:00+09:00`);
/** upcoming: 시작 전, live: 진행 중, closing: 끝났지만 보상을 받을 수 있음, past: 모두 끝남 */
export type EventPhase = "upcoming" | "live" | "closing" | "past";
export interface Scheduled { event: EventDef; start: Date; end: Date; /** 첫날과 마지막 날 */ first: string; last: string; phase: EventPhase }

/** 개장일에 맞춘 일정. 시작하는 순서대로다. end는 마지막 날이 끝나는 0시다. */
export function schedule(opening: string, now: Date): Scheduled[] {
  return EVENTS.map((event): Scheduled => {
    const start = typeof event.starts === "string" ? midnight(event.starts) : new Date(midnight(opening).getTime() + event.starts * DAY), end = new Date(start.getTime() + event.days * DAY), t = now.getTime();
    return { event, start, end, first: kstDate(start), last: kstDate(new Date(end.getTime() - 1)), phase: t < start.getTime() ? "upcoming" : t < end.getTime() ? "live" : t < end.getTime() + CLAIM_MS ? "closing" : "past" };
  }).sort((a, b) => a.start.getTime() - b.start.getTime());
}
export const findEvent = (id: string) => EVENTS.find((e) => e.id === id);
/** 이 아이템을 주는 이벤트 */
export const eventOf = (itemId: string) => EVENTS.find((e) => e.missions.some((m) => m.items?.includes(itemId)));
/** 이 이벤트에서 받는 아이템. 가장 큰 보상이 앞에 온다. */
export const prizesOf = (event: EventDef) => event.missions.flatMap((m) => m.items ?? []).reverse();
