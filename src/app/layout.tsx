import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import { KeepStyles } from "@/ui/KeepStyles";
import { Sounds } from "@/ui/Sounds";
import "./globals.css";

const galmuri = localFont({
  src: [
    { path: "../../node_modules/galmuri/dist/Galmuri11.woff2", weight: "400" },
    { path: "../../node_modules/galmuri/dist/Galmuri11-Bold.woff2", weight: "700" },
  ],
  variable: "--font-galmuri",
  display: "swap",
});

const galmuriSmall = localFont({
  src: "../../node_modules/galmuri/dist/Galmuri14.woff2",
  variable: "--font-galmuri-14",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "폴리랜드", template: "%s | 폴리랜드" },
  description: "캐릭터를 꾸미고 미니게임 기록을 겨루는 조직원 전용 광장",
  // 조직원 전용 서비스이므로 검색 결과에 노출하지 않는다.
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#171c30", viewportFit: "cover" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko" className={`${galmuri.variable} ${galmuriSmall.variable}`}>
      <body><KeepStyles /><Sounds />{children}</body>
    </html>
  );
}
