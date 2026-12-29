"use client";

import React, { useState } from "react";
import { MapPin, Phone, Mail, Clock, ExternalLink } from "lucide-react";
import { buttonVariants } from "@/lib/buttonVariants";
import { cn } from "@/lib/utils";
import { getContactInfo, getServiceTimes } from "@/lib/siteInfo";
import { str } from "@/components/site-pages/fields";
import type { SiteSection } from "@/lib/sitePages/types";
import { useMessages } from "@/components/i18n/useMessages";
import { fill } from "@/lib/i18n/format";

interface LocationMapSectionProps {
  settings?: Record<string, string | undefined>;
  section: SiteSection;
}

export function LocationMapSection({ settings = {}, section }: LocationMapSectionProps) {
  const [mapLoaded, setMapLoaded] = useState(false);
  const t = useMessages();
  const withTime = (service: string, time: string) => fill(t.services.withTime, { service, time });

  const { address, phone, email, mapUrl } = getContactInfo(settings);
  const times = getServiceTimes(settings);
  const breakfastServiceTime = times.breakfastService;
  const sabbathSchoolTime = times.sabbathSchool;
  const worshipServiceTime = times.divineWorship;
  const prayerMeetingTime = times.prayerMeeting;
  const hasFirstTimes = Boolean(breakfastServiceTime || sabbathSchoolTime);
  const hasSecondTimes = Boolean(worshipServiceTime || prayerMeetingTime);
  const intro = str(section, "intro");
  
  return (
    <section className="py-16 bg-stonehill-primary text-white sm:py-24 overflow-hidden">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-8 items-center">
          
          <div className="space-y-8">
            <div>
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl mb-4">
                {str(section, "heading")}
              </h2>
              {intro && <p className="text-lg text-white/80">{intro}</p>}
            </div>

            <div className="space-y-6 bg-white/10 p-6 rounded-2xl backdrop-blur-xs border border-white/20">
              {address && (
              <div className="flex items-start">
                <MapPin className="w-6 h-6 mr-4 text-stonehill-accent shrink-0 mt-1" />
                <div>
                  <h3 className="font-bold text-lg">{str(section, "addressLabel")}</h3>
                  <p className="text-white/80 mt-1">{address}</p>
                </div>
              </div>
              )}

              {(hasFirstTimes || hasSecondTimes) && (
              <div className="flex items-start">
                <Clock className="w-6 h-6 mr-4 text-stonehill-accent shrink-0 mt-1" />
                <div>
                  <h3 className="font-bold text-lg">{str(section, "serviceTimesLabel")}</h3>
                  <div className="text-white/80 mt-1 space-y-1">
                    {breakfastServiceTime && <p>{withTime(t.services.breakfast_service, breakfastServiceTime)}</p>}
                    {sabbathSchoolTime && <p>{withTime(t.services.sabbath_school, sabbathSchoolTime)}</p>}
                    {hasFirstTimes && hasSecondTimes && <div className="h-2" aria-hidden="true" />}
                    {worshipServiceTime && <p>{withTime(t.services.divine_worship, worshipServiceTime)}</p>}
                    {prayerMeetingTime && <p>{withTime(t.services.prayer_meeting, prayerMeetingTime)}</p>}
                  </div>
                </div>
              </div>
              )}

              {phone && (
              <div className="flex items-center">
                <Phone className="w-6 h-6 mr-4 text-stonehill-accent shrink-0" />
                <p className="text-white/80">{phone}</p>
              </div>
              )}

              {email && (
              <div className="flex items-center">
                <Mail className="w-6 h-6 mr-4 text-stonehill-accent shrink-0" />
                <a href={`mailto:${email}`} className="text-white/80 hover:text-white hover:underline transition-all">
                  {email}
                </a>
              </div>
              )}
            </div>

            {mapUrl && (
            <div>
              <a 
                href={mapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(buttonVariants({ size: "lg" }), "bg-stonehill-accent text-slate-900 hover:bg-stonehill-accent/90 border-none")}
              >
                {str(section, "directionsLabel")}
                <ExternalLink className="w-4 h-4 ml-2" />
              </a>
            </div>
            )}
          </div>

          {/* Interactive Map Lazy Load Area */}
          <div className="relative aspect-4/3 w-full rounded-2xl overflow-hidden bg-white/5 border border-white/10 flex items-center justify-center">
            {!mapLoaded ? (
              <div className="text-center p-6">
                <MapPin className="w-12 h-12 mx-auto text-white/40 mb-4" />
                <h3 className="text-xl font-medium text-white/80 mb-4">{str(section, "mapHeading")}</h3>
                <button 
                  onClick={() => setMapLoaded(true)}
                  className={cn(buttonVariants({ variant: "outline" }), "bg-white/10 text-white border-white/20 hover:bg-white/20")}
                >
                  {str(section, "loadMapLabel")}
                </button>
              </div>
            ) : (
              <iframe
                title={t.services.mapTitle}
                src={`https://maps.google.com/maps?q=${encodeURIComponent(address)}&t=&z=13&ie=UTF8&iwloc=&output=embed`}
                width="100%"
                height="100%"
                style={{ border: 0 }}
                allowFullScreen
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              ></iframe>
            )}
          </div>
          
        </div>
      </div>
    </section>
  );
}
