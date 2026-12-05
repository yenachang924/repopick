import type { Metadata } from "next";
import Header from "@/components/Header";
import "./globals.css";

export const metadata: Metadata = {
  title: "RepoPick — 작업에 필요한 레퍼런스만 골라내는 카드 덱",
  description:
    "과제에 맞는 GitHub 리포지토리를 플래시카드로 비교하고 채택·보류·패스로 정리해 나만의 레퍼런스 덱을 만드세요.",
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
