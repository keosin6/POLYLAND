import type { Metadata } from "next";
import { SectionPage, Upcoming } from "@/ui/SectionPage";

export const metadata: Metadata = { title: "상점" };

export default function Page() {
  return (
    <SectionPage href="/shop">
      <Upcoming
        features={[
          ["아이템 구매", "칸과 등급으로 골라 보고 포인트로 구매하기"],
          ["입어 보기", "사기 전에 내 캐릭터에 걸쳐 보기"],
          ["포인트 내역", "언제 무엇으로 얻고 썼는지 확인하기"],
        ]}
      />
    </SectionPage>
  );
}
