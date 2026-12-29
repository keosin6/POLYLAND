"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ComponentType } from "react";
import type { RunResult, StartedRun } from "@/modules/runs/runs";
import ui from "@/ui/controls.module.css";
import { fx, pointIn } from "@/ui/fx";
import { ApiError, finishRun, sendInput, startRun, syncRun } from "./api";
import { findGame, formatScore, modesOf } from "./catalog";
import type { ReplayLog } from "./sdk/types";
import styles from "./shell.module.css";
import { GAME_VIEWS, type GameViewProps } from "./views";

/** 답을 받지 못한 입력을 다시 확인하기 전에 쉬는 시간. */
const RETRY_MS = [500, 1500];

type Phase = "ready" | "starting" | "playing" | "saving" | "done";

/** 모든 게임의 공통 틀: 난이도, 시작, 기록 저장, 결과, 다시 하기. 게임 화면은 규칙과 조작만 맡는다. */
export function GameShell({ gameId, howTo, avatar }: { gameId: string; howTo: readonly string[]; avatar: readonly string[] }) {
  const game = findGame(gameId)!;
  const modes = modesOf(game);
  const router = useRouter();
  const [mode, setMode] = useState(modes[0]!.id);
  const [phase, setPhase] = useState<Phase>("ready");
  const [run, setRun] = useState<{ started: StartedRun; mode: string; View: ComponentType<GameViewProps> } | null>(null);
  const [result, setResult] = useState<RunResult | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const board = useRef<HTMLDivElement>(null);
  const [unsaved, setUnsaved] = useState<ReplayLog | null>(null);
  /** 서버가 적용했다고 알려 준 입력의 수 */
  const applied = useRef(0);

  // 판이 열리면 화면 밖에 걸치지 않도록 맞춘다.
  useEffect(() => {
    if (phase === "playing") board.current?.scrollIntoView({ block: "nearest" });
  }, [phase, run]);

  const start = async () => {
    setPhase("starting");
    setError(null);
    try {
      const [started, view] = await Promise.all([startRun(gameId, mode), GAME_VIEWS[gameId]!()]);
      setUnsaved(null);
      applied.current = 0;
      setResult(null);
      setRun({ started, mode, View: view.default });
      setPhase("playing");
    } catch (e) {
      setError(e instanceof ApiError ? e : new ApiError("network"));
      setPhase(run ? "done" : "ready");
    }
  };

  const complete = useCallback((value: RunResult) => {
    setResult(value);
    setPhase("done");
    router.refresh();
  }, [router]);

  const runId = run?.started.runId;
  const send = useCallback(async (input: unknown) => {
    for (let attempt = 0; ; attempt++) {
      try {
        // 답을 받지 못했어도 서버에는 닿았을 수 있다. 먼저 확인하고, 닿지 않았을 때만 다시 보낸다.
        let reply = attempt ? await syncRun(runId!) : null;
        if (!reply || reply.inputs <= applied.current) reply = await sendInput(runId!, input);
        applied.current = reply.inputs;
        setError(null);
        if (reply.result) complete(reply.result);
        return reply.view;
      } catch (e) {
        const failure = e as ApiError, wait = RETRY_MS[attempt];
        setError(failure);
        if (!failure.retryable) setPhase("done");
        else if (wait) { await new Promise((done) => setTimeout(done, wait)); continue; }
        return null;
      }
    }
  }, [runId, complete]);

  const save = useCallback(async (log: ReplayLog) => {
    setUnsaved(log);
    setPhase("saving");
    setError(null);
    try {
      complete(await finishRun(runId!, log));
      setUnsaved(null);
    } catch (e) {
      const failure = e as ApiError;
      setError(failure);
      if (!failure.retryable) setUnsaved(null);
      setPhase("done");
    }
  }, [runId, complete]);

  const retrySave = phase === "done" && unsaved;

  return (
    <div className={styles.shell}>
      {(phase === "ready" || phase === "done" || phase === "starting") && (
        <section className={styles.panel} aria-label="판 준비">
          {result && <Outcome gameId={gameId} result={result} />}
          {phase === "ready" && <ul className={styles.howTo}>{howTo.map((line) => <li key={line}>{line}</li>)}</ul>}
          {error && <p className={ui.error} role="alert">{error.message}</p>}
          <div className={styles.actions}>
            {modes.length > 1 && (
              <fieldset className={styles.modes}>
                <legend>난이도</legend>
                {modes.map((m) => (
                  <label key={m.id}>
                    <input type="radio" name="mode" value={m.id} checked={mode === m.id} onChange={() => setMode(m.id)} />
                    <span>{m.title}</span>
                  </label>
                ))}
              </fieldset>
            )}
            {retrySave && <button type="button" className={ui.primary} onClick={() => save(unsaved)}>기록 다시 저장하기</button>}
            <button type="button" className={retrySave ? ui.secondary : ui.primary} onClick={start} disabled={phase === "starting"}>
              {phase === "starting" ? "판을 준비하는 중" : run ? "한 판 더" : "시작하기"}
            </button>
          </div>
        </section>
      )}
      {phase === "saving" && <p className={styles.saving} role="status">기록을 확인하는 중</p>}
      {phase === "playing" && error && <p className={ui.error} role="alert">{error.message}</p>}
      {run && (
        <div ref={board} className={styles.board} data-playing={phase === "playing" || undefined} inert={phase !== "playing"}>
          <run.View key={run.started.runId} mode={run.mode} avatar={avatar} seed={run.started.seed} initial={run.started.view} send={send} finish={save} />
        </div>
      )}
    </div>
  );
}

function Outcome({ gameId, result }: { gameId: string; result: RunResult }) {
  const game = findGame(gameId)!, box = useRef<HTMLDivElement>(null);
  // 판마다 한 번, 기록과 보상만큼 축하한다.
  useEffect(() => {
    const el = box.current;
    if (!el || result.status === "rejected" || result.status === "failed") return;
    const best = result.isBest && result.previousBest !== null, extra = result.missions.length + result.achievements.length;
    if (best || extra) fx.cheer(el, best && extra ? 3 : 2);
    if (best) fx.word(pointIn(el, 0.5, 0.2), "최고 기록!", { size: 40, life: 1500 });
    if (result.reward > 0) fx.coins(pointIn(el, 0.12, 0.7), Math.min(26, 8 + result.reward / 4), 0.15);
    if (extra) fx.word(pointIn(el, 0.5, 0.75), result.achievements.length ? "업적 달성!" : "미션 완료!", { size: 28, color: "#c9e39a", life: 1500, wait: 0.5 });
  }, [result]);
  if (result.status === "rejected") return <p className={styles.outcome} role="status">이 판은 확인을 통과하지 못해 기록하지 않았어요.</p>;
  if (result.status === "failed") return <p className={styles.outcome} role="status">{game.scoreOrder === "asc" ? "이번에는 끝까지 못 갔어요. 기록은 이긴 판만 남아요." : "이번에는 점수를 얻지 못해 기록이 남지 않았어요."}</p>;
  return (
    <div ref={box} className={styles.outcome} role="status">
      <strong>{formatScore(game, result.score)}</strong>
      <span>
        {result.isBest
          ? result.previousBest === null ? "첫 기록을 남겼어요" : `최고 기록이에요. 이전 기록은 ${formatScore(game, result.previousBest)}`
          : result.previousBest !== null ? `최고 기록은 ${formatScore(game, result.previousBest)}` : "기록했어요"}
      </span>
      {(result.reward > 0 || result.capped) && (
        <span className={styles.reward}>{result.reward > 0 && `${result.reward}포인트를 받았어요. `}{result.bonus > 0 && `코디 덕분에 ${result.bonus}포인트를 더 받았어요. `}{result.capped && "이 게임의 오늘 보상을 모두 받았어요. 내일 0시에 다시 모을 수 있어요."}</span>
      )}
      {result.missions.map((m) => <span key={m.title} className={styles.reward}>미션 완료: {m.title}. {m.reward}포인트를 받았어요.</span>)}
      {result.achievements.map((a) => <span key={a.title} className={styles.reward}>업적 달성: {a.title}.{a.points > 0 && ` ${a.points}포인트를 받았어요.`}{a.itemName && ` 새로 얻음: ${a.itemName}.`}</span>)}
    </div>
  );
}
