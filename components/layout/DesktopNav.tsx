"use client";

import * as React from "react";
import Link, { useLocalizedHref } from "@/components/i18n/LocaleLink";
import { usePathname } from "next/navigation";
import { stripLocale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";
import { ChevronDown } from "lucide-react";
import { NewTabCue } from "./NewTabCue";
import { useMessages } from "@/components/i18n/useMessages";
import { fill } from "@/lib/i18n/format";

export interface NavItem {
  href: string;
  label: string;
  openInNewTab?: boolean;
  subItems?: NavItem[];
}

export interface DesktopNavProps {
  items: NavItem[];
  className?: string;
}

const topLinkClass =
  "rounded-xs px-1 py-2 transition-colors hover:text-stonehill-dark focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-stonehill-accent focus-visible:ring-offset-2";
const subLinkClass =
  "block px-4 py-2 text-sm transition-colors focus-visible:outline-hidden focus-visible:bg-slate-50 focus-visible:text-stonehill-primary focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-stonehill-accent";

function NavLink({
  item,
  className,
  current,
  onClick,
}: {
  item: NavItem;
  className: string;
  current: boolean;
  onClick?: () => void;
}) {
  const localize = useLocalizedHref();
  const t = useMessages();
  if (item.openInNewTab) {
    return (
      <a href={localize(item.href)} target="_blank" rel="noopener noreferrer" className={className} onClick={onClick}>
        {item.label}
        <NewTabCue label={t.common.opensInNewTab} />
      </a>
    );
  }
  return (
    <Link href={item.href} aria-current={current ? "page" : undefined} className={className} onClick={onClick}>
      {item.label}
    </Link>
  );
}

/**
 * Desktop header navigation. Items with sub-pages follow the WAI-ARIA
 * "disclosure navigation with top-level links" pattern: the label stays a
 * link to its own page, and a separate chevron button shows the sub-pages.
 * Pointer users can still open a submenu by hovering. Keyboard users:
 * Enter/Space toggle it; Arrow Down/Up open it and focus the first/last item;
 * inside, Arrow Up/Down move (wrapping), Home/End jump; Escape closes it and
 * returns focus to the button; tabbing away closes it. A closed submenu is
 * skipped by Tab.
 */
export function DesktopNav({ items, className }: DesktopNavProps) {
  // Compare without the language prefix: /es/events is the Events page too.
  const pathname = stripLocale(usePathname() ?? "/");
  const t = useMessages();
  const baseId = React.useId();
  const [openIndex, setOpenIndex] = React.useState<number | null>(null);
  // Which item to focus once a submenu has become visible (hidden items
  // cannot take focus, so this waits for the render that shows them).
  const [pendingFocus, setPendingFocus] = React.useState<{ index: number; item: "first" | "last" } | null>(null);
  const buttonRefs = React.useRef<(HTMLButtonElement | null)[]>([]);
  const menuRefs = React.useRef<(HTMLUListElement | null)[]>([]);

  React.useEffect(() => {
    if (!pendingFocus) return;
    const links = menuRefs.current[pendingFocus.index]?.querySelectorAll<HTMLElement>("a");
    if (links && links.length > 0) {
      (pendingFocus.item === "first" ? links[0] : links[links.length - 1]).focus();
    }
  }, [pendingFocus]);

  const openMenu = (index: number, focus?: "first" | "last") => {
    setOpenIndex(index);
    setPendingFocus(focus ? { index, item: focus } : null);
  };
  const closeMenu = (index: number, returnFocus: boolean) => {
    setOpenIndex((current) => (current === index ? null : current));
    setPendingFocus(null);
    if (returnFocus) buttonRefs.current[index]?.focus();
  };

  const onButtonKeyDown = (index: number) => (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      openMenu(index, "first");
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      openMenu(index, "last");
    } else if (event.key === "Escape" && openIndex === index) {
      event.preventDefault();
      closeMenu(index, true);
    }
  };

  const onMenuKeyDown = (index: number) => (event: React.KeyboardEvent<HTMLUListElement>) => {
    const links = Array.from(event.currentTarget.querySelectorAll<HTMLElement>("a"));
    const at = links.indexOf(document.activeElement as HTMLElement);
    let next: number | null = null;
    if (event.key === "ArrowDown") next = (at + 1) % links.length;
    else if (event.key === "ArrowUp") next = (at - 1 + links.length) % links.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = links.length - 1;
    else if (event.key === "Escape") {
      event.preventDefault();
      closeMenu(index, true);
      return;
    }
    if (next !== null && links.length > 0) {
      event.preventDefault();
      links[next].focus();
    }
  };

  // Close when focus moves outside this item (Tab away, or a click elsewhere).
  const onItemBlur = (index: number) => (event: React.FocusEvent<HTMLLIElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) closeMenu(index, false);
  };

  return (
    <nav aria-label={t.common.mainNav} className={cn("hidden lg:flex items-center text-sm font-medium", className)}>
      <ul className="flex items-center gap-x-6">
        {items.map((item, index) => {
          const isActive = pathname === item.href || !!item.subItems?.some((sub) => pathname === sub.href);
          const topClass = cn(topLinkClass, isActive ? "text-stonehill-primary font-bold" : "text-slate-900");

          if (!item.subItems || item.subItems.length === 0) {
            return (
              <li key={`${index}-${item.href}`} className="flex items-center">
                <NavLink item={item} className={topClass} current={pathname === item.href} />
              </li>
            );
          }

          const isOpen = openIndex === index;
          const menuId = `${baseId}-menu-${index}`;
          return (
            <li key={`${index}-${item.href}`} className="relative group flex items-center" onBlur={onItemBlur(index)}>
              <NavLink item={item} className={topClass} current={pathname === item.href} />
              <button
                ref={(el) => {
                  buttonRefs.current[index] = el;
                }}
                type="button"
                aria-expanded={isOpen}
                aria-controls={menuId}
                aria-label={fill(t.common.submenu, { label: item.label })}
                onClick={() => (isOpen ? closeMenu(index, false) : openMenu(index))}
                onKeyDown={onButtonKeyDown(index)}
                className="ml-0.5 rounded-xs p-1 text-slate-500 transition-colors hover:text-stonehill-dark group-hover:text-stonehill-dark focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-stonehill-accent focus-visible:ring-offset-2"
              >
                <ChevronDown
                  className={cn("h-4 w-4 transition-transform motion-reduce:transition-none", isOpen && "rotate-180")}
                  aria-hidden="true"
                />
              </button>

              <div
                className={cn(
                  // Only opacity fades: a transitioned `visibility` stays hidden
                  // for the first frame, which would make focus() on open fail.
                  "absolute top-full left-0 w-48 pt-2 transition-opacity z-50",
                  isOpen ? "visible opacity-100" : "invisible opacity-0 group-hover:visible group-hover:opacity-100",
                )}
              >
                <ul
                  id={menuId}
                  ref={(el) => {
                    menuRefs.current[index] = el;
                  }}
                  aria-label={item.label}
                  onKeyDown={onMenuKeyDown(index)}
                  className="bg-white border border-slate-200 shadow-lg rounded-md overflow-hidden flex flex-col py-1"
                >
                  {item.subItems.map((subItem, subIndex) => (
                    <li key={`${subIndex}-${subItem.href}`}>
                      <NavLink
                        item={subItem}
                        current={pathname === subItem.href}
                        onClick={() => closeMenu(index, false)}
                        className={cn(
                          subLinkClass,
                          pathname === subItem.href
                            ? "bg-slate-50 text-stonehill-primary font-bold"
                            : "text-slate-700 hover:bg-slate-50 hover:text-stonehill-primary",
                        )}
                      />
                    </li>
                  ))}
                </ul>
              </div>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
