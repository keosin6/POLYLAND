/**
 * 점수를 믿을 수 있게 만드는 방법. 게임의 성격에 따라 고른다.
 * - server: 서버가 상태를 쥐고 입력을 하나씩 처리한다. 숨은 정보가 있는 게임용. 시드를 클라이언트에 보내지 않는다.
 * - replay: 클라이언트가 즉시 진행하고, 서버가 시드와 입력 기록으로 다시 계산한다.
 * - bounded: 사람의 반응 자체를 재므로 재계산할 수 없다. 범위 검사만 하고 보상 상한을 낮게 둔다.
 */
export type Verification = "server" | "replay" | "bounded";

/** 하나의 보상 단계. bound는 이 점수를 포함한다. null이면 기록만 남기면 받는다. */
export type RewardTier = readonly [bound: number | null, points: number];

export interface GameReward {
  /** 이 게임으로 하루에 받을 수 있는 포인트. 한국 시간 0시에 초기화된다. */
  dailyCap: number;
  /** 난이도 id → 보상 단계. 많이 주는 단계부터 적는다. */
  tiers: Readonly<Record<string, readonly RewardTier[]>>;
}

export interface GameMode {
  id: string;
  title: string;
  /** 종합 랭킹에서 이 난이도의 순위 점수를 얼마나 쳐줄지. 없으면 1. */
  weight?: number;
}

export interface GameManifest {
  id: string;
  title: string;
  tagline: string;
  genre: "퍼즐" | "액션" | "두뇌" | "보드" | "카드" | "힐링";
  verification: Verification;
  scoreOrder: "desc" | "asc";
  /** 화면에 붙이는 단위. "초"이면 점수는 밀리초로 저장하고 초로 바꿔 보여 준다. */
  scoreLabel: string;
  /** true면 점수 대신 서버가 잰 시간(첫 입력부터 끝까지, 밀리초)을 기록한다. server 방식에서만 쓴다. */
  timed?: boolean;
  /** live 게임은 반드시 정한다. bounded 방식은 위조를 다 막을 수 없으므로 상한을 낮게 둔다. */
  reward?: GameReward;
  /** 난이도 목록. 없으면 "default" 하나. 기록은 난이도마다 따로 남는다. */
  modes?: readonly GameMode[];
  /** live로 바꾸려면 cores.ts와 views.ts에 등록되어 있어야 한다(테스트가 확인). */
  status: "planned" | "live";
}

/**
 * 게임 규칙. 같은 시드와 입력이면 어디서 실행해도 같은 결과가 나와야 한다.
 * Math.random, Date.now, DOM, 네트워크를 쓰지 않으며 난수는 sdk/rng로만 만든다.
 */
export interface GameCore<State = unknown, Input = unknown> {
  rulesetVersion: number;
  init(seed: string, mode: string): State;
  /** 신뢰할 수 없는 값을 검사해 입력으로 바꾼다. 형식이 틀리면 예외를 던진다. */
  parseInput(raw: unknown): Input;
  /** 입력 하나를 적용한 새 상태를 돌려준다. 규칙에 어긋나면 예외를 던진다. */
  apply(state: State, input: Input): State;
  /** 실시간 게임만 구현한다. 한 틱만큼 시간을 진행한다. */
  tick?(state: State): State;
  /** failed는 정상적으로 끝났지만 기록으로 남기지 않는 판(예: 지뢰를 밟음). */
  result(state: State): { over: boolean; score: number; failed?: boolean };
  /** 사람이 이 상태까지 오는 데 걸리는 최소 시간. 서버가 잰 시간이 더 짧으면 거부한다. */
  minDurationMs?(state: State): number;
  /** 클라이언트에 보여도 되는 정보만 남긴다. server 방식이면 필수. */
  publicView?(state: State): unknown;
}

export interface ReplayEvent {
  tick: number;
  input: unknown;
}

export interface ReplayLog {
  events: ReplayEvent[];
  endTick: number;
}
