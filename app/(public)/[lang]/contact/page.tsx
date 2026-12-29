import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MapPin, Phone, Mail, Clock } from "lucide-react";
import { getSiteSettings } from "@/lib/data/siteSettings";
import { getSitePage } from "@/lib/data/sitePages";
import { createSitePageMetadata } from "@/lib/seoMetadata";
import { getContactInfo, serviceTimesText, telHref } from "@/lib/siteInfo";
import { ContactForm } from "@/components/forms/public/ContactForm";
import { formText, PrivacyNote, SiteHero, SiteSections } from "@/components/site-pages/SiteSections";
import { PreviewBanner } from "@/components/site-pages/PreviewBanner";
import { itemsOf, SiteLink, str } from "@/components/site-pages/fields";
import type { SiteSection } from "@/lib/sitePages/types";

export async function generateMetadata(): Promise<Metadata> {
  return createSitePageMetadata("contact");
}

function ContactMain({ section, settings }: { section: SiteSection; settings: Record<string, unknown> }) {
  const { address, phone, email } = getContactInfo(settings);
  const timesText = serviceTimesText(settings);
  const intro = str(section, "intro");
  const links = itemsOf(section, "links").filter((l) => l.label && l.href);
  const linksHeading = str(section, "linksHeading");

  return (
    <section className="py-16 md:py-24 overflow-hidden border-b border-slate-200">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-24">

          {/* Contact Information */}
          <div>
            <h2 className="text-3xl font-bold tracking-tight mb-8 text-stonehill-primary">{str(section, "heading")}</h2>
            {intro && (
              <p className="text-lg text-slate-900/80 mb-10 leading-relaxed max-w-lg">
                {intro}
              </p>
            )}

            <div className="space-y-8">
              {address && (
              <div className="flex items-start gap-5">
                <div className="bg-stonehill-primary/10 p-4 rounded-full text-stonehill-primary shrink-0 ring-1 ring-slate-200">
                  <MapPin className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold tracking-tight text-slate-900 mb-1">{str(section, "visitLabel")}</h3>
                  <p className="text-slate-900/80 whitespace-pre-wrap">{address}</p>
                </div>
              </div>
              )}

              {phone && (
              <div className="flex items-start gap-5">
                <div className="bg-stonehill-primary/10 p-4 rounded-full text-stonehill-primary shrink-0 ring-1 ring-slate-200">
                  <Phone className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold tracking-tight text-slate-900 mb-1">{str(section, "callLabel")}</h3>
                  <a href={telHref(phone)} className="text-slate-900/80 hover:text-stonehill-primary hover:underline transition-colors block mt-1">
                    {phone}
                  </a>
                </div>
              </div>
              )}

              {email && (
              <div className="flex items-start gap-5">
                <div className="bg-stonehill-primary/10 p-4 rounded-full text-stonehill-primary shrink-0 ring-1 ring-slate-200">
                  <Mail className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold tracking-tight text-slate-900 mb-1">{str(section, "emailLabel")}</h3>
                  <a href={`mailto:${email}`} className="text-slate-900/80 hover:text-stonehill-primary hover:underline transition-colors block mt-1">
                    {email}
                  </a>
                </div>
              </div>
              )}

              {timesText && (
              <div className="flex items-start gap-5">
                <div className="bg-stonehill-primary/10 p-4 rounded-full text-stonehill-primary shrink-0 ring-1 ring-slate-200">
                  <Clock className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold tracking-tight text-slate-900 mb-1">{str(section, "timesLabel")}</h3>
                  <p className="text-slate-900/80 whitespace-pre-wrap leading-relaxed mt-1">{timesText}</p>
                </div>
              </div>
              )}
            </div>

            {(linksHeading || links.length > 0) && (
              <div className="pt-8 border-t border-slate-200 mt-10">
                {linksHeading && <h3 className="text-xl font-bold tracking-tight text-stonehill-primary mb-4">{linksHeading}</h3>}
                <div className="flex flex-col gap-3">
                  {links.map((link, index) => (
                    <SiteLink key={index} href={link.href} className="text-slate-900 hover:text-stonehill-primary font-medium transition-colors">
                      {link.label} &rarr;
                    </SiteLink>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Contact Form */}
          <div className="bg-white p-8 rounded-3xl shadow-xs border border-slate-200">
            <h2 className="text-2xl font-bold tracking-tight mb-6 text-stonehill-primary border-b border-slate-200 pb-4">{str(section, "formHeading")}</h2>
            <div className="mt-6">
              <ContactForm {...formText(section)} />
              <PrivacyNote section={section} />
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}

export default async function ContactPage() {
  const [page, settings] = await Promise.all([getSitePage("contact"), getSiteSettings()]);
  if (!page.published) notFound();

  return (
    <main className="flex min-h-screen flex-col bg-slate-50">
      <PreviewBanner show={page.isPreview} />
      <SiteHero hero={page.body.hero} />
      <SiteSections
        sections={page.body.siteSections}
        settings={settings}
        render={(section) => (section.type === "contactMain" ? <ContactMain section={section} settings={settings} /> : undefined)}
      />
    </main>
  );
}
