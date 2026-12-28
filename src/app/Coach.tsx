"use client";

import { useState, useTransition, type ReactNode } from "react";
import { findResident } from "@/modules/folk/catalog";
import { AvatarPreview } from "@/ui/AvatarPreview";
import ui from "@/ui/controls.module.css";
import { finishGuide } from "./guide/actions";
import styles from "./coach.module.css";

/** 키보드를 쓰는 기기와 손가락을 쓰는 기기에 저마다 맞는 말을 보인다. */
const Way = ({ keys, touch }: { keys: string; touch: string }) => <><span className={styles.keys}>{keys}</span><span className={styles.touch}>{touch}</span></>;

/** spot은 함께 반짝일 곳이다. page.module.css와 plaza.module.css가 같은 이름을 쓴다. */
const STEPS: readonly { title: string; text: ReactNode; spot?: "map" | "attendance" | "menu" }[] = [
  { title: "어서 오세요, 저는 안내원 가람이에요", text: <Way keys="방향키나 WASD를 눌러 걸어 보세요. 바닥을 눌러도 돼요." touch="걸어가고 싶은 바닥을 손가락으로 누르고 있어 보세요." /> },
  { title: "간판과 주민", text: <Way keys="가까이 가서 Enter를 누르거나 바로 눌러 보세요. 간판은 게임과 건물로 들어가고, 주민은 말을 걸어요." touch="눌러 보세요. 간판은 게임과 건물로 들어가고, 주민은 말을 걸어요." /> },
  { title: "멀리 갈 때는 지도", text: "오른쪽 위의 지도에서 지역을 고르면 바로 갈 수 있어요.", spot: "map" },
  { title: "매일 들르면 출석 포인트", text: "왼쪽 위의 출석에서 하루에 한 번 받아요. 이레를 이어서 오면 더 많이 줘요.", spot: "attendance" },
  { title: "놀고, 모으고, 꾸미고", text: "오락실에서 놀며 포인트를 모아 상점과 뽑기에서 옷을 얻고, 의상실에서 입어 보세요.", spot: "menu" },
];

/** 처음 온 사람에게 광장을 짧게 알려 준다. 화면을 막지 않아 안내를 띄운 채로 해 볼 수 있다. */
export function Coach() {
  const [at, setAt] = useState(0), [closed, setClosed] = useState(false), [, start] = useTransition();
  if (closed) return null;
  const { title, text, spot } = STEPS[at]!, last = at === STEPS.length - 1;
  // 적지 못해도 다음에 다시 보일 뿐이다.
  const close = () => { setClosed(true); start(async () => { await finishGuide().catch(() => {}); }); };
  return (
    <section className={styles.coach} aria-label="처음 안내" data-coach data-spot={spot}>
      <span className={styles.guide}><AvatarPreview items={findResident("guide")!.look} scale={2} view="body" animated /></span>
      <div aria-live="polite">
        <h2>{title}</h2>
        <p>{text}</p>
      </div>
      <div className={styles.steps}>
        <span aria-label={`${STEPS.length}단계 가운데 ${at + 1}단계`}>{at + 1} / {STEPS.length}</span>
        {!last && <button type="button" className={ui.secondary} onClick={close}>그만 보기</button>}
        <button type="button" className={ui.primary} onClick={last ? close : () => setAt(at + 1)}>{last ? "둘러보기" : "다음"}</button>
      </div>
    </section>
  );
}
