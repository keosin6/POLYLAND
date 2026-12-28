"use client";

import { useEffect } from "react";
import { seeNotices } from "./actions";

/** 화면이 실제로 열렸을 때만 읽은 것으로 적는다. 링크를 미리 읽어 오는 것으로는 적히지 않는다. */
export function Seen({ until }: { until: number }) {
  // 적지 못해도 다음에 다시 알릴 뿐이다.
  useEffect(() => { seeNotices(until).catch(() => {}); }, [until]);
  return null;
}
