"use client";

import { useEffect, useState } from "react";
import { BETS } from "@/modules/casino/config";
import styles from "./casino.module.css";

const PURSE_EVENT = "polyland:purse";
/** 벌금처럼 놀이 밖에서 포인트가 바뀌었을 때 화면의 잔액을 맞춘다. */
export const announcePurse = (balance: number, left: number) => dispatchEvent(new CustomEvent(PURSE_EVENT, { detail: { balance, left } }));
export function usePurse(start: { balance: number; left: number }) {
  const [money, setMoney] = useState(start);
  useEffect(() => {
    const update = (e: Event) => setMoney((e as CustomEvent<typeof start>).detail);
    addEventListener(PURSE_EVENT, update);
    return () => removeEventListener(PURSE_EVENT, update);
  }, []);
  return [money, setMoney] as const;
}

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
