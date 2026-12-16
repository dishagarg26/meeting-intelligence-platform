"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Menu, Search, Plus, AudioWaveform } from "lucide-react";

import { ThemeToggle } from "@/components/theme/ThemeToggle";

interface NavbarProps {
  onOpenMobileMenu: () => void;
  onOpenNewMeeting?: () => void;
}

export function Navbar({ onOpenMobileMenu, onOpenNewMeeting }: NavbarProps) {
  const router = useRouter();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        router.push("/search");
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [router]);

  return (
    <header className="sticky top-0 z-30 h-16 bg-background/75 backdrop-blur-xl border-b border-border/70 flex items-center justify-between px-4 sm:px-8">
      {/* Mobile Toggle & Brand */}
      <div className="flex items-center gap-3 lg:hidden">
        <button
          onClick={onOpenMobileMenu}
          className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>
        <Link href="/" className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-brand-600 to-violet-500 flex items-center justify-center text-white shadow-sm">
            <AudioWaveform className="w-3.5 h-3.5" />
          </div>
          <span className="font-bold text-sm tracking-tight text-foreground">BriefFlow.ai</span>
        </Link>
      </div>

      {/* Desktop Search Shortcut Trigger */}
      <div className="hidden sm:flex items-center gap-2">
        <Link
          href="/search"
          className="group flex items-center gap-2.5 px-3.5 py-2 rounded-xl border border-border/80 bg-card/70 hover:bg-card text-xs text-muted-foreground transition-all hover:border-brand-500/40 hover:shadow-sm w-72"
        >
          <Search className="w-3.5 h-3.5 text-muted-foreground group-hover:text-brand-500 transition-colors" />
          <span>Search meetings, transcripts...</span>
          <kbd className="ml-auto pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded-md border border-border bg-muted/60 px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
            ⌘K
          </kbd>
        </Link>
      </div>

      {/* Action CTA & Theme Toggle */}
      <div className="flex items-center gap-2 sm:gap-3">
        <ThemeToggle />

        <button
          onClick={onOpenNewMeeting}
          className="flex items-center gap-1.5 py-2 px-3.5 rounded-xl bg-gradient-to-r from-brand-600 to-violet-500 hover:from-brand-500 hover:to-violet-400 text-white font-semibold text-xs shadow-md shadow-brand-500/20 transition-all hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
          <span>New Meeting</span>
        </button>

        <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-brand-600 to-violet-400 text-white flex items-center justify-center text-xs font-bold ring-2 ring-brand-500/20 shadow-sm">
          SC
        </div>
      </div>
    </header>
  );
}
