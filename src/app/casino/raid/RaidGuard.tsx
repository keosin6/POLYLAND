"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { fineFor, RAID_MS, raidKeys, readPresses, type RaidKey } from "@/modules/casino/raid";
import type { RaidView } from "@/modules/casino/raids";
import ui from "@/ui/controls.module.css";
import { ask, RAID_EVENT } from "../api";
import { announcePurse } from "../Bets";
import { Raid } from "./Raid";

/** 결과를 볼 틈을 준 뒤 들이닥친다. */
const AFTER_MS = 1300;

export function RaidGuard({ start, items }: { start: RaidView | null; items: readonly string[] }) {
  const [raid, setRaid] = useState(start);
  const router = useRouter();
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const arrive = (e: Event) => {
      const called = (e as CustomEvent<RaidView>).detail;
      const wait = () => { timer = setTimeout(() => (document.querySelector("[data-animating]") ? wait() : setRaid(called)), AFTER_MS); };
      wait();
    };
    addEventListener(RAID_EVENT, arrive);
    return () => { clearTimeout(timer); removeEventListener(RAID_EVENT, arrive); };
  }, []);
  if (!raid) return null;
  const send = async (body: object) => {
    const { view, balance, left } = await ask<RaidView>("raid", { ...body, id: raid.id });
    if (view.status === "caught") announcePurse(balance, left);
    return view;
  };
  return <Raid key={raid.id} first={raid} items={items} onStart={() => send({ do: "start" })} onFinish={(pressed) => send({ do: "finish", pressed })} onClose={() => { setRaid(null); router.refresh(); }} />;
}

/** 벌금 없이 도망쳐 보는 연습. 서버를 거치지 않는다. */
export function RaidPractice({ items, balance }: { items: readonly string[]; balance: number }) {
  const [first, setFirst] = useState<RaidView | null>(null);
  const begin = () => setFirst({ id: `${Date.now()}`, status: "called", keys: [], leftMs: RAID_MS, fine: fineFor(balance) });
  return (
    <>
      <button type="button" className={ui.secondary} onClick={begin}>도망치기 연습</button>
      {first && <Raid key={first.id} practice first={first} items={items} onStart={async () => ({ ...first, status: "running", keys: raidKeys((max) => Math.floor(Math.random() * max)) })}
        onFinish={async (pressed: RaidKey[], keys) => ({ ...first, keys, status: readPresses(keys, pressed).escaped ? "escaped" : "caught", fine: 0 })} onClose={() => setFirst(null)} />}
    </>
  );
}
