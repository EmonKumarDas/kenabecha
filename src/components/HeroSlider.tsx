"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Zap,
  ShieldCheck,
  Truck,
  BadgePercent,
  Cpu,
  Laptop,
  Monitor,
} from "lucide-react";
import TechImage from "./TechImage";

export interface HeroSlide {
  id: string;
  title: string;
  subtitle: string | null;
  badge_text: string | null;
  image_url: string;
  cta_text: string | null;
  cta_link: string | null;
  cta2_text: string | null;
  cta2_link: string | null;
  sort_order: number;
  is_active: number;
}

const DEFAULT_SLIDES: HeroSlide[] = [
  {
    id: "slide_tech_01",
    badge_text: "⚡ OFFICIAL TECH STORE",
    title: "Next-Gen Laptops & Ultrabooks\nAuthentic Hardware & Warranty",
    subtitle:
      "Shop the entire Star Tech Bangladesh catalog — Gaming Laptops, MacBooks, Copilot+ PCs & Workstations with official warranty.",
    image_url:
      "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=1200&q=80",
    cta_text: "Explore Laptops",
    cta_link: "/shop?category=laptop-notebook",
    cta2_text: "All 11,000+ Products",
    cta2_link: "/shop",
    sort_order: 1,
    is_active: 1,
  },
  {
    id: "slide_tech_02",
    badge_text: "🔥 PC HARDWARE & COMPONENTS",
    title: "Build Your Ultimate Rig\nGPUs, CPUs & Motherboards",
    subtitle:
      "RTX Graphics Cards, AMD Ryzen & Intel Core Ultra Processors, DDR5 RAM, and Gen4 NVMe SSDs — 100% authentic with official warranty.",
    image_url:
      "https://images.unsplash.com/photo-1591488320449-011701bb6704?auto=format&fit=crop&w=1200&q=80",
    cta_text: "Shop PC Components",
    cta_link: "/shop?category=component",
    cta2_text: "Gaming Gear",
    cta2_link: "/shop?category=gaming",
    sort_order: 2,
    is_active: 1,
  },
  {
    id: "slide_tech_03",
    badge_text: "🚀 64-DISTRICT EXPRESS DELIVERY",
    title: "Pro Gaming Monitors,\nSmartphones & Daily Gadgets",
    subtitle:
      "High-refresh OLED & Fast-IPS displays, official smartphones, Starlink kits, and TWS audio delivered safely across Bangladesh.",
    image_url:
      "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=1200&q=80",
    cta_text: "Shop Monitors",
    cta_link: "/shop?category=monitor",
    cta2_text: "Track Your Order",
    cta2_link: "/track-order",
    sort_order: 3,
    is_active: 1,
  },
];

export default function HeroSlider() {
  const [slides, setSlides] = useState<HeroSlide[]>(DEFAULT_SLIDES);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    let mounted = true;
    import("@/lib/siteSettings").then(({ loadStorefrontSettings }) => {
      loadStorefrontSettings().then((s) => {
        if (!mounted) return;
        setSlides((prev) =>
          prev.map((sl, idx) =>
            idx === 0
              ? {
                  ...sl,
                  badge_text: s.heroBadge || sl.badge_text,
                  title: s.heroTitle || sl.title,
                  subtitle: s.heroSubtitle || sl.subtitle,
                  cta_text: s.heroCtaText || sl.cta_text,
                  cta_link: s.heroCtaLink || sl.cta_link,
                }
              : sl
          )
        );
      });
    });
    return () => {
      mounted = false;
    };
  }, []);

  const total = slides.length;
  const nextSlide = useCallback(() => {
    if (total > 0) setCurrentIndex((p) => (p + 1) % total);
  }, [total]);
  const prevSlide = useCallback(() => {
    if (total > 0) setCurrentIndex((p) => (p - 1 + total) % total);
  }, [total]);

  useEffect(() => {
    if (total <= 1 || isPaused) return;
    const t = setInterval(nextSlide, 5500);
    return () => clearInterval(t);
  }, [total, isPaused, nextSlide]);

  const currentSlide = slides[currentIndex] || slides[0];

  return (
    <section className="max-w-[1400px] mx-auto px-4 sm:px-6 pt-4 sm:pt-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Main Forest-Green & Terracotta Hero Banner */}
        <div
          className="lg:col-span-8 relative rounded-2xl sm:rounded-3xl overflow-hidden bg-gradient-to-br from-[#092914] via-[#114021] to-[#2c2511] text-white p-5 sm:p-10 flex flex-col justify-between min-h-0 sm:min-h-[420px] shadow-lg border border-[#1d542f]"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
        >
          <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-[#f5820d]/15 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -left-24 w-96 h-96 rounded-full bg-[#2a7221]/25 blur-3xl pointer-events-none" />

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center relative z-10 my-auto">
            <div className="md:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-[#9a4615] to-[#e06312] text-white text-[11px] font-black tracking-wide shadow-sm">
                <Zap className="w-3.5 h-3.5 fill-white" />
                <span>{currentSlide.badge_text || "OFFICIAL STAR TECH CATALOG"}</span>
              </div>

              <h1 className="text-xl sm:text-4xl font-black tracking-tight leading-[1.18] whitespace-pre-line">
                {currentSlide.title}
              </h1>

              {currentSlide.subtitle && (
                <p className="text-emerald-100/85 text-xs sm:text-sm leading-relaxed max-w-xl">
                  {currentSlide.subtitle}
                </p>
              )}

              <div className="pt-1 sm:pt-2 flex flex-wrap items-center gap-2.5 sm:gap-3">
                <Link
                  href={currentSlide.cta_link || "/shop"}
                  className="px-4 sm:px-6 py-2.5 sm:py-3 rounded-xl bg-gradient-to-r from-[#9a4615] to-[#e06312] hover:from-[#7f3810] hover:to-[#c2500c] text-white font-black text-xs sm:text-sm inline-flex items-center gap-2 shadow-lg transition"
                >
                  <span>{currentSlide.cta_text || "Shop Now"}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                {currentSlide.cta2_text && (
                  <Link
                    href={currentSlide.cta2_link || "/shop"}
                    className="px-4 sm:px-5 py-2.5 sm:py-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-xs sm:text-sm transition"
                  >
                    {currentSlide.cta2_text}
                  </Link>
                )}
              </div>
            </div>

            <div className="md:col-span-5 flex justify-center">
              <div className="relative w-40 h-40 sm:w-64 sm:h-64 rounded-2xl bg-white p-3 sm:p-4 shadow-2xl flex items-center justify-center border-4 border-white/20">
                <TechImage
                  src={currentSlide.image_url}
                  alt={currentSlide.title}
                  priority
                />
                <div className="absolute -bottom-3 -right-2 bg-[#114021] text-white text-[11px] font-black px-3 py-1.5 rounded-xl border border-[#2a7221] shadow-lg flex items-center gap-1.5">
                  <BadgePercent className="w-4 h-4 text-[#f5820d]" />
                  <span>100% OFFICIAL</span>
                </div>
              </div>
            </div>
          </div>

          <div className="relative z-10 flex items-center justify-between pt-5 mt-4 border-t border-white/10">
            <div className="flex items-center gap-2">
              {slides.map((s, idx) => (
                <button
                  key={s.id || idx}
                  onClick={() => setCurrentIndex(idx)}
                  aria-label={`Slide ${idx + 1}`}
                  className={`h-2 rounded-full transition-all cursor-pointer ${
                    currentIndex === idx
                      ? "w-7 bg-[#f5820d]"
                      : "w-2 bg-white/30 hover:bg-white/60"
                  }`}
                />
              ))}
            </div>

            <div className="hidden sm:flex items-center gap-4 text-[11px] text-emerald-100/80 font-medium">
              <span className="flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-[#f5820d]" />
                Official Catalog
              </span>
              <span className="flex items-center gap-1">
                <Truck className="w-3.5 h-3.5 text-emerald-300" />
                COD All 64 Districts
              </span>
            </div>

            {total > 1 && (
              <div className="flex items-center gap-1.5">
                <button
                  onClick={prevSlide}
                  aria-label="Previous slide"
                  className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center transition cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={nextSlide}
                  aria-label="Next slide"
                  className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center transition cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right Side Promo Bento Stack */}
        <div className="lg:col-span-4 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-4">
          <Link
            href="/shop?category=laptop-notebook"
            className="group rounded-2xl bg-white p-5 border border-stone-200/90 hover:border-[#9a4615] shadow-2xs hover:shadow-md transition flex items-center justify-between gap-4"
          >
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-[#9a4615] bg-orange-50 px-2 py-0.5 rounded">
                Official Warranty
              </span>
              <h3 className="text-base font-black text-stone-900 mt-1.5 group-hover:text-[#9a4615] transition">
                Laptops & MacBooks
              </h3>
              <p className="text-xs text-stone-500 mt-0.5">
                Gaming, Ultrabooks & Business Series
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 group-hover:bg-[#114021] text-[#114021] group-hover:text-[#f5820d] flex items-center justify-center shrink-0 transition">
              <Laptop className="w-6 h-6" />
            </div>
          </Link>

          <Link
            href="/shop?category=component"
            className="group rounded-2xl bg-white p-5 border border-stone-200/90 hover:border-[#2a7221] shadow-2xs hover:shadow-md transition flex items-center justify-between gap-4"
          >
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-[#114021] bg-emerald-50 px-2 py-0.5 rounded">
                1,500+ In-Stock Parts
              </span>
              <h3 className="text-base font-black text-stone-900 mt-1.5 group-hover:text-[#2a7221] transition">
                PC Components & GPUs
              </h3>
              <p className="text-xs text-stone-500 mt-0.5">
                Processors, RTX Cards, RAM & NVMe SSDs
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-orange-50 group-hover:bg-[#9a4615] text-[#9a4615] group-hover:text-white flex items-center justify-center shrink-0 transition">
              <Cpu className="w-6 h-6" />
            </div>
          </Link>

          <Link
            href="/shop?category=monitor"
            className="group rounded-2xl bg-gradient-to-r from-[#114021] to-[#3c2410] text-white p-5 border border-[#1f5932] shadow-2xs hover:shadow-md transition flex items-center justify-between gap-4"
          >
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-[#f5820d] bg-black/25 px-2 py-0.5 rounded">
                Pro Displays
              </span>
              <h3 className="text-base font-black text-white mt-1.5 group-hover:text-[#f5820d] transition">
                Monitors & 4K TVs
              </h3>
              <p className="text-xs text-emerald-100/80 mt-0.5">
                180Hz-360Hz Gaming, OLED & IPS Panels
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-white/10 group-hover:bg-[#d95d16] text-white flex items-center justify-center shrink-0 transition">
              <Monitor className="w-6 h-6" />
            </div>
          </Link>
        </div>
      </div>
    </section>
  );
}
