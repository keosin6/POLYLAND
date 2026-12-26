"use client";

import styles from "./colorpicker.module.css";

const PRESETS = [
  ["먹색", "#26222e"], ["밤색", "#7b4634"], ["밀색", "#d5a45a"], ["은색", "#c9ccd8"], ["적갈색", "#a4402f"], ["분홍", "#e39aae"],
  ["보라", "#7a5aa6"], ["남색", "#3a4a7c"], ["하늘", "#6aa9cf"], ["청록", "#2f8c86"], ["풀색", "#5f8a4a"], ["주황", "#dd7f3d"],
] as const;
const CHANNELS = [["빨강", 1], ["초록", 3], ["파랑", 5]] as const;

/** RGB로 정하는 색. label은 "머리색", "주 색상"처럼 무엇의 색인지 알린다. value는 "#rrggbb"이고 name을 주면 폼으로도 보낸다. */
export function ColorPicker({ label, value, onChange, name }: { label: string; value: string; onChange(color: string): void; name?: string }) {
  const channel = (at: number) => parseInt(value.slice(at, at + 2), 16);
  const set = (at: number, raw: string) => {
    const n = Math.min(255, Math.max(0, Math.round(Number(raw)) || 0));
    onChange(value.slice(0, at) + n.toString(16).padStart(2, "0") + value.slice(at + 2));
  };
  return (
    <div className={styles.picker} role="group" aria-label={label}>
      <label className={styles.current}>
        <input type="color" name={name} value={value} onChange={(e) => onChange(e.target.value.toLowerCase())} aria-label={`색상판에서 ${label} 고르기`} />
        <span>{label} <b>{value.toUpperCase()}</b></span>
      </label>
      <div className={styles.channels}>
        {CHANNELS.map(([title, at]) => (
          <div key={title} className={styles.channel}>
            <span aria-hidden="true">{title}</span>
            <input type="range" min={0} max={255} value={channel(at)} onChange={(e) => set(at, e.target.value)} aria-label={`${title} 조절`} />
            <input type="number" min={0} max={255} value={channel(at)} onChange={(e) => set(at, e.target.value)} aria-label={`${title} 값`} />
          </div>
        ))}
      </div>
      <div className={styles.presets}>
        {PRESETS.map(([title, color]) => (
          <button key={color} type="button" title={title} aria-label={`${label} ${title}`} aria-pressed={value === color} onClick={() => onChange(color)}>
            <svg viewBox="0 0 1 1" aria-hidden="true"><rect width="1" height="1" fill={color} /></svg>
          </button>
        ))}
      </div>
    </div>
  );
}
