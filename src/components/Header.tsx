"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ShoppingCart,
  Search,
  PhoneCall,
  PackageCheck,
  Truck,
  Menu,
  X,
  ChevronDown,
  ChevronRight,
  Zap,
  Sparkles,
  LayoutGrid,
  ArrowRight,
  Loader2,
  User,
  LogOut,
  ShoppingBag,
  Shield,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { Category, Product } from "@/lib/types";
import { formatBDT, getSavingsInfo, parseSubcategories } from "@/lib/format";
import { loadCategories, loadCatalog, smartSearchProducts } from "@/lib/catalogClient";
import {
  DEFAULT_STOREFRONT_SETTINGS,
  loadStorefrontSettings,
  StorefrontSettings,
} from "@/lib/siteSettings";
import BrandLogo from "./BrandLogo";
import CategoryIcon from "./CategoryIcon";
import TechImage from "./TechImage";

export default function Header() {
  const router = useRouter();
  const { itemCount, subtotal, setIsCartOpen } = useCart();
  const { user, profile, loading: authLoading, isAdmin, signInWithGoogle, logout } = useAuth();

  const [categories, setCategories] = useState<Category[]>([]);
  const [totalProducts, setTotalProducts] = useState<number>(11029);
  const [storeSettings, setStoreSettings] = useState<StorefrontSettings>(
    DEFAULT_STOREFRONT_SETTINGS
  );
  const [activeMegaCat, setActiveMegaCat] = useState<Category | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Product[]>([]);
  const [searchTotal, setSearchTotal] = useState(0);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);

  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [expandedMobileCat, setExpandedMobileCat] = useState<string | null>(null);

  const searchContainerRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const megaTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    loadCategories().then((data) => {
      if (data.categories.length > 0) setCategories(data.categories);
      if (data.totalProducts) setTotalProducts(data.totalProducts);
    });
    loadStorefrontSettings().then((s) => setStoreSettings(s));
  }, []);

  // Smart Search across full 11,029+ catalog
  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) return;

    let cancelled = false;
    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const all = await loadCatalog();
        if (cancelled) return;
        const ranked = smartSearchProducts(all, q);
        setSearchTotal(ranked.length);
        setSearchResults(ranked.slice(0, 7).map((r) => r.product));
      } finally {
        if (!cancelled) setIsSearching(false);
      }
    }, 150);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setShowDropdown(false);
      }
      if (
        userMenuRef.current &&
        !userMenuRef.current.contains(e.target as Node)
      ) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setShowDropdown(false);
      setMobileMenuOpen(false);
      router.push(`/shop?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const handleCatEnter = (cat: Category) => {
    if (megaTimeoutRef.current) clearTimeout(megaTimeoutRef.current);
    setActiveMegaCat(cat);
  };

  const handleMegaLeave = () => {
    megaTimeoutRef.current = setTimeout(() => {
      setActiveMegaCat(null);
    }, 140);
  };

  const activeSubcats = activeMegaCat
    ? parseSubcategories(activeMegaCat.subcategories_json)
    : [];

  return (
    <header className="sticky top-0 z-40 w-full shadow-sm">
      {/* ─── 1. Top Forest-Green Promo Bar ─── */}
      {storeSettings.showAnnouncement && (
        <div className="bg-[#092914] text-emerald-100 text-[11px] border-b border-[#194d29]">
          <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-1.5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 overflow-hidden">
              <span className="inline-flex items-center gap-1 font-black text-white bg-gradient-to-r from-[#9a4615] to-[#e06312] px-2.5 py-0.5 rounded text-[10px] tracking-wide shrink-0 shadow-xs">
                <Zap className="w-3 h-3 fill-white" />
                {storeSettings.announcementBadge}
              </span>
              <span className="hidden sm:inline truncate font-medium">
                {storeSettings.announcementText}
              </span>
              <span className="hidden xl:inline text-emerald-700">|</span>
              <span className="hidden xl:inline-flex items-center gap-1.5 text-amber-300 font-semibold shrink-0">
                <Truck className="w-3.5 h-3.5" />
                Free nationwide delivery over {formatBDT(storeSettings.freeShippingThreshold)}
              </span>
            </div>

            <div className="flex items-center gap-4 shrink-0">
              <Link
                href="/track-order"
                className="hover:text-amber-300 transition-colors flex items-center gap-1 font-semibold"
              >
                <PackageCheck className="w-3.5 h-3.5 text-[#f5820d]" />
                <span>Track Order</span>
              </Link>
              <span className="text-emerald-800 hidden sm:inline">|</span>
              <a
                href={`tel:+88${storeSettings.phonePrimary.replace(/\D/g, "")}`}
                className="hidden sm:flex hover:text-amber-300 transition-colors items-center gap-1 font-semibold"
              >
                <PhoneCall className="w-3 h-3 text-[#f5820d]" />
                <span>{storeSettings.phonePrimary}</span>
              </a>
              <span className="text-emerald-800 hidden md:inline">|</span>
              <Link
                href="/contact"
                className="hidden md:inline hover:text-amber-300 transition-colors font-medium"
              >
                Support
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* ─── 2. Main Crisp White Header Bar ─── */}
      <div className="bg-white text-stone-900 border-b border-stone-200/80">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-2.5 sm:py-3">
          <div className="flex items-center justify-between gap-2 sm:gap-5">
            <Link href="/" className="shrink-0">
              <BrandLogo variant="light" />
            </Link>

            {/* Desktop Smart Search Bar */}
            <div
              ref={searchContainerRef}
              className="hidden md:block flex-1 max-w-2xl relative"
            >
              <form onSubmit={handleSearchSubmit} className="relative flex items-center">
                <input
                  type="text"
                  placeholder={`Smart search ${totalProducts.toLocaleString("en-IN")}+ laptops, GPUs, monitors, phones...`}
                  value={searchQuery}
                  onFocus={() => setShowDropdown(true)}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSearchQuery(val);
                    setShowDropdown(true);
                    if (val.trim().length < 2) {
                      setSearchResults([]);
                      setSearchTotal(0);
                      setIsSearching(false);
                    }
                  }}
                  className="w-full pl-4 pr-24 py-2.5 text-sm rounded-xl bg-[#faf8f4] text-stone-900 placeholder:text-stone-400 border-2 border-stone-200 focus:bg-white focus:border-[#114021] focus:outline-none transition-all"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setSearchResults([]);
                    }}
                    className="absolute right-12 p-1 text-stone-400 hover:text-stone-700"
                    aria-label="Clear search"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="submit"
                  className="absolute right-1.5 px-3.5 py-1.5 bg-[#114021] hover:bg-[#2a7221] text-white rounded-lg font-bold text-xs flex items-center gap-1 transition shadow-xs cursor-pointer"
                  aria-label="Search"
                >
                  {isSearching ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Search className="w-4 h-4" />
                  )}
                </button>
              </form>

              {/* Smart Search Autocomplete Dropdown */}
              {showDropdown && searchQuery.trim().length >= 2 && (
                <div className="absolute left-0 right-0 top-full mt-2 bg-white text-stone-900 rounded-2xl shadow-2xl border border-stone-200 overflow-hidden z-50 animate-scale-in">
                  <div className="px-4 py-2.5 bg-[#faf8f4] border-b border-stone-200 flex items-center justify-between text-xs">
                    <span className="font-bold text-stone-600">
                      {isSearching
                        ? "Smart searching catalog..."
                        : `Smart Search found ${searchTotal.toLocaleString("en-IN")} matching products`}
                    </span>
                    <span className="text-[10px] font-extrabold text-[#114021] bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                      Official Star Tech Catalog
                    </span>
                  </div>

                  {searchResults.length === 0 && !isSearching ? (
                    <div className="p-6 text-center text-xs text-stone-500">
                      No products matched &ldquo;{searchQuery}&rdquo;. Press Enter to search full catalog.
                    </div>
                  ) : (
                    <div className="divide-y divide-stone-100 max-h-[400px] overflow-y-auto">
                      {searchResults.map((prod) => {
                        const { originalPrice, discountedPrice } = getSavingsInfo(
                          prod.price,
                          prod.compare_price
                        );
                        return (
                          <Link
                            key={prod.id}
                            href={`/product?slug=${encodeURIComponent(prod.slug)}`}
                            onClick={() => setShowDropdown(false)}
                            className="flex items-center gap-3.5 px-4 py-2.5 hover:bg-emerald-50/50 transition group"
                          >
                            <div className="w-12 h-12 rounded-lg bg-white border border-stone-200 p-1 shrink-0 flex items-center justify-center">
                              <TechImage src={prod.image_url} alt={prod.name} />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-bold text-stone-900 truncate group-hover:text-[#114021] transition">
                                {prod.name}
                              </p>
                              <div className="flex items-center gap-2 mt-0.5 text-[11px] text-stone-500">
                                <span>{prod.category_name || "Tech"}</span>
                                {prod.brand && (
                                  <>
                                    <span>•</span>
                                    <span className="font-semibold text-stone-600">
                                      {prod.brand}
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                            <div className="text-right shrink-0 price-num">
                              <div className="text-sm font-black text-[#9a4615]">
                                {formatBDT(discountedPrice)}
                              </div>
                              {originalPrice > discountedPrice && (
                                <div className="text-[11px] text-stone-400 line-through">
                                  {formatBDT(originalPrice)}
                                </div>
                              )}
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  )}

                  {searchTotal > 0 && (
                    <Link
                      href={`/shop?search=${encodeURIComponent(searchQuery.trim())}`}
                      onClick={() => setShowDropdown(false)}
                      className="block px-4 py-3 bg-[#114021] hover:bg-[#2a7221] text-white text-center text-xs font-bold transition"
                    >
                      View all {searchTotal.toLocaleString("en-IN")} results for &ldquo;
                      {searchQuery.trim()}&rdquo; →
                    </Link>
                  )}
                </div>
              )}
            </div>

            {/* Right Quick Actions + Google Login + Cart */}
            <div className="flex items-center gap-2 sm:gap-2.5">
              <Link
                href="/ai-search"
                className="flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl bg-gradient-to-r from-[#9a4615] to-[#d95d16] hover:from-[#114021] hover:to-[#2a7221] text-white text-xs font-black transition shadow-2xs"
                title="AI Market Search & Custom Price"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">AI Search</span>
              </Link>

              <Link
                href="/shop"
                className="hidden xl:flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/80 text-xs font-bold text-[#114021] transition"
              >
                <LayoutGrid className="w-4 h-4 text-[#2a7221]" />
                <span>Catalog</span>
              </Link>

              {/* Direct Google / Gmail Sign-In or User Profile Dropdown */}
              {!authLoading && (
                user ? (
                  <div ref={userMenuRef} className="relative">
                    <button
                      type="button"
                      onClick={() => setUserMenuOpen((v) => !v)}
                      className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-[#faf8f4] hover:bg-emerald-50 border border-stone-200 text-xs font-bold text-stone-800 transition cursor-pointer"
                    >
                      {user.photoURL ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={user.photoURL}
                          alt={user.displayName || "User"}
                          className="w-6 h-6 rounded-full object-cover border border-emerald-600/30"
                        />
                      ) : (
                        <User className="w-4 h-4 text-[#114021]" />
                      )}
                      <span className="hidden sm:inline max-w-[95px] truncate">
                        {profile?.displayName?.split(" ")[0] || user.displayName?.split(" ")[0] || "Account"}
                      </span>
                      <ChevronDown className="w-3.5 h-3.5 text-stone-400" />
                    </button>

                    {userMenuOpen && (
                      <div className="absolute right-0 top-full mt-2 w-60 bg-white rounded-2xl shadow-2xl border border-stone-200 overflow-hidden z-50 animate-scale-in">
                        <div className="px-4 py-3 bg-[#faf8f4] border-b border-stone-200">
                          <p className="text-xs font-black text-stone-900 truncate">
                            {profile?.displayName || user.displayName}
                          </p>
                          <p className="text-[11px] text-stone-500 truncate">
                            {user.email}
                          </p>
                        </div>
                        <div className="p-1.5 space-y-0.5 text-xs font-semibold">
                          <Link
                            href="/account"
                            onClick={() => setUserMenuOpen(false)}
                            className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-stone-700 hover:bg-emerald-50 hover:text-[#114021] transition"
                          >
                            <ShoppingBag className="w-4 h-4 text-[#2a7221]" />
                            <span>My Profile & Orders</span>
                          </Link>
                          <Link
                            href="/checkout"
                            onClick={() => setUserMenuOpen(false)}
                            className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-stone-700 hover:bg-emerald-50 hover:text-[#114021] transition"
                          >
                            <Sparkles className="w-4 h-4 text-[#9a4615]" />
                            <span>Saved Checkout</span>
                          </Link>
                          {isAdmin && (
                            <Link
                              href="/admin"
                              onClick={() => setUserMenuOpen(false)}
                              className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-emerald-50 text-[#114021] hover:bg-[#114021] hover:text-white font-bold transition"
                            >
                              <Shield className="w-4 h-4" />
                              <span>Admin Panel</span>
                            </Link>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setUserMenuOpen(false);
                              logout();
                            }}
                            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                          >
                            <LogOut className="w-4 h-4" />
                            <span>Sign Out</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => signInWithGoogle().catch(() => {})}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-[#faf8f4] border border-stone-300 text-stone-800 font-bold text-xs shadow-2xs transition cursor-pointer"
                    title="Sign in directly with Gmail"
                  >
                    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                      <path
                        fill="#4285F4"
                        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                      />
                    </svg>
                    <span className="hidden sm:inline">Gmail Login</span>
                  </button>
                )
              )}

              {/* Cart Button */}
              <button
                onClick={() => setIsCartOpen(true)}
                className="relative flex items-center gap-2 px-3 sm:px-4 py-2 rounded-xl bg-gradient-to-r from-[#9a4615] to-[#d95d16] hover:from-[#7f3810] hover:to-[#b84c0f] text-white font-bold text-xs sm:text-sm transition shadow-md cursor-pointer active:scale-95"
                aria-label="Shopping Cart"
              >
                <ShoppingCart className="w-4 h-4 shrink-0" />
                <div className="hidden sm:flex flex-col items-start leading-none price-num">
                  <span className="text-[10px] text-orange-100 font-semibold">Cart</span>
                  <span className="text-xs font-black">
                    {itemCount > 0 ? formatBDT(subtotal) : "৳0"}
                  </span>
                </div>
                <span className="flex items-center justify-center min-w-[20px] h-5 px-1.5 bg-white text-[#9a4615] text-[11px] font-black rounded-full shadow-xs">
                  {itemCount}
                </span>
              </button>

              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden p-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-[#114021] transition"
                aria-label="Toggle Menu"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Mobile Search Input */}
          <form onSubmit={handleSearchSubmit} className="md:hidden mt-2.5 relative">
            <input
              type="text"
              placeholder="Smart search laptops, GPUs, phones..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-3.5 pr-11 py-2 text-xs rounded-xl bg-[#faf8f4] border border-stone-200 text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#114021]"
            />
            <button
              type="submit"
              className="absolute right-1 top-1 p-1.5 bg-[#114021] text-white rounded-lg"
              aria-label="Search"
            >
              <Search className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      </div>

      {/* ─── 3. Desktop 18-Category Forest-Green Mega-Menu Strip ─── */}
      <div
        className="hidden lg:block bg-[#114021] text-white border-b border-[#092914] relative"
        onMouseLeave={handleMegaLeave}
      >
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6">
          <ul className="flex items-center justify-between gap-0.5 overflow-x-auto scrollbar-none">
            {categories.map((cat) => {
              const isActive = activeMegaCat?.id === cat.id;
              return (
                <li
                  key={cat.id}
                  onMouseEnter={() => handleCatEnter(cat)}
                  className="shrink-0"
                >
                  <Link
                    href={`/shop?category=${cat.slug}`}
                    onClick={() => setActiveMegaCat(null)}
                    className={`inline-flex items-center gap-1 px-2.5 py-2.5 text-[12px] font-bold transition border-b-2 whitespace-nowrap ${
                      isActive
                        ? "text-[#f5820d] border-[#f5820d] bg-[#092914]/60"
                        : "text-emerald-50 border-transparent hover:text-[#f5820d]"
                    }`}
                  >
                    <span>{cat.name}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        {activeMegaCat && (
          <div
            onMouseEnter={() => {
              if (megaTimeoutRef.current) clearTimeout(megaTimeoutRef.current);
            }}
            onMouseLeave={handleMegaLeave}
            className="absolute left-0 right-0 top-full bg-white text-stone-900 border-b border-stone-200 shadow-2xl z-50 animate-scale-in"
          >
            <div className="max-w-[1400px] mx-auto px-6 py-6 grid grid-cols-12 gap-6">
              <div className="col-span-3 bg-[#faf8f4] rounded-2xl p-5 border border-stone-200/80 flex flex-col justify-between">
                <div>
                  <div className="w-10 h-10 rounded-xl bg-[#114021] text-[#f5820d] flex items-center justify-center mb-3">
                    <CategoryIcon
                      name={activeMegaCat.icon_name}
                      slug={activeMegaCat.slug}
                      className="w-5 h-5"
                    />
                  </div>
                  <h3 className="text-base font-black text-stone-900">
                    {activeMegaCat.name}
                  </h3>
                  <p className="text-xs text-stone-500 mt-1 leading-relaxed">
                    {activeMegaCat.description ||
                      `Browse authentic ${activeMegaCat.name} at official prices.`}
                  </p>
                  {typeof activeMegaCat.product_count === "number" && (
                    <span className="inline-block mt-3 text-[11px] font-extrabold text-[#114021] bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                      {activeMegaCat.product_count.toLocaleString("en-IN")} Products Available
                    </span>
                  )}
                </div>

                <Link
                  href={`/shop?category=${activeMegaCat.slug}`}
                  onClick={() => setActiveMegaCat(null)}
                  className="mt-4 inline-flex items-center justify-center gap-1.5 w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#9a4615] to-[#d95d16] hover:from-[#114021] hover:to-[#2a7221] text-white text-xs font-bold transition"
                >
                  <span>All {activeMegaCat.name}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="col-span-9">
                <div className="flex items-center justify-between mb-3 pb-2 border-b border-stone-100">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-stone-400">
                    {activeMegaCat.name} Subcategories ({activeSubcats.length})
                  </span>
                  <span className="text-xs font-bold text-[#114021]">
                    Official Star Tech Catalog
                  </span>
                </div>

                {activeSubcats.length === 0 ? (
                  <p className="text-xs text-stone-500 py-4">
                    Click &ldquo;All {activeMegaCat.name}&rdquo; to view all items in this category.
                  </p>
                ) : (
                  <div className="grid grid-cols-4 xl:grid-cols-5 gap-x-4 gap-y-2 max-h-64 overflow-y-auto pr-2">
                    {activeSubcats.map((sub) => (
                      <Link
                        key={sub.slug}
                        href={`/shop?category=${activeMegaCat.slug}&subcategory=${sub.slug}`}
                        onClick={() => setActiveMegaCat(null)}
                        className="text-xs font-semibold text-stone-700 hover:text-[#9a4615] hover:bg-orange-50/70 px-2.5 py-1.5 rounded-lg transition flex items-center justify-between group"
                      >
                        <span className="truncate">{sub.name}</span>
                        <ChevronRight className="w-3 h-3 text-stone-300 group-hover:text-[#9a4615] shrink-0" />
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ─── 4. Mobile Slide-Down Accordion Drawer ─── */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-white border-b border-stone-200 max-h-[80vh] overflow-y-auto shadow-2xl">
          <div className="p-4 space-y-1">
            <div className="grid grid-cols-2 gap-2 pb-3 mb-2 border-b border-stone-100">
              <Link
                href="/shop"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2.5 rounded-xl bg-[#114021] text-white text-xs font-bold text-center"
              >
                All {totalProducts.toLocaleString("en-IN")}+ Products
              </Link>
              <Link
                href={user ? "/account" : "/track-order"}
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2.5 rounded-xl bg-orange-50 text-[#9a4615] border border-orange-200 text-xs font-bold text-center"
              >
                {user ? "My Orders & Profile" : "Track Order"}
              </Link>
            </div>

            <p className="text-[11px] font-extrabold uppercase tracking-wider text-stone-400 px-2 pt-1">
              Browse 18 Categories
            </p>

            {categories.map((cat) => {
              const subs = parseSubcategories(cat.subcategories_json);
              const isExpanded = expandedMobileCat === cat.id;
              return (
                <div key={cat.id} className="border-b border-stone-100 last:border-none">
                  <div className="flex items-center justify-between">
                    <Link
                      href={`/shop?category=${cat.slug}`}
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex-1 flex items-center gap-2.5 px-2 py-2.5 text-sm font-bold text-stone-800 hover:text-[#9a4615]"
                    >
                      <CategoryIcon
                        name={cat.icon_name}
                        slug={cat.slug}
                        className="w-4 h-4 text-[#2a7221]"
                      />
                      <span>{cat.name}</span>
                      {cat.product_count ? (
                        <span className="text-[10px] text-stone-400 font-normal">
                          ({cat.product_count})
                        </span>
                      ) : null}
                    </Link>
                    {subs.length > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedMobileCat(isExpanded ? null : cat.id)
                        }
                        className="p-2 text-stone-500 hover:text-stone-900"
                        aria-label={`Expand ${cat.name}`}
                      >
                        <ChevronDown
                          className={`w-4 h-4 transition-transform ${
                            isExpanded ? "rotate-180" : ""
                          }`}
                        />
                      </button>
                    )}
                  </div>

                  {isExpanded && subs.length > 0 && (
                    <div className="pl-8 pr-2 pb-2.5 grid grid-cols-2 gap-1.5 bg-[#faf8f4] rounded-xl mb-2 pt-2">
                      {subs.map((sub) => (
                        <Link
                          key={sub.slug}
                          href={`/shop?category=${cat.slug}&subcategory=${sub.slug}`}
                          onClick={() => setMobileMenuOpen(false)}
                          className="text-xs text-stone-600 hover:text-[#9a4615] py-1 truncate font-medium"
                        >
                          • {sub.name}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            <div className="pt-3 flex items-center justify-between text-xs text-stone-500 px-2">
              <Link href="/about" onClick={() => setMobileMenuOpen(false)}>
                About Us
              </Link>
              <Link href="/contact" onClick={() => setMobileMenuOpen(false)}>
                Contact Support
              </Link>
              <Link href="/track-order" onClick={() => setMobileMenuOpen(false)}>
                Track Order
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
