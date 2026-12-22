import type { Metadata } from "next";
import { SectionPage, Upcoming } from "@/ui/SectionPage";

export const metadata: Metadata = { title: "명예의 전당" };

export default function Page() {
  return (
    <SectionPage href="/hall">
      <Upcoming
        features={[
          ["종합 랭킹", "여러 게임의 순위를 합친 점수로 겨루기"],
          ["게임별 랭킹", "전체, 이번 주, 이번 달 순위 보기"],
          ["업적 랭킹", "업적 달성 순위 보기"],
          ["프로필", "순위에 오른 사람의 캐릭터와 최고 기록 보기"],
        ]}
      />
    </SectionPage>
  );
}
