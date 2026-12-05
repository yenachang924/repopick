"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FolderGit2, Layers, Sparkles } from "lucide-react";

const NAV_ITEMS = [
  { href: "/", label: "과제 입력", icon: Sparkles },
  { href: "/screen", label: "카드 고르기", icon: Layers },
  { href: "/picks", label: "레퍼런스 덱", icon: FolderGit2 },
];

export default function Header() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#090d16]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <Link href="/" className="flex shrink-0 items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-emerald-500 text-white shadow-md shadow-indigo-500/20">
            <Sparkles className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold tracking-tight text-white">
              RepoPick
            </div>
            <div className="hidden text-[11px] text-slate-400 sm:block">
              작업에 필요한 레퍼런스만 골라내는 카드 덱
            </div>
          </div>
        </Link>

        <nav className="flex items-center gap-0.5 rounded-xl border border-slate-800 bg-slate-900/80 p-1 sm:gap-1">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={`inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-semibold transition sm:gap-1.5 sm:px-3 sm:text-xs ${
                  active
                    ? "bg-indigo-500 text-white shadow-sm"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
