"use client";

import React from "react";
import Link from "next/link";
import {
  MapPin,
  Phone,
  Mail,
  Clock,
  ChevronRight,
  ShieldCheck,
  Truck,
  BadgePercent,
  Award,
} from "lucide-react";
import BrandLogo from "./BrandLogo";

const footerLinks = {
  categories: [
    { label: "Laptops & Ultrabooks", href: "/shop?category=laptop-notebook" },
    { label: "Desktop & Gaming PCs", href: "/shop?category=desktops" },
    { label: "PC Components & GPUs", href: "/shop?category=component" },
    { label: "Monitors & Displays", href: "/shop?category=monitor" },
    { label: "Smartphones & Tablets", href: "/shop?category=mobile-phone" },
    { label: "Gaming Gear & Consoles", href: "/shop?category=gaming" },
    { label: "Routers & Starlink", href: "/shop?category=networking" },
  ],
  customer: [
    { label: "All Products", href: "/shop" },
    { label: "Track Your Order", href: "/track-order" },
    { label: "Shipping & Delivery", href: "/policies/shipping" },
    { label: "Return & Warranty Policy", href: "/policies/returns" },
    { label: "Privacy & Encryption", href: "/policies/privacy" },
    { label: "Terms & Conditions", href: "/policies/terms" },
  ],
  company: [
    { label: "About Kenabecha", href: "/about" },
    { label: "Contact Support Desk", href: "/contact" },
    { label: "Featured Deals", href: "/shop" },
  ],
};

const trustHighlights = [
  {
    icon: BadgePercent,
    title: "Official Star Tech Catalog",
    desc: "11,000+ genuine tech products at official retail prices",
  },
  {
    icon: Award,
    title: "100% Authentic Hardware",
    desc: "Brand-sealed units with official warranty support",
  },
  {
    icon: Truck,
    title: "64-District Express Delivery",
    desc: "Cash on Delivery & insured courier nationwide",
  },
  {
    icon: ShieldCheck,
    title: "AES-256 Guest Privacy",
    desc: "Zero forced sign-up • Encrypted order records",
  },
];

import {
  loadStorefrontSettings,
  DEFAULT_STOREFRONT_SETTINGS,
} from "@/lib/siteSettings";

export default function Footer() {
  const [siteInfo, setSiteInfo] = React.useState({
    contact_address: DEFAULT_STOREFRONT_SETTINGS.address,
    contact_phone: DEFAULT_STOREFRONT_SETTINGS.phonesText,
    contact_email: DEFAULT_STOREFRONT_SETTINGS.email,
    business_hours: "Everyday: 10:00 AM – 9:00 PM",
    footer_tagline: DEFAULT_STOREFRONT_SETTINGS.footerTagline,
  });

  React.useEffect(() => {
    loadStorefrontSettings().then((s) => {
      setSiteInfo((prev) => ({
        ...prev,
        contact_address: s.address || prev.contact_address,
        contact_phone: s.phonesText || prev.contact_phone,
        contact_email: s.email || prev.contact_email,
        footer_tagline: s.footerTagline || prev.footer_tagline,
      }));
    });
  }, []);

  return (
    <footer className="mt-auto">
      <div className="section-divider" />

      {/* Value Proposition Strip */}
      <div className="bg-white border-t border-stone-200">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {trustHighlights.map((item, idx) => (
            <div
              key={idx}
              className="flex items-start gap-3.5 p-3.5 rounded-2xl bg-[#faf8f4] border border-stone-200/80"
            >
              <div className="w-10 h-10 rounded-xl bg-[#114021] text-[#f5820d] flex items-center justify-center shrink-0">
                <item.icon className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs sm:text-sm font-extrabold text-stone-900">
                  {item.title}
                </h4>
                <p className="text-[11px] text-stone-500 mt-0.5 leading-snug">
                  {item.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Main Deep Forest-Green Footer */}
      <div className="bg-gradient-to-br from-[#092914] via-[#114021] to-[#1a3819] text-emerald-100/80 border-t border-[#1f5932]">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-14">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
            {/* Column 1: Logo & Helpline */}
            <div className="lg:col-span-4 space-y-5">
              <Link href="/" className="inline-block">
                <BrandLogo variant="dark" />
              </Link>

              <p className="text-emerald-100/75 text-xs sm:text-sm leading-relaxed max-w-sm">
                {siteInfo.footer_tagline}
              </p>

              <div className="p-4 rounded-2xl bg-black/20 border border-white/10 space-y-2 max-w-xs">
                <div className="flex items-center gap-2 text-[11px] text-emerald-200/80 font-semibold">
                  <Clock className="w-3.5 h-3.5 text-[#f5820d]" />
                  <span>{siteInfo.business_hours}</span>
                </div>
                <a
                  href={`tel:${siteInfo.contact_phone.replace(/[^0-9+]/g, "")}`}
                  className="flex items-center gap-2.5 text-lg font-black text-white hover:text-[#f5820d] transition"
                >
                  <Phone className="w-4 h-4 text-[#f5820d]" />
                  <span>{siteInfo.contact_phone}</span>
                </a>
              </div>

              <div className="space-y-2 text-xs text-emerald-100/75">
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-[#f5820d] shrink-0 mt-0.5" />
                  <span>{siteInfo.contact_address}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-[#f5820d] shrink-0" />
                  <a
                    href={`mailto:${siteInfo.contact_email}`}
                    className="hover:text-white transition"
                  >
                    {siteInfo.contact_email}
                  </a>
                </div>
              </div>
            </div>

            {/* Column 2 */}
            <div className="lg:col-span-3">
              <h3 className="text-xs uppercase tracking-wider font-extrabold text-[#f5820d] mb-4">
                Top Tech Categories
              </h3>
              <ul className="space-y-2.5">
                {footerLinks.categories.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="flex items-center gap-1.5 text-emerald-100/75 text-xs sm:text-sm hover:text-white transition group"
                    >
                      <ChevronRight className="w-3.5 h-3.5 text-emerald-500 group-hover:text-[#f5820d]" />
                      <span>{link.label}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 3 */}
            <div className="lg:col-span-3">
              <h3 className="text-xs uppercase tracking-wider font-extrabold text-[#f5820d] mb-4">
                Customer Support & Policies
              </h3>
              <ul className="space-y-2.5">
                {footerLinks.customer.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="flex items-center gap-1.5 text-emerald-100/75 text-xs sm:text-sm hover:text-white transition group"
                    >
                      <ChevronRight className="w-3.5 h-3.5 text-emerald-500 group-hover:text-[#f5820d]" />
                      <span>{link.label}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 4 */}
            <div className="lg:col-span-2 space-y-5">
              <div>
                <h3 className="text-xs uppercase tracking-wider font-extrabold text-[#f5820d] mb-4">
                  Company
                </h3>
                <ul className="space-y-2.5">
                  {footerLinks.company.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className="flex items-center gap-1.5 text-emerald-100/75 text-xs sm:text-sm hover:text-white transition group"
                      >
                        <ChevronRight className="w-3.5 h-3.5 text-emerald-500 group-hover:text-[#f5820d]" />
                        <span>{link.label}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h4 className="text-[11px] uppercase tracking-wider font-bold text-emerald-200/70 mb-2">
                  Payment Methods
                </h4>
                <div className="flex flex-wrap gap-1.5 text-[10px] font-extrabold">
                  <span className="px-2.5 py-1 rounded bg-emerald-400/15 text-emerald-200 border border-emerald-400/30">
                    Cash on Delivery
                  </span>
                  <span className="px-2.5 py-1 rounded bg-pink-500/15 text-pink-200 border border-pink-400/30">
                    bKash
                  </span>
                  <span className="px-2.5 py-1 rounded bg-amber-500/15 text-amber-200 border border-amber-400/30">
                    Nagad
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Copyright */}
        <div className="border-t border-white/10 bg-[#061c0d]">
          <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-emerald-200/60">
            <p>© {new Date().getFullYear()} Kenabecha. All rights reserved.</p>
            <p>
              All catalog prices are displayed in BDT (৳) with official warranty support.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
