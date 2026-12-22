import type { Metadata } from "next";
import { SectionPage, Upcoming } from "@/ui/SectionPage";

export const metadata: Metadata = { title: "도감 서고" };

export default function Page() {
  return (
    <SectionPage href="/collection">
      <Upcoming
        features={[
          ["아이템 도감", "모은 아이템과 아직 못 찾은 아이템 살펴보기"],
          ["업적", "게임별 업적과 진행도 확인하기"],
          ["칭호와 한정 아이템", "특별한 조건으로 얻는 보상 모아 보기"],
        ]}
      />
    </SectionPage>
  );
}
