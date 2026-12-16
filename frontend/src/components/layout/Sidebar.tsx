"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutGrid,
  Search,
  Users,
  Settings,
  Plug,
  BarChart3,
  Plus,
  Radio,
  AudioWaveform,
  Sparkles,
  Wand2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/theme/ThemeToggle";

interface SidebarProps {
  onOpenNewMeeting?: () => void;
  isOpenMobile?: boolean;
  onCloseMobile?: () => void;
}

export function Sidebar({ onOpenNewMeeting, isOpenMobile = false, onCloseMobile }: SidebarProps) {
  const pathname = usePathname();

  const navItems = [
    {
      label: "My Meetings",
      href: "/",
      icon: LayoutGrid,
      active: pathname === "/" || pathname.startsWith("/meetings"),
      iconColor: "text-violet-500 dark:text-violet-400",
    },
    {
      label: "Global Search",
      href: "/search",
      icon: Search,
      active: pathname === "/search",
      iconColor: "text-cyan-500 dark:text-cyan-400",
    },
  ];

  const comingSoonItems: { label: string; href: string; icon: any; badge?: string; iconColor: string }[] = [
    { label: "Live Notetaker Bot", href: "/bot", icon: Radio, iconColor: "text-rose-500 dark:text-rose-400" },
    { label: "Team Workspace", href: "/team", icon: Users, iconColor: "text-sky-500 dark:text-sky-400" },
    { label: "Integrations", href: "/integrations", icon: Plug, iconColor: "text-emerald-500 dark:text-emerald-400" },
    { label: "Conversation Intel", href: "/analytics", icon: BarChart3, iconColor: "text-amber-500 dark:text-amber-400" },
    { label: "AI Templates", href: "/templates", icon: Wand2, iconColor: "text-fuchsia-500 dark:text-fuchsia-400" },
    { label: "Settings", href: "/settings", icon: Settings, iconColor: "text-indigo-500 dark:text-indigo-400" },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpenMobile && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-40 lg:hidden"
        />
      )}

      <aside
        className={cn(
          "fixed top-0 bottom-0 left-0 z-40 w-64 bg-card/90 backdrop-blur-xl border-r border-border/80 flex flex-col justify-between transition-transform duration-300 ease-in-out lg:translate-x-0",
          isOpenMobile ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div>
          {/* Logo Brand Header */}
          <div className="h-16 flex items-center justify-between px-5 border-b border-border/60">
            <Link href="/" className="flex items-center gap-3 group">
              <div className="relative w-9 h-9 rounded-xl bg-gradient-to-tr from-violet-600 via-fuchsia-500 to-cyan-400 flex items-center justify-center text-white shadow-lg shadow-fuchsia-500/25 ring-1 ring-white/25 group-hover:scale-105 transition-transform">
                <AudioWaveform className="w-4.5 h-4.5" />
              </div>
              <div className="flex flex-col leading-none">
                <span className="font-bold text-lg tracking-tight bg-gradient-to-r from-violet-600 via-fuchsia-500 to-cyan-500 dark:from-white dark:via-fuchsia-300 dark:to-cyan-300 bg-clip-text text-transparent">
                  BriefFlow.ai
                </span>
                <span className="text-[10px] font-semibold tracking-wider uppercase text-cyan-600 dark:text-cyan-400/90 mt-0.5">
                  Voice Intelligence
                </span>
              </div>
            </Link>
          </div>

          {/* Quick Action Button */}
          <div className="p-4">
            <button
              onClick={() => {
                if (onOpenNewMeeting) onOpenNewMeeting();
                if (onCloseMobile) onCloseMobile();
              }}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-violet-600 via-fuchsia-500 to-cyan-500 hover:from-violet-500 hover:via-fuchsia-400 hover:to-cyan-400 text-white font-semibold text-sm shadow-lg shadow-fuchsia-500/25 ring-1 ring-white/20 transition-all hover:-translate-y-0.5 hover:shadow-cyan-500/30 active:scale-[0.98] cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Transcribe Meeting</span>
            </button>
          </div>

          {/* Navigation Links */}
          <div className="px-3 py-1">
            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80 mb-2">
              Workspace
            </p>
            <nav className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onCloseMobile}
                    className={cn(
                      "relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all",
                      item.active
                        ? "bg-gradient-to-r from-violet-500/18 via-fuchsia-500/10 to-cyan-500/5 text-foreground font-semibold shadow-xs ring-1 ring-violet-500/25"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
                    )}
                  >
                    {item.active && (
                      <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-gradient-to-b from-violet-500 via-fuchsia-500 to-cyan-400" />
                    )}
                    <Icon className={cn("w-4 h-4", item.active ? item.iconColor : "text-muted-foreground")} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Coming Soon Features */}
          <div className="px-3 py-3 mt-3 border-t border-border/40">
            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80 mb-2">
              Capabilities
            </p>
            <nav className="space-y-0.5">
              {comingSoonItems.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    onClick={onCloseMobile}
                    className={cn(
                      "flex items-center justify-between px-3 py-2 rounded-xl text-sm transition-colors",
                      isActive
                        ? "bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-300 font-semibold"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={cn("w-4 h-4", item.iconColor)} />
                      <span>{item.label}</span>
                    </div>
                    {item.badge && (
                      <span className="text-[10px] uppercase font-bold tracking-wide px-1.5 py-0.5 rounded-md bg-gradient-to-r from-violet-500/10 to-cyan-500/10 text-violet-600 dark:text-cyan-300 border border-violet-500/15">
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Footer: Engine Badge + User profile & Theme Toggle */}
        <div className="p-3.5 space-y-3 border-t border-border/60">
          <div className="px-3 py-2 rounded-xl bg-gradient-to-r from-emerald-500/12 via-cyan-500/10 to-violet-500/12 border border-emerald-500/20 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.85)] animate-pulse" />
              <span className="text-[11px] font-semibold text-foreground/90">Neural Sync Ready</span>
            </div>
            <Sparkles className="w-3.5 h-3.5 text-cyan-500 dark:text-cyan-400" />
          </div>

          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-violet-600 via-fuchsia-500 to-cyan-400 text-white flex items-center justify-center text-xs font-bold ring-2 ring-violet-500/25 shadow-sm">
                SC
              </div>
              <div className="flex flex-col">
                <span className="text-xs font-semibold text-foreground">Sarah Chen</span>
                <span className="text-[11px] text-muted-foreground">Product Lead</span>
              </div>
            </div>

            <ThemeToggle />
          </div>
        </div>
      </aside>
    </>
  );
}
