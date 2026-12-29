"use client";

import { useEffect, useRef, useState } from "react";
import ui from "@/ui/controls.module.css";
import { fx, HUES } from "@/ui/fx";
import { sfx, stair } from "@/ui/sound";
import { useChange } from "@/ui/useChange";
import play from "../play/play.module.css";
import { useGrid } from "../play/grid";
import { useKeys } from "../play/realtime";
import { useTurns } from "../play/turn";
import type { GameViewProps } from "../views";
import { PEERS, type SudokuView } from "./core";
import styles from "./view.module.css";

const UNITS = Array.from({ length: 9 }, (_, n) => n).flatMap((n) => { const nine = Array.from({ length: 9 }, (_, k) => k); return [nine.map((k) => n * 9 + k), nine.map((k) => k * 9 + n), nine.map((k) => (Math.floor(n / 3) * 3 + Math.floor(k / 3)) * 9 + (n % 3) * 3 + (k % 3))]; });

export default function SudokuGame(props: GameViewProps) {
  const { view, busy, submit } = useTurns<SudokuView>(props);
  const [filled, setFilled] = useState<Readonly<Record<number, string>>>({});
  const [notes, setNotes] = useState<Readonly<Record<number, string>>>({});
  const [noting, setNoting] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const started = useRef(false), [missing, setMissing] = useState(false);
  const { focus, cell, onKeyDown } = useGrid(9, 81);
  const { puzzle, solved } = view;

  // 문제를 받는 순간부터 서버가 시간을 잰다.
  const receive = async () => { setMissing(false); if (!(await submit({ start: true }))) setMissing(true); };
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void receive();
  });
  useEffect(() => {
    if (!puzzle || solved) return;
    const from = Date.now();
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - from) / 1000)), 250);
    return () => clearInterval(timer);
  }, [puzzle, solved]);

  const at = (i: number) => (puzzle && puzzle[i] !== "0" ? puzzle[i]! : (filled[i] ?? ""));
  const clashes = (i: number) => !!at(i) && PEERS[i]!.some((p) => at(p) === at(i));
  const clash = Array.from({ length: 81 }, (_, i) => clashes(i));

  // 가로, 세로, 상자 하나를 겹침 없이 채우면 그 줄을 따라 빛이 흐른다. 맞는 답인지는 알려 주지 않는다.
  const board = useRef<HTMLDivElement>(null), grid = Array.from({ length: 81 }, (_, i) => at(i) || ".").join("");
  useChange(grid, (now, before) => {
    if (!before.replaceAll(".", "")) return;
    const cell = (i: number) => board.current?.children[i], changed = [...now].findIndex((d, i) => d !== before[i] && d !== ".");
    if (changed < 0) return;
    if (clash[changed]) { sfx("wrong"); fx.shake(cell(changed), 4, 220); fx.burst(cell(changed), { n: 6, colors: HUES.bad, speed: 160 }); return; }
    sfx("pencil");
    fx.pop(cell(changed), 1.2);
    fx.burst(cell(changed), { n: 5, shape: "star", colors: HUES.star, speed: 150, size: 2.4, life: 0.4 });
    const full = UNITS.filter((unit) => unit.includes(changed) && unit.every((i) => now[i] !== "." && !clash[i]));
    if (full.length) sfx("cheer1", { pitch: stair(full.length - 1) });
    for (const unit of full) unit.forEach((i, k) => { fx.flash(cell(i), HUES.gold[1], undefined, { wait: k * 0.045, life: 0.45 }); fx.burst(cell(i), { n: 4, shape: "star", colors: HUES.gold, speed: 170, size: 3, life: 0.6, wait: k * 0.045 }); });
    if (full.length > 1) fx.word(cell(changed), `${full.length}곳 완성!`, { size: 24, life: 900 });
  });
  useChange(solved, (now) => {
    if (!now) return;
    for (let i = 0; i < 81; i++) fx.flash(board.current?.children[i], HUES.gold[i % 3], undefined, { wait: ((i % 9) + Math.floor(i / 9)) * 0.05, life: 0.5 });
    fx.cheer(board.current, 3);
    fx.word(board.current, "다 풀었어요!", { size: 46, life: 1600, wait: 0.3 });
  });

  const put = (digit: string) => {
    if (!puzzle || solved || puzzle[focus] !== "0") return;
    if (noting && digit) {
      if (filled[focus]) return;
      const old = notes[focus] ?? "";
      setNotes({ ...notes, [focus]: old.includes(digit) ? old.replace(digit, "") : old + digit });
      return;
    }
    const next = { ...filled, [focus]: filled[focus] === digit ? "" : digit };
    setFilled(next);
    if (!digit) setNotes({ ...notes, [focus]: "" });
    const grid = Array.from({ length: 81 }, (_, i) => (puzzle[i] !== "0" ? puzzle[i]! : next[i] || "0")).join("");
    if (!grid.includes("0") && [...grid].every((d, i) => PEERS[i]!.every((p) => grid[p] !== d))) void submit({ grid });
  };
  useKeys((code) => {
    const digit = /^(?:Digit|Numpad)([1-9])$/.exec(code)?.[1];
    if (digit) put(digit);
    else if (code === "Backspace" || code === "Delete" || code === "Digit0") put("");
    else if (code === "KeyN") setNoting(!noting);
    else return false;
    return true;
  }, !solved);

  const chosen = at(focus);
  return (
    <div className={play.game}>
      <div className={play.bar}><p><strong>{seconds}</strong>초 <span>빈칸 {puzzle ? Array.from({ length: 81 }, (_, i) => i).filter((i) => !at(i)).length : 0}개</span></p></div>
      {missing && <button type="button" className={ui.primary} onClick={receive}>문제 다시 받기</button>}
      <div ref={board} className={styles.board} role="group" aria-label="스도쿠 판" onKeyDown={onKeyDown}>
        {Array.from({ length: 81 }, (_, i) => {
          const value = at(i), given = !!puzzle && puzzle[i] !== "0";
          return (
            <button key={i} type="button" {...cell(i)} data-given={given || undefined} data-clash={clash[i] || undefined} data-on={i === focus || undefined} data-peer={PEERS[focus]!.includes(i) || undefined} data-same={(!!value && value === chosen) || undefined} data-right={i % 9 === 2 || i % 9 === 5 || undefined} data-low={Math.floor(i / 9) === 2 || Math.floor(i / 9) === 5 || undefined} aria-label={`${Math.floor(i / 9) + 1}행 ${(i % 9) + 1}열 ${value || "빈칸"}${clash[i] ? " 겹침" : ""}`}>
              {value || (notes[i] && <small>{[..."123456789"].map((d) => <i key={d}>{notes[i]!.includes(d) && d}</i>)}</small>)}
            </button>
          );
        })}
      </div>
      <div className={styles.keys}>
        {[..."123456789"].map((d) => <button key={d} type="button" className={play.pad} onClick={() => put(d)} disabled={busy}>{d}</button>)}
      </div>
      <div className={styles.tools}>
        <button type="button" className={ui.secondary} onClick={() => put("")}>지우기</button>
        <button type="button" className={ui.secondary} aria-pressed={noting} onClick={() => setNoting(!noting)}>{noting ? "메모하는 중" : "메모하기"}</button>
      </div>
    </div>
  );
}
