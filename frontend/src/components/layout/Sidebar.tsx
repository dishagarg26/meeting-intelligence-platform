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
    { label: "My Meetings", href: "/", icon: LayoutGrid, active: pathname === "/" || pathname.startsWith("/meetings") },
    { label: "Global Search", href: "/search", icon: Search, active: pathname === "/search" },
  ];

  const comingSoonItems = [
    { label: "Live Notetaker Bot", href: "/settings?tab=bot", icon: Radio, badge: "Soon" },
    { label: "Team Workspace", href: "/settings?tab=team", icon: Users, badge: "Soon" },
    { label: "Integrations", href: "/integrations", icon: Plug, badge: "Soon" },
    { label: "Conversation Intel", href: "/settings?tab=analytics", icon: BarChart3, badge: "Soon" },
    { label: "Settings", href: "/settings", icon: Settings },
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
              <div className="relative w-9 h-9 rounded-xl bg-gradient-to-tr from-brand-600 via-violet-500 to-fuchsia-500 flex items-center justify-center text-white shadow-lg shadow-brand-500/30 ring-1 ring-white/25 group-hover:scale-105 transition-transform">
                <AudioWaveform className="w-4.5 h-4.5" />
              </div>
              <div className="flex flex-col leading-none">
                <span className="font-bold text-lg tracking-tight bg-gradient-to-r from-slate-900 via-brand-700 to-brand-500 dark:from-white dark:via-brand-200 dark:to-brand-400 bg-clip-text text-transparent">
                  BriefFlow.ai
                </span>
                <span className="text-[10px] font-medium tracking-wider uppercase text-muted-foreground mt-0.5">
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
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-brand-600 via-brand-500 to-violet-500 hover:from-brand-500 hover:to-violet-400 text-white font-semibold text-sm shadow-lg shadow-brand-500/25 ring-1 ring-white/15 transition-all hover:-translate-y-0.5 hover:shadow-brand-500/40 active:scale-[0.98] cursor-pointer"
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
                        ? "bg-gradient-to-r from-brand-500/15 via-brand-500/5 to-transparent text-brand-700 dark:text-brand-200 font-semibold shadow-xs ring-1 ring-brand-500/20"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
                    )}
                  >
                    {item.active && (
                      <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-brand-500" />
                    )}
                    <Icon className={cn("w-4 h-4", item.active ? "text-brand-600 dark:text-brand-400" : "text-muted-foreground")} />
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
                      <Icon className="w-4 h-4 text-muted-foreground/75" />
                      <span>{item.label}</span>
                    </div>
                    {item.badge && (
                      <span className="text-[10px] uppercase font-bold tracking-wide px-1.5 py-0.5 rounded-md bg-muted/80 text-muted-foreground">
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
          <div className="px-3 py-2 rounded-xl bg-gradient-to-r from-brand-500/10 via-violet-500/5 to-sky-500/10 border border-brand-500/15 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.7)] animate-pulse" />
              <span className="text-[11px] font-semibold text-foreground/90">Neural Sync Ready</span>
            </div>
            <Sparkles className="w-3.5 h-3.5 text-brand-500" />
          </div>

          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-brand-600 to-violet-400 text-white flex items-center justify-center text-xs font-bold ring-2 ring-brand-500/20 shadow-sm">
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
