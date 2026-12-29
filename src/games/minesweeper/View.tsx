"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { fx, HUES } from "@/ui/fx";
import { sfx } from "@/ui/sound";
import { useChange } from "@/ui/useChange";
import { PixelIcon } from "@/ui/PixelIcon";
import ui from "@/ui/controls.module.css";
import type { GameViewProps } from "../views";
import { LEVELS, neighbors, type MineView } from "./core";
import styles from "./view.module.css";

const LONG_PRESS = 350;

export default function MinesweeperView({ initial, send }: GameViewProps) {
  const [view, setView] = useState(initial as MineView);
  const [flags, setFlags] = useState<ReadonlySet<number>>(new Set());
  const [flagMode, setFlagMode] = useState(false);
  const [focus, setFocus] = useState(0);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [seconds, setSeconds] = useState(0);
  const busy = useRef(false);
  const press = useRef<{ timer: ReturnType<typeof setTimeout>; fired: boolean } | null>(null);
  const grid = useRef<HTMLDivElement>(null);
  const size = LEVELS[view.level];

  useChange(view, (now, before) => {
    const cell = (i: number) => grid.current?.children[i], far = (a: number, b: number) => Math.hypot((a % size.width) - (b % size.width), Math.floor(a / size.width) - Math.floor(b / size.width));
    const fresh = [...now.cells].flatMap((c, i) => (c !== "#" && before.cells[i] === "#" ? [i] : []));
    const bang = now.cells.indexOf("!");
    if (bang >= 0) {
      fx.shake(grid.current, 14, 600);
      fx.flash(cell(bang), HUES.fire[0]);
      fx.blast(cell(bang), 1.5);
      fx.word(cell(bang), "펑!", { size: 52, color: "#ffc566", life: 1200 });
      fresh.filter((i) => now.cells[i] === "*").sort((a, b) => far(a, bang) - far(b, bang)).slice(0, 12).forEach((i, k) => fx.blast(cell(i), 0.45, 0.25 + k * 0.09));
      return;
    }
    const from = fresh.includes(focus) ? focus : (fresh[0] ?? 0);
    if (fresh.length) sfx("dig", { pitch: 1.1 - Math.min(0.4, fresh.length * 0.01) });
    if (fresh.length >= 12) sfx("good", { wait: 0.12 });
    fresh.sort((a, b) => far(a, from) - far(b, from)).slice(0, 70).forEach((i) => fx.burst(cell(i), { n: fresh.length > 12 ? 3 : 7, colors: ["#9fb36c", "#7f9b57", "#c9b389"], speed: 170, size: 2.6, life: 0.45, wait: Math.min(0.5, far(i, from) * 0.035) }));
    if (fresh.length >= 12) { fx.ring(cell(from), HUES.leaf[0], Math.min(320, 60 + fresh.length * 4)); fx.word(cell(from), `${fresh.length}칸!`, { size: 26, color: "#dcefb0", life: 800 }); }
    if (now.won && !before.won) { fx.cheer(grid.current, 3); fx.word(grid.current, "마당을 다 치웠어요!", { size: 36, life: 1600 }); }
  });
  useChange(flags, (now, before) => { if (now.size) sfx("flag", { pitch: now.size > before.size ? 1 : 0.7 }); if (now.size > before.size) for (const i of now) if (!before.has(i)) { fx.pop(grid.current?.children[i], 1.25); fx.burst(grid.current?.children[i], { n: 6, shape: "spark", colors: HUES.gold, speed: 200, life: 0.3 }); } });

  // 화면의 시계는 참고용이다. 기록은 서버가 잰 시간으로 남는다.
  useEffect(() => {
    if (startedAt === null || view.over) return;
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - startedAt) / 1000)), 250);
    return () => clearInterval(timer);
  }, [startedAt, view.over]);

  const toggleFlag = (cell: number) => {
    if (view.over || view.cells[cell] !== "#") return;
    setFlags((old) => {
      const next = new Set(old);
      if (!next.delete(cell)) next.add(cell);
      return next;
    });
  };

  const open = async (cell: number) => {
    // 응답을 받기 전의 판에 대고 다음 칸을 열지 않도록 한 번에 하나씩 보낸다.
    if (busy.current || view.over || flags.has(cell)) return;
    let cells = [cell];
    if (view.cells[cell] !== "#") {
      const around = neighbors(cell, size).filter((n) => view.cells[n] === "#");
      const flagged = around.filter((n) => flags.has(n)).length;
      cells = around.filter((n) => !flags.has(n));
      if (!cells.length || flagged !== Number(view.cells[cell])) return;
    }
    busy.current = true;
    setStartedAt((old) => old ?? Date.now());
    const next = (await send({ cells })) as MineView | null;
    busy.current = false;
    if (next) setView(next);
  };

  const cellOf = (target: EventTarget) => {
    const value = target instanceof Element ? target.closest<HTMLElement>("[data-cell]")?.dataset.cell : undefined;
    return value === undefined ? null : Number(value);
  };

  const cancelPress = () => { if (press.current) clearTimeout(press.current.timer); };
  const onPointerDown = (e: PointerEvent) => {
    cancelPress();
    const cell = cellOf(e.target);
    if (cell === null || e.pointerType === "mouse") { press.current = null; return; }
    const state = { fired: false, timer: setTimeout(() => { state.fired = true; toggleFlag(cell); }, LONG_PRESS) };
    press.current = state;
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -size.width, ArrowDown: size.width }[e.key];
    if (step) {
      e.preventDefault();
      const next = focus + step, wraps = Math.abs(step) === 1 && Math.floor(next / size.width) !== Math.floor(focus / size.width);
      if (next < 0 || next >= view.cells.length || wraps) return;
      setFocus(next);
      grid.current?.querySelector<HTMLElement>(`[data-cell="${next}"]`)?.focus();
    } else if (e.code === "KeyF") {
      e.preventDefault();
      toggleFlag(focus);
    }
  };

  const label = (i: number) => {
    const c = view.cells[i]!, where = `${Math.floor(i / size.width) + 1}행 ${(i % size.width) + 1}열`;
    if (c === "#") return `${where} ${flags.has(i) ? "깃발" : "닫힘"}`;
    return `${where} ${c === "*" || c === "!" ? "지뢰" : c === "0" ? "빈칸" : `둘레 지뢰 ${c}`}`;
  };

  return (
    <div className={styles.game}>
      <div className={styles.bar}>
        <p><PixelIcon name="flag" /> <span data-testid="left">{size.mines - [...flags].filter((i) => view.cells[i] === "#").length}</span></p>
        <p className={styles.clock}>{seconds}초</p>
        <button type="button" className={ui.secondary} aria-pressed={flagMode} onClick={() => setFlagMode(!flagMode)}>
          {flagMode ? "깃발 꽂는 중" : "칸 여는 중"}
        </button>
      </div>
      <div className={styles.scroll}>
        <div
          ref={grid}
          className={styles.grid}
          style={{ gridTemplateColumns: `repeat(${size.width}, var(--cell))` }}
          role="group"
          aria-label="지뢰찾기 판"
          onKeyDown={onKeyDown}
          onFocus={(e) => { const cell = cellOf(e.target); if (cell !== null) setFocus(cell); }}
          onContextMenu={(e) => {
            e.preventDefault();
            // 터치 기기는 길게 누를 때도 이 이벤트를 보낸다. 그때는 위의 타이머가 이미 처리한다.
            const cell = cellOf(e.target);
            if (cell !== null && !press.current) toggleFlag(cell);
          }}
          onPointerDown={onPointerDown}
          onPointerUp={cancelPress}
          onPointerCancel={cancelPress}
          onPointerLeave={cancelPress}
          onClick={(e) => {
            const cell = cellOf(e.target);
            if (cell === null || press.current?.fired) { press.current = null; return; }
            press.current = null;
            if (flagMode && view.cells[cell] === "#") toggleFlag(cell);
            else void open(cell);
          }}
        >
          {[...view.cells].map((c, i) => (
            <button key={i} type="button" data-cell={i} data-c={c} data-alt={(i + Math.floor(i / size.width)) % 2} tabIndex={i === focus ? 0 : -1} aria-label={label(i)}>
              {c === "#" ? flags.has(i) && <PixelIcon name="flag" /> : c === "*" || c === "!" ? <PixelIcon name="mine" /> : c !== "0" && c}
            </button>
          ))}
        </div>
      </div>
      {view.over && <p role="status">{view.won ? "마당을 모두 치웠어요." : "지뢰를 밟았어요."}</p>}
    </div>
  );
}
