import React from "react";
import Link from "@/components/i18n/LocaleLink";
import { ArrowLeft, Calendar, CalendarDays, Download, ExternalLink, FileText, HeartHandshake, Megaphone, PlayCircle, Users, type LucideIcon } from "lucide-react";
import { EventCard } from "@/components/public/EventCard";
import { MinistryCard } from "@/components/public/MinistryCard";
import { SermonCard } from "@/components/public/SermonCard";
import { AnnouncementCard } from "@/components/public/AnnouncementCard";
import { LeaderCard } from "@/components/public/LeaderCard";
import { CHURCH_TIME_ZONE } from "@/lib/utils";
import { getLocale } from "@/lib/i18n/server";
import { intlLocale } from "@/lib/i18n/format";
import type { SiteSection } from "@/lib/sitePages/types";
import type { Resource } from "@/types/content";
import type { Serialized } from "@/lib/data/utils";
import { buttonClass, buttonsOf, linkOf, SiteLink, str } from "./fields";

/**
 * The list sections of index pages. The items come from their own part of
 * the CMS; the record controls the headings, labels and empty-state wording.
 */

/** Empty-state buttons (default size). An empty link uses `fallbackHref`. */
function EmptyButtons({ section, fallbackHref, wrap }: { section: SiteSection; fallbackHref?: string; wrap?: string }) {
  const buttons = buttonsOf(section, "emptyButtons");
  if (buttons.length === 0) return null;
  const links = buttons.map((b, i) => {
    const href = b.href || fallbackHref || "/";
    return (
      <SiteLink key={i} href={href} className={buttonClass(b.style, undefined)}>
        {b.label}
      </SiteLink>
    );
  });
  return wrap ? <div className={wrap}>{links}</div> : <>{links}</>;
}

/** The empty-state card shared by most index pages. */
function EmptyCard({ section, icon: Icon, fallbackHref, buttonsWrap }: { section: SiteSection; icon: LucideIcon; fallbackHref?: string; buttonsWrap?: string }) {
  return (
    <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 shadow-xs max-w-3xl mx-auto">
      <div className="w-16 h-16 bg-stonehill-primary/10 text-stonehill-primary rounded-full flex items-center justify-center mx-auto mb-6">
        <Icon className="w-8 h-8" />
      </div>
      <h2 className="text-2xl font-bold tracking-tight mb-4 text-slate-900">{str(section, "emptyHeading")}</h2>
      <p className="text-lg text-slate-900/80 leading-relaxed mb-8">{str(section, "emptyText")}</p>
      <EmptyButtons section={section} fallbackHref={fallbackHref} wrap={buttonsWrap} />
    </div>
  );
}

type Item = { id: string } & Record<string, unknown>;

export function EventsList<T extends Item>({ section, events }: { section: SiteSection; events: T[] }) {
  return (
    <section className="py-16 md:py-24 overflow-hidden">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {events.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
            {events.map((event) => (
              <EventCard key={event.id} event={event as never} />
            ))}
          </div>
        ) : (
          <EmptyCard section={section} icon={CalendarDays} />
        )}
      </div>
    </section>
  );
}

export function CalendarList<T extends Item>({ section, events }: { section: SiteSection; events: T[] }) {
  return (
    <section className="py-16 md:py-24 overflow-hidden">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {events.length > 0 ? (
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {events.map((event) => (
              <EventCard key={event.id} event={event as never} />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-3xl shadow-xs border border-slate-200 max-w-4xl mx-auto overflow-hidden">
            <div className="aspect-4/3 md:aspect-21/9 w-full bg-slate-50 flex flex-col items-center justify-center p-8 text-center border-b border-slate-200">
              <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center mb-6 shadow-xs border border-slate-200">
                <Calendar className="w-10 h-10 text-stonehill-primary" />
              </div>
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 mb-3">{str(section, "emptyHeading")}</h2>
              <p className="text-slate-900/80 text-lg max-w-lg mx-auto">{str(section, "emptyText")}</p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export function MinistriesList<T extends Item>({ section, ministries }: { section: SiteSection; ministries: T[] }) {
  return (
    <section className="py-16 md:py-24 overflow-hidden">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {ministries.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
            {ministries.map((ministry) => (
              <MinistryCard key={ministry.id} ministry={ministry as never} />
            ))}
          </div>
        ) : (
          <EmptyCard section={section} icon={HeartHandshake} />
        )}
      </div>
    </section>
  );
}

export async function SermonsList<T extends Item>({ section, sermons, channelUrl }: { section: SiteSection; sermons: T[]; channelUrl: string }) {
  const locale = await getLocale();
  return (
    <section className="py-16 md:py-24 overflow-hidden">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {sermons.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
            {sermons.map((sermon) => (
              <SermonCard key={sermon.id} sermon={sermon as never} locale={locale} />
            ))}
          </div>
        ) : (
          <EmptyCard section={section} icon={PlayCircle} fallbackHref={channelUrl} />
        )}
      </div>
    </section>
  );
}

export function AnnouncementsList<T extends Item>({ section, announcements }: { section: SiteSection; announcements: T[] }) {
  return (
    <section className="overflow-hidden py-16 md:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {announcements.length > 0 ? (
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
            {announcements.map((announcement) => (
              <AnnouncementCard key={announcement.id} announcement={announcement as never} />
            ))}
          </div>
        ) : (
          <div className="mx-auto max-w-3xl rounded-3xl border border-slate-200 bg-white p-12 text-center shadow-xs">
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-stonehill-primary/10 text-stonehill-primary">
              <Megaphone className="h-8 w-8" aria-hidden="true" />
            </div>
            <h2 className="mb-4 text-2xl font-bold tracking-tight text-slate-900">{str(section, "emptyHeading")}</h2>
            <p className="mb-8 text-lg leading-relaxed text-slate-900/80">{str(section, "emptyText")}</p>
            <EmptyButtons section={section} wrap="flex flex-col items-center justify-center gap-4 sm:flex-row" />
          </div>
        )}
      </div>
    </section>
  );
}

type LeaderGroup<T> = { id: string; name: string; leaders: T[] };

export function LeadersList<T extends Item>({ section, groups, hasLeaders }: { section: SiteSection; groups: LeaderGroup<T>[]; hasLeaders: boolean }) {
  return (
    <section className="py-16 md:py-24 bg-white overflow-hidden">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {hasLeaders ? (
          <div className="space-y-16">
            {groups.map((group) => (
              <div key={group.id}>
                <h2 className="font-display text-3xl font-bold tracking-tight text-stonehill-primary mb-8">
                  {group.id === "__uncategorized__" ? str(section, "groupFallback") || group.name : group.name}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                  {group.leaders.map((leader) => (
                    <LeaderCard key={leader.id} leader={leader as never} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-slate-50 rounded-3xl p-12 text-center border border-slate-200 shadow-xs max-w-3xl mx-auto">
            <div className="w-16 h-16 bg-stonehill-primary/10 text-stonehill-primary rounded-full flex items-center justify-center mx-auto mb-6">
              <Users className="w-8 h-8" />
            </div>
            <h2 className="text-2xl font-bold tracking-tight mb-4 text-slate-900">{str(section, "emptyHeading")}</h2>
            <p className="text-lg text-slate-900/80 leading-relaxed mb-8">{str(section, "emptyText")}</p>
            <EmptyButtons section={section} />
          </div>
        )}
      </div>
    </section>
  );
}

type ResourceItem = Serialized<Resource>;

export function ResourcesList({ section, resources, overlap }: { section: SiteSection; resources: ResourceItem[]; overlap: boolean }) {
  const back = linkOf(section, "backLink");
  const grouped = resources.reduce((acc, resource) => {
    const cat = resource.category || "other";
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(resource);
    return acc;
  }, {} as Record<string, ResourceItem[]>);
  const categories = Object.keys(grouped).sort();
  const downloadLabel = str(section, "downloadLabel");
  const openLabel = str(section, "openLabel");

  return (
    <section className={overlap ? "py-16 md:py-24 overflow-hidden -mt-16 md:-mt-24 relative z-20" : "py-16 md:py-24 overflow-hidden"}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">

        {/* Back Link */}
        {back.label && back.href && (
          <div className="mb-6 pt-6">
            <Link
              href={back.href}
              className="inline-flex items-center gap-2 text-slate-900/60 hover:text-stonehill-accent font-medium transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              {back.label}
            </Link>
          </div>
        )}
        {resources.length > 0 ? (
          <div className="space-y-16">
            {categories.map((category) => (
              <div key={category}>
                <h2 className="text-2xl font-bold tracking-tight mb-8 text-stonehill-primary capitalize border-b border-slate-200 pb-4">
                  {category.replace("_", " ")}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {grouped[category].map((resource) => (
                    <div key={resource.id} className="bg-white rounded-2xl p-8 shadow-xs border border-slate-200 flex flex-col h-full hover:shadow-md hover:-translate-y-1 transition-all duration-300">
                      <div className="flex items-start gap-4 mb-6">
                        <div className="bg-stonehill-primary/10 p-3 rounded-full text-stonehill-primary shrink-0">
                          <FileText className="w-6 h-6" />
                        </div>
                        <div>
                          <h3 className="font-bold tracking-tight text-slate-900 text-xl leading-tight mb-2">{resource.title}</h3>
                          <p className="text-sm text-slate-900/80 line-clamp-2">{resource.description}</p>
                        </div>
                      </div>

                      <div className="mt-auto pt-4 flex gap-3">
                        {resource.fileUrl && (
                          <a
                            href={resource.fileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex-1 flex items-center justify-center gap-2 bg-slate-50 hover:bg-stonehill-accent/20 text-slate-900 py-2.5 px-4 rounded-xl text-sm font-medium transition-colors"
                          >
                            <Download className="w-4 h-4" />
                            {downloadLabel}
                          </a>
                        )}
                        {resource.externalUrl && (
                          <a
                            href={resource.externalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex-1 flex items-center justify-center gap-2 bg-slate-50 hover:bg-stonehill-accent/20 text-slate-900 py-2.5 px-4 rounded-xl text-sm font-medium transition-colors"
                          >
                            <ExternalLink className="w-4 h-4" />
                            {openLabel}
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyCard section={section} icon={FileText} />
        )}
      </div>
    </section>
  );
}

export async function BulletinsList({ section, bulletins }: { section: SiteSection; bulletins: ResourceItem[] }) {
  const locale = await getLocale();
  const heading = str(section, "heading");
  const downloadLabel = str(section, "downloadLabel");
  const openLabel = str(section, "openLabel");
  const addedLabel = str(section, "addedLabel");
  return (
    <section className="py-16 md:py-24 overflow-hidden">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        {bulletins.length > 0 ? (
          <div className="bg-white rounded-3xl shadow-xs border border-slate-200 p-8 md:p-10">
            {heading && <h2 className="text-2xl font-bold tracking-tight mb-8 text-stonehill-primary border-b border-slate-200 pb-4">{heading}</h2>}

            <div className="space-y-6">
              {bulletins.map((bulletin) => (
                <div key={bulletin.id} className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-6 bg-slate-50 rounded-2xl border border-slate-200 hover:shadow-md hover:-translate-y-0.5 transition-all duration-300">
                  <div className="flex items-start gap-4 mb-4 sm:mb-0">
                    <div className="bg-white p-3 rounded-full text-stonehill-primary ring-1 ring-slate-200 shadow-xs shrink-0">
                      <FileText className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="font-bold tracking-tight text-slate-900 text-xl mb-1">{bulletin.title}</h3>
                      {bulletin.description && <p className="text-sm text-slate-900/80 mb-2">{bulletin.description}</p>}
                      {bulletin.createdAt && (
                        <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">
                          {addedLabel} {new Date(bulletin.createdAt).toLocaleDateString(intlLocale(locale), { timeZone: CHURCH_TIME_ZONE })}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex gap-3 w-full sm:w-auto">
                    {bulletin.fileUrl && (
                      <a
                        href={bulletin.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-white border border-slate-200 hover:bg-stonehill-accent/20 text-slate-900 py-2.5 px-4 rounded-xl text-sm font-semibold transition-colors shadow-xs"
                      >
                        <Download className="w-4 h-4" />
                        {downloadLabel}
                      </a>
                    )}
                    {bulletin.externalUrl && (
                      <a
                        href={bulletin.externalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-white border border-slate-200 hover:bg-stonehill-accent/20 text-slate-900 py-2.5 px-4 rounded-xl text-sm font-semibold transition-colors shadow-xs"
                      >
                        <ExternalLink className="w-4 h-4" />
                        {openLabel}
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="text-center py-16 bg-white rounded-3xl shadow-xs border border-slate-200 px-4">
            <div className="w-20 h-20 bg-stonehill-primary/10 text-stonehill-primary rounded-full flex items-center justify-center mx-auto mb-6">
              <FileText className="w-10 h-10" />
            </div>
            <h3 className="text-2xl font-bold tracking-tight text-slate-900 mb-3">{str(section, "emptyHeading")}</h3>
            <p className="text-slate-900/80 text-lg max-w-md mx-auto">{str(section, "emptyText")}</p>
          </div>
        )}
      </div>
    </section>
  );
}
