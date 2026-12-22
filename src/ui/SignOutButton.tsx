"use client";

import { useState } from "react";
import { signOut } from "@/modules/auth/client";
import ui from "./controls.module.css";

export function SignOutButton() {
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");
  return (
    <button type="button" className={ui.secondary} disabled={state === "busy"} onClick={() => { setState("busy"); signOut().catch(() => setState("failed")); }}>
      {state === "failed" ? "다시 시도" : "나가기"}
    </button>
  );
}
