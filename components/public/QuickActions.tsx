"use client";

import React from "react";
import Link from "@/components/i18n/LocaleLink";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { useLiveStatus } from "@/components/public/LiveStatusProvider";
import { siteIcon } from "@/lib/sitePages/icons";
import { itemsOf, str } from "@/components/site-pages/fields";
import type { SiteSection } from "@/lib/sitePages/types";
import { useMessages } from "@/components/i18n/useMessages";
import { fill } from "@/lib/i18n/format";

const DEFAULT_CARD_CLASS =
  "group relative flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center shadow-xs transition-all duration-300 motion-safe:hover:-translate-y-1 hover:border-stonehill-accent hover:bg-white hover:shadow-md focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-stonehill-accent focus-visible:ring-offset-2";

const LIVE_CARD_CLASS =
  "group relative flex flex-col items-center justify-center rounded-2xl border border-red-700 bg-linear-to-br from-red-600 to-red-700 p-6 text-center shadow-md shadow-red-500/30 transition-all duration-300 motion-safe:hover:-translate-y-1 hover:shadow-lg hover:shadow-red-500/40 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-red-300 focus-visible:ring-offset-2 motion-safe:animate-pulse-glow";

export interface QuickActionsProps {
  isLive?: boolean;
  section: SiteSection;
}

export function QuickActions({ section }: QuickActionsProps) {
  const { isLive } = useLiveStatus();
  const t = useMessages();
  // The card linking to the livestream turns red while the church is live.
  const actions = itemsOf(section, "items").map((item) => ({
    title: item.title ?? "",
    href: item.href || "/",
    icon: siteIcon(item.icon),
    description: item.description ?? "",
  }));
  return (
    <section className="py-12 bg-white sm:py-16 overflow-hidden">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeader title={str(section, "heading")} eyebrow={str(section, "eyebrow") || undefined} />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6 mt-8">
          {actions.map((action) => {
            const showLive = isLive && action.href === "/live";
            return (
              <Link
                key={action.title}
                href={action.href}
                aria-label={
                  showLive
                    ? fill(t.live.activeLabel, { label: action.title })
                    : undefined
                }
                className={showLive ? LIVE_CARD_CLASS : DEFAULT_CARD_CLASS}
              >
                {showLive && <LiveBadge />}
                <div
                  className={
                    showLive
                      ? "mb-4 rounded-full bg-white/20 p-3 text-white transition-colors"
                      : "mb-4 rounded-full bg-stonehill-primary/10 p-3 text-stonehill-primary transition-colors group-hover:bg-stonehill-accent/20 group-hover:text-stonehill-accent"
                  }
                >
                  <action.icon className="h-6 w-6" aria-hidden="true" />
                </div>
                <h3
                  className={
                    showLive
                      ? "text-sm font-semibold text-white sm:text-base"
                      : "text-sm font-semibold text-slate-900 sm:text-base"
                  }
                >
                  {action.title}
                </h3>
                <p
                  className={
                    showLive
                      ? "mt-1 hidden text-xs text-white/90 sm:block"
                      : "mt-1 hidden text-xs text-slate-900/70 sm:block"
                  }
                >
                  {showLive ? t.live.streamingNow : action.description}
                </p>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function LiveBadge() {
  const t = useMessages();
  return (
    <span
      role="status"
      aria-label={t.live.activeStatus}
      className="absolute top-2 right-2 inline-flex items-center gap-1.5 rounded-full bg-red-900/90 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow-xs ring-1 ring-white/30"
    >
      <span className="relative inline-flex h-2 w-2">
        <span
          aria-hidden="true"
          className="absolute inline-flex h-full w-full rounded-full bg-white opacity-75 motion-safe:animate-ping"
        />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-white" />
      </span>
      {t.live.badge}
    </span>
  );
}
