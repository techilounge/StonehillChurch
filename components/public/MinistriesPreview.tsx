import React from "react";
import { buttonVariants } from "@/lib/buttonVariants";
import { cn } from "@/lib/utils";
import { MinistryCard } from "./MinistryCard";
import type { Serialized } from "@/lib/data/homepage";
import type { Ministry } from "@/types/content";
import type { SiteSection } from "@/lib/sitePages/types";
import { linkOf, SiteLink, str } from "@/components/site-pages/fields";

interface MinistriesPreviewProps {
  ministries: Serialized<Ministry>[];
  section: SiteSection;
}

export function MinistriesPreview({ ministries, section }: MinistriesPreviewProps) {
  const heading = str(section, "heading");
  const viewAll = linkOf(section, "viewAll");
  const emptyButton = linkOf(section, "emptyButton");
  if (!ministries || ministries.length === 0) {
    return (
      <section className="py-16 bg-white sm:py-24 overflow-hidden">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold tracking-tight text-stonehill-primary sm:text-4xl mb-4">
            {heading}
          </h2>
          <p className="text-lg text-slate-900/80 mb-8 max-w-2xl mx-auto">
            {str(section, "emptyText")}
          </p>
          {emptyButton.label && emptyButton.href && (
            <SiteLink href={emptyButton.href} className={cn(buttonVariants({ size: "lg" }))}>
              {emptyButton.label}
            </SiteLink>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="py-16 bg-white sm:py-24 overflow-hidden">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-4">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-bold tracking-tight text-stonehill-primary sm:text-4xl mb-4">
              {heading}
            </h2>
            <p className="text-lg text-slate-900/80">
              {str(section, "text")}
            </p>
          </div>
          {viewAll.label && viewAll.href && (
            <SiteLink
              href={viewAll.href}
              className={cn(buttonVariants({ variant: "outline" }), "hidden md:inline-flex whitespace-nowrap")}
            >
              {viewAll.label}
            </SiteLink>
          )}
        </div>
        
        <div className={cn(
          "grid grid-cols-1 md:grid-cols-2 gap-6",
          ministries.length === 3 ? "lg:grid-cols-3" : "lg:grid-cols-4"
        )}>
          {ministries.map((ministry) => (
            <MinistryCard key={ministry.id} ministry={ministry} />
          ))}
        </div>
        
        {viewAll.label && viewAll.href && (
          <div className="mt-10 md:hidden flex justify-center">
            <SiteLink href={viewAll.href} className={cn(buttonVariants({ variant: "outline", size: "lg" }), "w-full")}>
              {viewAll.label}
            </SiteLink>
          </div>
        )}
      </div>
    </section>
  );
}
