"use client";

import React, { useCallback, useEffect, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import Autoplay from "embla-carousel-autoplay";
import Fade from "embla-carousel-fade";
import Image from "next/image";
import Link from "@/components/i18n/LocaleLink";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { buttonVariants } from "@/lib/buttonVariants";
import { cn } from "@/lib/utils";
import type { Serialized } from "@/lib/data/homepage";
import type { HomepageSlide } from "@/types/content";
import { useLiveStatus } from "@/components/public/LiveStatusProvider";
import type { HomepageSlidesConfig, MediaSettings } from "@/types/settings";
import { getAutoFocalPoint } from "@/lib/mediaHandling";
import { useReducedMotion } from "@/lib/hooks/useReducedMotion";
import { useSlideMedia } from "@/lib/hooks/useSlideMedia";
import { useMessages } from "@/components/i18n/useMessages";
import { fill } from "@/lib/i18n/format";

interface HeroCarouselProps {
  slides: Serialized<HomepageSlide>[];
  isLive?: boolean;
  heightConfig?: HomepageSlidesConfig;
  mediaSettings?: MediaSettings;
}

/** "Watch live" buttons are marked when slides load, before their labels are translated. */
const isWatchLive = (marked: boolean | undefined, label?: string | null) => marked ?? label?.toLowerCase().trim() === "watch live";

function normalizeOverlayOpacity(value: number | null | undefined) {
  const raw = typeof value === "number" && Number.isFinite(value) ? value : 0.45;
  const decimal = raw > 1 ? raw / 100 : raw;

  return Math.min(Math.max(decimal, 0.25), 0.85);
}

export function HeroCarousel({ slides, heightConfig, mediaSettings }: HeroCarouselProps) {
  const { isLive } = useLiveStatus();
  const t = useMessages();
  const reducedMotion = useReducedMotion();

  // Resolve height configuration
  let heightDesktop = "60vh";
  let heightTablet = "60vh";
  let heightMobile = "60vh";

  let minHeightDesktop = "500px";
  let minHeightTablet = "500px";
  let minHeightMobile = "500px";

  const mode = heightConfig?.height?.mode || "default";

  if (mode === "default") {
    heightDesktop = "60vh";
    heightTablet = "60vh";
    heightMobile = "60vh";
    minHeightDesktop = "500px";
    minHeightTablet = "500px";
    minHeightMobile = "500px";
  } else if (mode === "preset") {
    const preset = heightConfig?.height?.preset || "medium";
    if (preset === "small") {
      heightDesktop = "45vh";
      heightTablet = "40vh";
      heightMobile = "35vh";
      minHeightDesktop = "400px";
      minHeightTablet = "300px";
      minHeightMobile = "250px";
    } else if (preset === "medium") {
      heightDesktop = "60vh";
      heightTablet = "50vh";
      heightMobile = "40vh";
      minHeightDesktop = "500px";
      minHeightTablet = "400px";
      minHeightMobile = "300px";
    } else if (preset === "large") {
      heightDesktop = "75vh";
      heightTablet = "65vh";
      heightMobile = "55vh";
      minHeightDesktop = "650px";
      minHeightTablet = "550px";
      minHeightMobile = "450px";
    } else if (preset === "fullscreen") {
      heightDesktop = "100dvh";
      heightTablet = "100dvh";
      heightMobile = "100dvh";
      minHeightDesktop = "100%";
      minHeightTablet = "100%";
      minHeightMobile = "100%";
    }
  } else if (mode === "custom") {
    const val = heightConfig?.height?.customValue || "600";
    const unit = heightConfig?.height?.unit || "px";
    const num = parseFloat(val);
    const cleanedVal = Number.isFinite(num) ? num : 600;

    if (unit === "px") {
      heightDesktop = `${cleanedVal}px`;
      heightTablet = `${Math.round(cleanedVal * 0.85)}px`;
      heightMobile = `${Math.round(cleanedVal * 0.7)}px`;
      
      minHeightDesktop = `${Math.min(500, cleanedVal)}px`;
      minHeightTablet = `${Math.min(400, Math.round(cleanedVal * 0.85))}px`;
      minHeightMobile = `${Math.min(300, Math.round(cleanedVal * 0.7))}px`;
    } else if (unit === "vh") {
      heightDesktop = `${cleanedVal}vh`;
      heightTablet = `${Math.round(cleanedVal * 0.85)}vh`;
      heightMobile = `${Math.round(cleanedVal * 0.7)}vh`;
      
      minHeightDesktop = "400px";
      minHeightTablet = "300px";
      minHeightMobile = "250px";
    } else { // %
      heightDesktop = `${cleanedVal}%`;
      heightTablet = `${cleanedVal}%`;
      heightMobile = `${cleanedVal}%`;
      
      minHeightDesktop = "400px";
      minHeightTablet = "300px";
      minHeightMobile = "250px";
    }
  }

  const resolvedHeightStyle = {
    "--slide-height-desktop": heightDesktop,
    "--slide-height-tablet": heightTablet,
    "--slide-height-mobile": heightMobile,
    "--slide-min-height-desktop": minHeightDesktop,
    "--slide-min-height-tablet": minHeightTablet,
    "--slide-min-height-mobile": minHeightMobile,
  } as React.CSSProperties;

  const [emblaRef, emblaApi] = useEmblaCarousel(
    { loop: true, duration: reducedMotion ? 0 : 40 },
    [
      Autoplay({ delay: 5000, stopOnInteraction: false, stopOnMouseEnter: true }),
      Fade()
    ]
  );
  // The selected slide drives which slide images are requested (PERF-001).
  const [selected, setSelected] = useState(0);
  useEffect(() => {
    if (!emblaApi) return;
    const onSelect = () => setSelected(emblaApi.selectedScrollSnap());
    emblaApi.on("select", onSelect);
    return () => {
      emblaApi.off("select", onSelect);
    };
  }, [emblaApi]);
  const media = useSlideMedia(slides?.length ?? 0, selected, (i) => !!slides?.[i]?.imageUrl);

  const scrollPrev = useCallback(() => emblaApi && emblaApi.scrollPrev(), [emblaApi]);
  const scrollNext = useCallback(() => emblaApi && emblaApi.scrollNext(), [emblaApi]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      scrollPrev();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      scrollNext();
    }
  }, [scrollPrev, scrollNext]);

  if (!slides || slides.length === 0) {
    return (
      <div 
        className="relative w-full bg-stonehill-primary flex items-center justify-center text-center px-4 hero-slide"
        style={resolvedHeightStyle}
      >
        <style>{`
          .hero-slide {
            height: var(--slide-height-mobile);
            min-height: var(--slide-min-height-mobile);
          }
          @media (min-width: 640px) {
            .hero-slide {
              height: var(--slide-height-tablet);
              min-height: var(--slide-min-height-tablet);
            }
          }
          @media (min-width: 1024px) {
            .hero-slide {
              height: var(--slide-height-desktop);
              min-height: var(--slide-min-height-desktop);
            }
          }
        `}</style>
        <div className="absolute inset-0 bg-slate-900/40 z-10" />
        <div className="relative z-20 max-w-4xl mx-auto space-y-6">
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white">
            {t.hero.title}
          </h1>
          <p className="font-handwritten text-3xl md:text-4xl text-stonehill-accent max-w-2xl mx-auto">
            {t.hero.subtitle}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div 
      className="relative w-full group"
      onKeyDown={handleKeyDown}
      onPointerEnter={media.showIntent}
      onFocus={media.showIntent}
      tabIndex={0}
      role="region"
      aria-roledescription="carousel"
      aria-label={t.common.featuredSlides}
    >
      <style>{`
        .hero-slide {
          height: var(--slide-height-mobile);
          min-height: var(--slide-min-height-mobile);
        }
        @media (min-width: 640px) {
          .hero-slide {
            height: var(--slide-height-tablet);
            min-height: var(--slide-min-height-tablet);
          }
        }
        @media (min-width: 1024px) {
          .hero-slide {
            height: var(--slide-height-desktop);
            min-height: var(--slide-min-height-desktop);
          }
        }
      `}</style>
      <div className="overflow-hidden" ref={emblaRef}>
        <div className="flex touch-pan-y" aria-live="polite" aria-atomic="true">
          {slides.map((slide, index) => {
            const finalRatio = slide.aspectRatio && slide.aspectRatio !== "default"
              ? slide.aspectRatio
              : (mediaSettings?.defaultRatios?.homepageSlides || "auto");
            const hasRatio = finalRatio && finalRatio !== "auto";
            const ratioVal = hasRatio ? finalRatio.replace(":", " / ") : undefined;

            let fx = 50;
            let fy = 50;
            if (typeof slide.focalPointX === "number" && typeof slide.focalPointY === "number" && slide.focalPointAuto !== true) {
              fx = slide.focalPointX;
              fy = slide.focalPointY;
            } else if (slide.imageUrl) {
              const autoPt = getAutoFocalPoint(slide.imageUrl);
              fx = autoPt.x;
              fy = autoPt.y;
            }

            return (
              <div 
                key={slide.id} 
                className="relative flex-[0_0_100%] min-w-0 bg-stonehill-primary hero-slide"
                style={{
                  ...resolvedHeightStyle,
                  aspectRatio: ratioVal,
                  ...(hasRatio ? { height: "auto", minHeight: "auto" } : {}),
                }}
                role="group"
                aria-roledescription="slide"
                aria-label={fill(t.common.slideOf, { number: index + 1, total: slides.length })}
              >
                {slide.imageUrl && media.isShown(index) ? (
                  <Image
                    src={slide.imageUrl}
                    alt={slide.imageAlt || slide.title}
                    fill
                    priority={index === 0}
                    // Rendered only once wanted (useSlideMedia); native lazy loading
                    // would hold stacked fade slides back until they show.
                    loading={index === 0 ? undefined : "eager"}
                    className="object-cover"
                    style={{ objectPosition: `${fx}% ${fy}%` }}
                    sizes="100vw"
                    onLoad={() => media.markLoaded(index)}
                    onError={() => media.markLoaded(index)}
                  />
                ) : slide.imageUrl ? null : (
                  <div className="absolute inset-0 bg-linear-to-br from-stonehill-primary via-stonehill-primary to-slate-900" />
                )}
              <div 
                className="absolute inset-0 z-10" 
                style={{ backgroundColor: `rgba(0, 0, 0, ${normalizeOverlayOpacity(slide.overlayOpacity)})` }}
              />
              <div className="absolute inset-0 z-20 flex items-center justify-center text-center px-4">
                <div className="max-w-4xl mx-auto space-y-6">
                  <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white drop-shadow-lg">
                    {slide.title}
                  </h1>
                  <p className="font-handwritten text-3xl md:text-4xl text-stonehill-accent max-w-2xl mx-auto drop-shadow-lg">
                    {slide.subtitle}
                  </p>
                  <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
                    {slide.primaryCtaLabel && slide.primaryCtaHref && (() => {
                      const isLiveBtn = isLive && isWatchLive(slide.primaryCtaLive, slide.primaryCtaLabel);
                      return (
                        <Link
                          href={slide.primaryCtaHref}
                          aria-label={isLiveBtn ? fill(t.live.activeLabel, { label: slide.primaryCtaLabel ?? "" }) : undefined}
                          className={cn(
                            buttonVariants({ variant: "default", size: "lg" }),
                            isLiveBtn
                              ? "bg-red-600 text-white border-red-600 hover:bg-red-700 hover:text-white transition-colors motion-safe:animate-pulse-glow"
                              : "bg-[#FFBD11] text-white hover:bg-[#FFBD11]/90 border-none"
                          )}
                        >
                          {isLiveBtn && (
                            <span className="mr-1.5 inline-flex items-center gap-1 rounded-sm bg-white/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                              <span className="relative flex h-1.5 w-1.5">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-white"></span>
                              </span>
                              {t.live.badge}
                            </span>
                          )}
                          {slide.primaryCtaLabel}
                        </Link>
                      );
                    })()}
                    {slide.secondaryCtaLabel && slide.secondaryCtaHref && (() => {
                      const isLiveBtn = isLive && isWatchLive(slide.secondaryCtaLive, slide.secondaryCtaLabel);
                      return (
                        <Link
                          href={slide.secondaryCtaHref}
                          aria-label={isLiveBtn ? fill(t.live.activeLabel, { label: slide.secondaryCtaLabel ?? "" }) : undefined}
                          className={cn(
                            buttonVariants({ variant: "outline", size: "lg" }),
                            isLiveBtn
                              ? "bg-red-600 text-white border-red-600 hover:bg-red-700 hover:text-white transition-colors motion-safe:animate-pulse-glow"
                              : "bg-white/10 text-white border-white/30 backdrop-blur-xs hover:bg-white/20"
                          )}
                        >
                          {isLiveBtn && (
                            <span className="mr-1.5 inline-flex items-center gap-1 rounded-sm bg-white/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                              <span className="relative flex h-1.5 w-1.5">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-white"></span>
                              </span>
                              {t.live.badge}
                            </span>
                          )}
                          {slide.secondaryCtaLabel}
                        </Link>
                      );
                    })()}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      </div>

      {slides.length > 1 && (
        <>
          <button
            onClick={scrollPrev}
            className="absolute left-4 top-1/2 -translate-y-1/2 z-30 p-3 rounded-full bg-black/20 text-white backdrop-blur-xs opacity-0 group-hover:opacity-100 transition-opacity hover:bg-black/40 disabled:opacity-0"
            aria-label={t.common.previousSlide}
          >
            <ChevronLeft className="w-8 h-8" />
          </button>
          <button
            onClick={scrollNext}
            className="absolute right-4 top-1/2 -translate-y-1/2 z-30 p-3 rounded-full bg-black/20 text-white backdrop-blur-xs opacity-0 group-hover:opacity-100 transition-opacity hover:bg-black/40 disabled:opacity-0"
            aria-label={t.common.nextSlide}
          >
            <ChevronRight className="w-8 h-8" />
          </button>
        </>
      )}
    </div>
  );
}
