"use client";

import { useState } from "react";
import { signInWithDiscord } from "@/modules/auth/client";
import ui from "@/ui/controls.module.css";

export function LoginButton() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const start = async () => {
    setBusy(true);
    setError(null);
    try {
      await signInWithDiscord();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };
  return (
    <>
      <button type="button" className={ui.primary} onClick={start} disabled={busy}>
        {busy ? "디스코드로 가는 중" : "디스코드로 들어가기"}
      </button>
      {error && <p className={ui.error} role="alert">{error}</p>}
    </>
  );
}
