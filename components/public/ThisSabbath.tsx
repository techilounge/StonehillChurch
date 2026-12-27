import React from "react";
import { Clock } from "lucide-react";
import { getServiceTime, isServiceTimeKey } from "@/lib/siteInfo";
import { siteIcon } from "@/lib/sitePages/icons";
import { itemsOf, str } from "@/components/site-pages/fields";
import type { SiteSection } from "@/lib/sitePages/types";

interface ThisSabbathProps {
  settings?: Record<string, string | undefined>;
  section: SiteSection;
}

export function ThisSabbath({ settings = {}, section }: ThisSabbathProps) {
  const heading = str(section, "heading");
  const intro = str(section, "intro");
  const cards = itemsOf(section, "items");

  return (
    <section className="py-16 bg-white sm:py-24 border-y border-slate-200 overflow-hidden">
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

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {cards.map((card, index) => {
            const Icon = siteIcon(card.icon);
            const time = isServiceTimeKey(card.time) ? getServiceTime(settings, card.time) : "";
            if (card.highlight === "yes") {
              return (
                <div key={index} className="flex flex-col items-center text-center p-6 bg-stonehill-primary text-white rounded-2xl shadow-md relative overflow-hidden transition-all duration-500 ease-out motion-safe:hover:-translate-y-1.5 hover:shadow-2xl group">
                  <div className="absolute top-0 right-0 p-4 opacity-10 transition-transform duration-700 ease-out group-hover:scale-110 group-hover:opacity-20">
                    <Icon className="w-24 h-24" />
                  </div>
                  <div className="mb-4 bg-white/20 p-4 rounded-full text-white relative z-10 transition-transform duration-500 group-hover:scale-110">
                    <Icon className="w-8 h-8" />
                  </div>
                  <h3 className="text-xl font-bold mb-2 relative z-10">{card.title}</h3>
                  {time && (
                    <div className="flex items-center text-stonehill-accent font-medium mb-3 relative z-10">
                      <Clock className="w-5 h-5 mr-2" />
                      <span>{time}</span>
                    </div>
                  )}
                  <p className="text-white/90 relative z-10">{card.text}</p>
                </div>
              );
            }
            return (
              <div key={index} className="flex flex-col items-center text-center p-6 bg-slate-50 rounded-2xl border border-slate-200 transition-all duration-500 ease-out motion-safe:hover:-translate-y-1.5 hover:shadow-xl hover:border-slate-300 group">
                <div className="mb-4 bg-stonehill-primary/10 p-4 rounded-full text-stonehill-primary transition-transform duration-500 group-hover:scale-110">
                  <Icon className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-2">{card.title}</h3>
                {time && (
                  <div className="flex items-center text-stonehill-accent font-medium mb-3">
                    <Clock className="w-5 h-5 mr-2" />
                    <span>{time}</span>
                  </div>
                )}
                <p className="text-slate-900/80">{card.text}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
