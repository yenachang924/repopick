import type { Metadata } from "next";
import Header from "@/components/Header";
import "./globals.css";

export const metadata: Metadata = {
  title: "RepoPick — GitHub Repo 개인화 카드 스크리닝",
  description:
    "GitHub 리포지토리를 카드 한 장씩 Yes/No로 스크리닝하고, 키워드 가중치 DB 기반으로 개인화된 추천 목록을 만드세요.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" className="dark">
      <body className="min-h-screen bg-[#090d16] text-slate-100 antialiased">
        <Header />
        {children}
      </body>
    </html>
  );
}
