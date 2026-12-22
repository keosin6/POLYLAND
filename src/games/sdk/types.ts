/**
 * 점수를 믿을 수 있게 만드는 방법. 게임의 성격에 따라 고른다.
 * - server: 서버가 상태를 쥐고 입력을 하나씩 처리한다. 숨은 정보가 있는 게임용. 시드를 클라이언트에 보내지 않는다.
 * - replay: 클라이언트가 즉시 진행하고, 서버가 시드와 입력 기록으로 다시 계산한다.
 * - bounded: 사람의 반응 자체를 재므로 재계산할 수 없다. 범위 검사만 하고 보상 상한을 낮게 둔다.
 */
export type Verification = "server" | "replay" | "bounded";

export interface GameManifest {
  id: string;
  title: string;
  tagline: string;
  genre: "퍼즐" | "액션" | "두뇌" | "보드" | "카드" | "힐링";
  verification: Verification;
  scoreOrder: "desc" | "asc";
  scoreLabel: string;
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
  result(state: State): { over: boolean; score: number };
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
