import React from "react";
import Link from "@/components/i18n/LocaleLink";
import { ChevronRight, Home } from "lucide-react";
import { cn } from "@/lib/utils";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface BreadcrumbsProps {
  items: BreadcrumbItem[];
  className?: string;
}

export function Breadcrumbs({ items, className }: BreadcrumbsProps) {
  return (
    <nav aria-label="Breadcrumb" className={cn("flex items-center text-sm text-slate-500", className)}>
      <ol className="flex items-center space-x-2">
        <li>
          <Link href="/" className="hover:text-stonehill-primary transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-stonehill-accent rounded-xs">
            <span className="sr-only">Home</span>
            <Home className="h-4 w-4" />
          </Link>
        </li>
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          return (
            <li key={item.label} className="flex items-center space-x-2">
              <ChevronRight className="h-4 w-4 shrink-0" />
              {isLast || !item.href ? (
                <span className="font-medium text-slate-900" aria-current="page">
                  {item.label}
                </span>
              ) : (
                <Link href={item.href} className="hover:text-stonehill-primary transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-stonehill-accent rounded-xs">
                  {item.label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
