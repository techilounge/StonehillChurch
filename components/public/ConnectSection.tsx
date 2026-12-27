import React from "react";
import { siteIcon } from "@/lib/sitePages/icons";
import { itemsOf, SiteLink, str } from "@/components/site-pages/fields";
import type { SiteSection } from "@/lib/sitePages/types";

const COLORS: Record<string, { color: string; bgColor: string }> = {
  red: { color: "text-red-500", bgColor: "bg-red-50" },
  blue: { color: "text-blue-500", bgColor: "bg-blue-50" },
  primary: { color: "text-stonehill-primary", bgColor: "bg-stonehill-primary/10" },
  accent: { color: "text-stonehill-accent", bgColor: "bg-stonehill-accent/10" },
};

export function ConnectSection({ section }: { section: SiteSection }) {
  const heading = str(section, "heading");
  const intro = str(section, "intro");
  const cards = itemsOf(section, "items").map((item) => ({
    title: item.title ?? "",
    description: item.text ?? "",
    href: item.href || "/",
    icon: siteIcon(item.icon),
    ...(COLORS[item.color ?? ""] ?? COLORS.primary),
  }));

  return (
    <section className="py-16 bg-white sm:py-24 border-t border-slate-200 overflow-hidden">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {(heading || intro) && (
          <div className="text-center max-w-2xl mx-auto mb-12">
            {heading && (
              <h2 className="text-3xl font-bold tracking-tight text-stonehill-primary sm:text-4xl">
                {heading}
              </h2>
            )}
            {intro && <p className="mt-4 text-lg text-slate-900/80">{intro}</p>}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {cards.map((card) => (
            <SiteLink
              key={card.title}
              href={card.href}
              className="group relative flex flex-col p-6 bg-white border border-slate-200 rounded-2xl shadow-xs hover:shadow-md transition-all duration-300 motion-safe:hover:-translate-y-1 hover:border-stonehill-accent overflow-hidden focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-stonehill-accent focus-visible:ring-offset-2"
            >
              <div className={`inline-flex items-center justify-center p-3 rounded-xl mb-4 w-12 h-12 ${card.bgColor} ${card.color} motion-safe:transition-transform motion-safe:group-hover:scale-110`}>
                <card.icon className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-2 group-hover:text-stonehill-primary transition-colors">
                {card.title}
              </h3>
              <p className="text-slate-900/70">
                {card.description}
              </p>
            </SiteLink>
          ))}
        </div>
      </div>
    </section>
  );
}
