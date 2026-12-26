"use client";

import { BETS } from "@/modules/casino/config";
import styles from "./casino.module.css";

/** 가진 포인트와 오늘 남은 한도 */
export function Purse({ balance, left }: { balance: number; left: number }) {
  return <p className={styles.purse}><span>보유 <b data-testid="balance">{balance.toLocaleString("ko-KR")}포인트</b></span><span>오늘 더 걸 수 있는 포인트 <b data-testid="left">{left}</b></span></p>;
}

export function Bets({ value, onChange, balance, left, disabled }: { value: number; onChange(bet: number): void; balance: number; left: number; disabled: boolean }) {
  return (
    <fieldset className={styles.bets} disabled={disabled}>
      <legend>걸 포인트</legend>
      {BETS.map((bet) => (
        <label key={bet}>
          <input type="radio" name="bet" checked={value === bet} onChange={() => onChange(bet)} disabled={bet > Math.min(balance, left)} />
          <span>{bet || "연습"}</span>
        </label>
      ))}
    </fieldset>
  );
}
