import React from "react";
import Link from "next/link";
import {
  ShieldCheck,
  BadgePercent,
  Truck,
  Cpu,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import CartDrawer from "@/components/CartDrawer";

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-[#faf8f4] flex flex-col">
      <Header />
      <CartDrawer />

      <main className="flex-1 py-12 sm:py-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="text-xs font-black uppercase tracking-wider text-[#9a4615] bg-orange-50 border border-orange-200 px-3 py-1 rounded-full">
              About Kenabecha Tech
            </span>
            <h1 className="text-3xl sm:text-4xl font-black text-stone-900 tracking-tight">
              Bangladesh&apos;s Complete Tech Catalog at Flat 13% Off
            </h1>
            <p className="text-stone-600 text-sm leading-relaxed">
              Making authentic laptops, PC components, gaming monitors, smartphones, and enterprise electronics accessible across all 64 districts with transparent 13% instant savings.
            </p>
          </div>

          <div className="bg-white rounded-3xl p-8 sm:p-12 border border-stone-200 shadow-xs grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            <div className="md:col-span-7 space-y-4">
              <h2 className="text-2xl font-black text-stone-900 leading-snug">
                11,000+ Official Star Tech Products. Zero Hidden Markups.
              </h2>
              <p className="text-stone-600 text-sm leading-relaxed">
                <strong>Kenabecha Tech</strong> mirrors the full 18-department Star Tech hardware ecosystem — from flagship laptops, custom desktop components, and high-refresh monitors to Starlink kits, studio cameras, and smart gadgets — with an automatic <strong>13% discount</strong> applied to every single product.
              </p>
              <p className="text-stone-600 text-sm leading-relaxed">
                We combine competitive pricing with frictionless guest checkout and hardware-grade AES-256-GCM order encryption, so you can shop without creating accounts or exposing personal data.
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-4 text-xs font-bold text-stone-800">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#9a4615]" />
                  Flat 13% Price Advantage
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#2a7221]" />
                  Official Brand Warranty
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  64-District Express COD
                </span>
              </div>
            </div>

            <div className="md:col-span-5 bg-gradient-to-br from-[#092914] to-[#114021] text-white rounded-2xl p-7 space-y-4">
              <Cpu className="w-10 h-10 text-[#9a4615]" />
              <h3 className="text-xl font-black">Ready to Upgrade Your Setup?</h3>
              <p className="text-xs text-stone-300 leading-relaxed">
                Browse 18 specialized departments with live specifications, instant search, and nationwide courier delivery.
              </p>
              <Link
                href="/shop"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#9a4615] hover:bg-[#7f3810] text-white text-xs font-black transition"
              >
                <span>Explore Full Catalog</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="bg-white p-6 rounded-2xl border border-stone-200 space-y-2">
              <div className="w-10 h-10 bg-orange-50 text-[#9a4615] rounded-xl flex items-center justify-center">
                <BadgePercent className="w-5 h-5" />
              </div>
              <h3 className="font-black text-stone-900 text-base">Transparent 13% Savings</h3>
              <p className="text-stone-600 text-xs leading-relaxed">
                Every product page clearly displays the official retail price alongside your 13% discounted price and exact BDT savings.
              </p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-stone-200 space-y-2">
              <div className="w-10 h-10 bg-emerald-50 text-[#2a7221] rounded-xl flex items-center justify-center">
                <Truck className="w-5 h-5" />
              </div>
              <h3 className="font-black text-stone-900 text-base">Express Guest Ordering</h3>
              <p className="text-stone-600 text-xs leading-relaxed">
                Order in under 30 seconds without passwords or account forms. Pay securely via Cash on Delivery, bKash, or Nagad.
              </p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-stone-200 space-y-2">
              <div className="w-10 h-10 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="font-black text-stone-900 text-base">AES-256 Order Privacy</h3>
              <p className="text-stone-600 text-xs leading-relaxed">
                All customer contact details and delivery addresses are protected at rest using authenticated AES-256-GCM encryption.
              </p>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
