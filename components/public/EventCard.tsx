import React from "react";
import Image from "next/image";
import Link from "@/components/i18n/LocaleLink";
import { Serialized } from "@/lib/data/utils";
import { ChurchEvent } from "@/types/content";
import { Calendar, MapPin, Clock } from "lucide-react";
import { Card, CardContent } from "@/components/shared/Card";
import { eventDateBadge, formatEventDate, formatEventTime } from "@/lib/eventTime";
import { getLocale } from "@/lib/i18n/server";
import { resolveImageDisplay } from "@/lib/mediaHandling";
import { getCachedSiteSettings } from "@/lib/data/siteSettings";

/** The church logo from Settings, shown on events that have no picture. */
async function churchLogoUrl(): Promise<string | null> {
  try {
    const value = (await getCachedSiteSettings())?.["general.logo_url"];
    return typeof value === "string" && value.trim() ? value.trim() : null;
  } catch {
    return null;
  }
}

interface EventCardProps {
  event: Serialized<ChurchEvent>;
}

const knownBrokenEventImagePaths = new Set([
  "https://images.unsplash.com/photo-1490126018903-3a0c0f0a3c43",
]);

function getSafeEventImageUrl(imageUrl: string | null | undefined) {
  if (!imageUrl) {
    return null;
  }

  try {
    const parsedUrl = new URL(imageUrl);
    const imagePath = `${parsedUrl.origin}${parsedUrl.pathname}`;

    return knownBrokenEventImagePaths.has(imagePath) ? null : imageUrl;
  } catch {
    return imageUrl;
  }
}

export async function EventCard({ event }: EventCardProps) {
  const locale = await getLocale();
  const imageUrl = getSafeEventImageUrl(event.imageUrl);
  // Church time (Central), whatever time zone the server runs in.
  const badge = eventDateBadge(event, locale);
  const formattedDate = formatEventDate(event, locale);
  const formattedTime = formatEventTime(event, locale);
  // Original-ratio images (flyers) are fitted whole; cropped ratios fill the
  // box around the focal point, matching the editor's preview.
  const display = imageUrl ? resolveImageDisplay(event, imageUrl) : null;
  const logoUrl = imageUrl ? null : await churchLogoUrl();

  return (
    <Link
      href={`/events/${event.slug}`}
      className="group block rounded-2xl focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-stonehill-accent focus-visible:ring-offset-2"
    >
      <Card className="h-full flex flex-col hover:shadow-md transition-shadow duration-300">
        <div className="relative h-48 w-full bg-slate-50 overflow-hidden">
          {imageUrl ? (
            <Image
              src={imageUrl}
              alt={event.imageAlt || event.title}
              fill
              sizes="(min-width: 1280px) 25vw, (min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
              className={`${display?.ratio ? "object-cover" : "object-contain"} motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-105`}
              style={display?.ratio ? { objectPosition: display.objectPosition } : undefined}
            />
          ) : logoUrl ? (
            // No picture: the church logo on a soft brand background (decorative).
            <div className="absolute inset-0 bg-stonehill-primary/5">
              <Image
                src={logoUrl}
                alt=""
                fill
                sizes="(min-width: 1024px) 200px, 40vw"
                className="object-contain p-10 opacity-80"
              />
            </div>
          ) : (
            <div className="absolute inset-0 flex items-center justify-center text-slate-500/50">
              <Calendar className="w-12 h-12" />
            </div>
          )}
          {/* Date Badge */}
          {badge && (
            <div className="absolute top-4 left-4 bg-white/95 backdrop-blur-sm rounded-xl shadow-xs flex flex-col items-center justify-center w-14 h-16 text-center border border-slate-200/50">
              <span className="text-xs font-bold text-stonehill-primary leading-none uppercase">{badge?.month}</span>
              <span className="text-xl font-bold text-slate-900 leading-none mt-1">{badge?.day}</span>
            </div>
          )}
        </div>

        <CardContent className="p-5 flex flex-col grow">
          <h3 className="text-xl font-bold font-display text-slate-900 mb-3 line-clamp-2 group-hover:text-stonehill-primary transition-colors">
            {event.title}
          </h3>
          
          <div className="mt-auto space-y-2 text-sm text-slate-500">
            {formattedDate && (
              <div className="flex items-start gap-2">
                <Calendar className="w-4 h-4 mt-0.5 shrink-0" />
                <span className="line-clamp-1">{formattedDate}</span>
              </div>
            )}
            {formattedTime && (
              <div className="flex items-start gap-2">
                <Clock className="w-4 h-4 mt-0.5 shrink-0" />
                <span className="line-clamp-1">{formattedTime}</span>
              </div>
            )}
            {event.location && (
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 mt-0.5 shrink-0" />
                <span className="line-clamp-1">{event.location}</span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
