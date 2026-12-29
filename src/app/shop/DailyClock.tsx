"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

/** 진열대가 바뀔 때까지 남은 시간. 서버가 잰 남은 시간에서 줄여 가므로 기기의 시계가 틀려도 맞는다. */
export function DailyClock({ left }: { left: number }) {
  const router = useRouter(), [passed, setPassed] = useState(0);
  useEffect(() => {
    const from = performance.now(), timer = setInterval(() => {
      const gone = performance.now() - from;
      setPassed(gone);
      if (gone > left) { clearInterval(timer); router.refresh(); }
    }, 20_000);
    return () => clearInterval(timer);
  }, [left, router]);
  const minutes = Math.max(1, Math.ceil((left - passed) / 60_000)), hours = Math.floor(minutes / 60);
  return <strong>{hours ? `${hours}시간 ` : ""}{minutes % 60 || !hours ? `${minutes % 60}분 ` : ""}뒤에 바뀌어요.</strong>;
}
