import type { Metadata } from "next";
import { SectionPage, Upcoming } from "@/ui/SectionPage";

export const metadata: Metadata = { title: "의상실" };

export default function Page() {
  return (
    <SectionPage href="/avatar">
      <Upcoming
        features={[
          ["칸별 꾸미기", "얼굴, 머리, 옷, 신발, 안경, 모자, 액세서리를 하나씩 입고 벗기"],
          ["미리보기", "여러 방향과 걷는 모습으로 확인한 뒤 저장하기"],
          ["프로필 장식", "배경, 테두리, 칭호 고르기"],
        ]}
      />
    </SectionPage>
  );
}
