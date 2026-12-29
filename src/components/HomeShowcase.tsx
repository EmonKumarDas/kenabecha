"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgePercent,
  ShieldCheck,
  Truck,
  Headset,
  ChevronRight,
  Zap,
  Flame,
} from "lucide-react";
import { Category, Product } from "@/lib/types";
import HeroSlider from "./HeroSlider";
import ProductCard from "./ProductCard";
import ProductDetailsModal from "./ProductDetailsModal";
import CategoryIcon from "./CategoryIcon";

export interface CategoryShelf {
  slug: string;
  title: string;
  subtitle: string;
  products: Product[];
}

interface HomeShowcaseProps {
  totalProducts: number;
  categories: Category[];
  featuredByTab: Record<string, Product[]>;
  shelves: CategoryShelf[];
}

const FEATURED_TABS = [
  { id: "all", label: "Top Picks" },
  { id: "laptop-notebook", label: "Laptops" },
  { id: "component", label: "Components" },
  { id: "monitor", label: "Monitors" },
  { id: "mobile-phone", label: "Phones" },
  { id: "gaming", label: "Gaming" },
  { id: "gadget", label: "Gadgets" },
  { id: "accessories", label: "Accessories" },
];

export default function HomeShowcase({
  totalProducts,
  categories,
  featuredByTab,
  shelves,
}: HomeShowcaseProps) {
  const [activeTab, setActiveTab] = useState("all");
  const [modalProduct, setModalProduct] = useState<Product | null>(null);

  const tabProducts = featuredByTab[activeTab] || featuredByTab["all"] || [];

  return (
    <>
      <main className="flex-1 pb-12">
        <HeroSlider />

        {/* Live Store Highlights Strip */}
        <section className="max-w-[1400px] mx-auto px-4 sm:px-6 mt-6">
          <div className="bg-white rounded-2xl border border-stone-200/90 px-4 sm:px-6 py-4 shadow-2xs grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-orange-50 text-[#9a4615] flex items-center justify-center shrink-0">
                <BadgePercent className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs sm:text-sm font-black text-stone-900">
                  Flat 13% Discount
                </p>
                <p className="text-[11px] text-stone-500">
                  On all {totalProducts.toLocaleString("en-IN")}+ products
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-[#114021] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs sm:text-sm font-black text-stone-900">
                  Authentic Tech
                </p>
                <p className="text-[11px] text-stone-500">
                  Official Star Tech catalog items
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-[#2a7221] flex items-center justify-center shrink-0">
                <Truck className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs sm:text-sm font-black text-stone-900">
                  64-District Delivery
                </p>
                <p className="text-[11px] text-stone-500">
                  Cash on Delivery & Express Courier
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#faf8f4] text-[#9a4615] border border-stone-200 flex items-center justify-center shrink-0">
                <Headset className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs sm:text-sm font-black text-stone-900">
                  Instant Guest Order
                </p>
                <p className="text-[11px] text-stone-500">
                  No sign-up • AES-256 encrypted
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* All 18 Featured Categories Grid */}
        <section className="max-w-[1400px] mx-auto px-4 sm:px-6 mt-10 sm:mt-12">
          <div className="flex items-end justify-between mb-5">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-stone-900 tracking-tight">
                Featured Categories
              </h2>
              <p className="text-stone-500 text-xs sm:text-sm mt-0.5">
                Select any category to browse authentic tech hardware at 13% instant discount
              </p>
            </div>
            <Link
              href="/shop"
              className="text-xs sm:text-sm font-bold text-[#114021] hover:text-[#9a4615] flex items-center gap-1 transition"
            >
              <span>View Full Catalog</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-9 gap-2.5 sm:gap-3.5">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/shop?category=${cat.slug}`}
                className="group bg-white rounded-2xl p-3.5 border border-stone-200/90 hover:border-[#2a7221] shadow-2xs hover:shadow-md transition flex flex-col items-center text-center justify-between"
              >
                <div className="w-11 h-11 rounded-xl bg-emerald-50/70 group-hover:bg-[#114021] text-[#114021] group-hover:text-[#f5820d] flex items-center justify-center mb-2 transition">
                  <CategoryIcon
                    name={cat.icon_name}
                    slug={cat.slug}
                    className="w-5 h-5"
                  />
                </div>
                <div>
                  <h3 className="text-[11px] sm:text-xs font-extrabold text-stone-800 group-hover:text-[#9a4615] transition line-clamp-1">
                    {cat.name}
                  </h3>
                  <span className="text-[10px] text-stone-400 font-semibold block mt-0.5">
                    {(cat.product_count || 0).toLocaleString("en-IN")} items
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Featured 13% Discount Showcase (Tabbed) */}
        <section className="max-w-[1400px] mx-auto px-4 sm:px-6 mt-12 sm:mt-14">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#9a4615] to-[#d95d16] text-white flex items-center justify-center shadow-sm">
                <Flame className="w-5 h-5 fill-white" />
              </div>
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-stone-900 tracking-tight">
                  Featured Tech Deals — Flat 13% Off
                </h2>
                <p className="text-stone-500 text-xs">
                  Official retail prices automatically slashed by 13% across every department
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-1">
              {FEATURED_TABS.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                    activeTab === tab.id
                      ? "bg-[#114021] text-white shadow-xs"
                      : "bg-white text-stone-600 hover:bg-stone-100 border border-stone-200"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5 sm:gap-4">
            {tabProducts.map((prod) => (
              <ProductCard
                key={prod.id}
                product={prod}
                onOpenDetails={(p) => setModalProduct(p)}
              />
            ))}
          </div>

          <div className="mt-7 text-center">
            <Link
              href={activeTab === "all" ? "/shop" : `/shop?category=${activeTab}`}
              className="inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-[#114021] hover:bg-gradient-to-r hover:from-[#9a4615] hover:to-[#d95d16] text-white font-bold text-xs sm:text-sm transition shadow-sm"
            >
              <span>
                Explore All {totalProducts.toLocaleString("en-IN")}+ Discounted Products
              </span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </section>

        {/* Wide Mid-Page 13% Guarantee Banner */}
        <section className="max-w-[1400px] mx-auto px-4 sm:px-6 mt-12 sm:mt-14">
          <div className="rounded-3xl bg-gradient-to-r from-[#092914] via-[#114021] to-[#4a2610] text-white p-6 sm:p-10 border border-[#1f5932] shadow-xl flex flex-col lg:flex-row items-center justify-between gap-6">
            <div className="space-y-2 text-center lg:text-left max-w-2xl">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider bg-gradient-to-r from-[#9a4615] to-[#e06312] text-white px-3 py-1 rounded-full">
                <Zap className="w-3.5 h-3.5 fill-white" />
                Sitewide 13% Price Advantage
              </span>
              <h3 className="text-2xl sm:text-3xl font-black tracking-tight">
                Every Single Star Tech Product. Automatically 13% Cheaper.
              </h3>
              <p className="text-emerald-100/80 text-xs sm:text-sm leading-relaxed">
                No complicated promo codes needed. From entry-level accessories and routers to flagship RTX workstations and MacBooks, every product displays both the official retail price and your 13% discounted price upfront.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 shrink-0">
              <Link
                href="/shop?sort=savings-desc"
                className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#9a4615] to-[#e06312] hover:from-[#7f3810] hover:to-[#c2500c] text-white font-black text-xs sm:text-sm inline-flex items-center gap-2 shadow-lg transition"
              >
                <span>View Biggest Savings</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/shop"
                className="px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-xs sm:text-sm transition"
              >
                Browse All Categories
              </Link>
            </div>
          </div>
        </section>

        {/* Department Spotlight Shelves */}
        {shelves.map((shelf) => (
          <section
            key={shelf.slug}
            className="max-w-[1400px] mx-auto px-4 sm:px-6 mt-12 sm:mt-14"
          >
            <div className="flex items-end justify-between mb-5 pb-2.5 border-b border-stone-200">
              <div>
                <h2 className="text-lg sm:text-2xl font-black text-stone-900 tracking-tight">
                  {shelf.title}
                </h2>
                <p className="text-stone-500 text-xs mt-0.5">{shelf.subtitle}</p>
              </div>
              <Link
                href={`/shop?category=${shelf.slug}`}
                className="text-xs sm:text-sm font-bold text-[#9a4615] hover:text-[#114021] flex items-center gap-1 shrink-0 transition"
              >
                <span>See All</span>
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5 sm:gap-4">
              {shelf.products.map((prod) => (
                <ProductCard
                  key={prod.id}
                  product={prod}
                  onOpenDetails={(p) => setModalProduct(p)}
                />
              ))}
            </div>
          </section>
        ))}
      </main>

      <ProductDetailsModal
        product={modalProduct}
        onClose={() => setModalProduct(null)}
      />
    </>
  );
}
