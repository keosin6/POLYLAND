"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { DuelGameId } from "@/modules/duel/games";
import { FROM_INSIDE } from "@/ui/BackLink";
import Link from "@/ui/Link";
import ui from "@/ui/controls.module.css";
import { findRoom, messageOf } from "./api";
import styles from "./duel.module.css";
import { SetupPick } from "./SetupPick";

export function Match({ game, title, stake, waiting, inside = false }: { game: DuelGameId; title: string; stake: number; waiting: string | null; /** 대결장 안에서 고르는지. 끝나면 그 자리로 돌아온다. */ inside?: boolean }) {
  const router = useRouter(), from = inside ? `?${FROM_INSIDE}` : "";
  const [busy, setBusy] = useState(false), [error, setError] = useState(""), [setup, setSetup] = useState("inner");
  const find = async () => {
    setBusy(true);
    setError("");
    try { router.push(`/duel/${await findRoom(game, setup, stake)}${from}`); } catch (e) { setError(messageOf(e)); setBusy(false); }
  };
  return (
    <div className={styles.match}>
      {game === "janggi" && <SetupPick value={setup} onChange={setSetup} />}
      <button type="button" className={ui.primary} disabled={busy} aria-label={`${title} ${waiting ? "바로 두기" : "상대 찾기"}`} onClick={find}>{busy ? "찾는 중" : waiting ? `${waiting}님과 두기` : "상대 찾기"}</button>
      <Link href={`/duel/ai/${game}${from}`} aria-label={`${title} AI와 하기`}>AI와 하기</Link>
      {error && <p className={ui.error} role="alert">{error}</p>}
    </div>
  );
}
