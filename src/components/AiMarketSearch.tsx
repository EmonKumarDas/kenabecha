"use client";

import React, { useState } from "react";
import {
  Sparkles,
  Search,
  Loader2,
  Store,
  ExternalLink,
  Tag,
  AlertCircle,
  Zap,
} from "lucide-react";
import { AiMarketProduct, runAiMarketSearch } from "@/lib/aiSearch";
import TechImage from "./TechImage";
import CustomPriceModal from "./CustomPriceModal";

const QUICK_PROMPTS = [
  "Wireless Earbuds",
  "RTX 4060 Laptop",
  "Mechanical Keyboard",
  "Smart Watch",
  "SSD 1TB NVMe",
];

export default function AiMarketSearch() {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<AiMarketProduct[]>([]);
  const [wasCached, setWasCached] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [selectedProduct, setSelectedProduct] =
    useState<AiMarketProduct | null>(null);

  const executeSearch = async (searchTerm: string) => {
    const clean = searchTerm.trim();
    if (clean.length < 2) {
      setError("Please enter at least 2 characters to search.");
      return;
    }

    setQuery(clean);
    setLoading(true);
    setError(null);
    setHasSearched(true);

    try {
      const { products, cached } = await runAiMarketSearch(clean);
      setResults(products);
      setWasCached(cached);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to run AI Market Search."
      );
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeSearch(query);
  };

  return (
    <div className="space-y-6">
      {/* Search Hero Box */}
      <div className="bg-gradient-to-br from-[#092914] via-[#114021] to-[#2c2511] text-white rounded-3xl p-6 sm:p-10 border border-[#1d542f] shadow-xl space-y-5">
        <div className="space-y-2 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-[#9a4615] to-[#e06312] text-white text-[11px] font-black tracking-wide">
            <Sparkles className="w-3.5 h-3.5" />
            AI MARKET AGGREGATOR &amp; REVERSE-BIDDING
          </span>
          <h1 className="text-2xl sm:text-4xl font-black tracking-tight">
            Search Any Product Across the Web &amp; Set Your Own Price
          </h1>
          <p className="text-xs sm:text-sm text-emerald-100/85 leading-relaxed">
            Powered by Gemini AI + live market search. Compare listings across
            stores, then click <strong>Set Your Price &amp; Order</strong> to
            submit your custom offer directly to Kenabecha.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex flex-col sm:flex-row gap-2.5 max-w-3xl"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-stone-400 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search any product (e.g., Wireless Earbuds, Sony WH-1000XM5, RTX 4060)..."
              className="w-full pl-11 pr-4 py-3.5 rounded-xl bg-white text-stone-900 placeholder:text-stone-400 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#f5820d]"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#9a4615] to-[#e06312] hover:from-[#7f3810] hover:to-[#c2500c] text-white font-black text-sm inline-flex items-center justify-center gap-2 shadow-lg transition cursor-pointer disabled:opacity-60 shrink-0"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Searching Market...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>AI Market Search</span>
              </>
            )}
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-emerald-200/80 font-semibold">Try:</span>
          {QUICK_PROMPTS.map((term) => (
            <button
              key={term}
              type="button"
              onClick={() => executeSearch(term)}
              className="px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-emerald-50 font-semibold transition cursor-pointer"
            >
              {term}
            </button>
          ))}
        </div>
      </div>

      {/* Status / Error */}
      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl p-4 flex items-center gap-2.5 text-xs sm:text-sm font-bold">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {hasSearched && !loading && !error && (
        <div className="flex flex-wrap items-center justify-between gap-2 bg-white rounded-2xl border border-stone-200 px-4 py-3 text-xs">
          <span className="font-bold text-stone-700">
            Found <strong>{results.length}</strong> market listings for &ldquo;
            {query}&rdquo;
          </span>
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-extrabold text-[11px] ${
              wasCached
                ? "bg-emerald-50 text-[#114021] border border-emerald-200"
                : "bg-orange-50 text-[#9a4615] border border-orange-200"
            }`}
          >
            <Zap className="w-3 h-3" />
            {wasCached ? "Instant 24h Cache Hit" : "Live AI Aggregator Result"}
          </span>
        </div>
      )}

      {/* Results Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="bg-white rounded-2xl border border-stone-200 p-4 space-y-3 animate-pulse"
            >
              <div className="aspect-square rounded-xl bg-stone-100" />
              <div className="h-4 bg-stone-100 rounded w-3/4" />
              <div className="h-3 bg-stone-100 rounded w-full" />
              <div className="h-9 bg-stone-100 rounded-xl" />
            </div>
          ))}
        </div>
      ) : results.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {results.map((item, idx) => (
            <div
              key={`${item.source_url}-${idx}`}
              className="bg-white rounded-2xl border border-stone-200/90 hover:border-[#2a7221]/60 tech-card-hover flex flex-col justify-between overflow-hidden"
            >
              <div className="p-3.5 pb-0 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 bg-emerald-50 text-[#114021] border border-emerald-200 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full truncate max-w-[75%]">
                  <Store className="w-3 h-3 shrink-0" />
                  <span className="truncate">{item.company_name || "Store"}</span>
                </span>
                {item.source_url && (
                  <a
                    href={item.source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="View original listing"
                    className="p-1.5 rounded-lg bg-[#faf8f4] hover:bg-[#114021] text-stone-500 hover:text-white transition"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>

              <div className="aspect-square w-full p-4 bg-white flex items-center justify-center">
                <TechImage
                  src={item.image_url || "/images/brand-icon.png"}
                  alt={item.product_name}
                />
              </div>

              <div className="p-4 pt-3 border-t border-stone-100 flex-1 flex flex-col justify-between space-y-3">
                <div className="space-y-1.5">
                  <h3 className="text-xs sm:text-sm font-black text-stone-900 line-clamp-2 leading-snug">
                    {item.product_name}
                  </h3>
                  <p className="text-[11px] text-stone-500 line-clamp-2 leading-relaxed">
                    {item.short_description}
                  </p>
                </div>

                <div className="space-y-2.5 pt-2 border-t border-stone-100">
                  <div className="flex items-baseline justify-between">
                    <span className="text-[10px] font-bold uppercase text-stone-400">
                      Listed Price
                    </span>
                    <span className="text-sm font-black text-[#9a4615] price-num">
                      {item.price || "Price Not Listed"}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedProduct(item)}
                    className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#9a4615] to-[#d95d16] hover:from-[#114021] hover:to-[#2a7221] text-white font-black text-xs inline-flex items-center justify-center gap-1.5 shadow-sm transition cursor-pointer"
                  >
                    <Tag className="w-3.5 h-3.5" />
                    <span>Set Your Price &amp; Order</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : hasSearched && !error ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-10 text-center text-xs sm:text-sm text-stone-500">
          No listings returned for &ldquo;{query}&rdquo;. Try a broader product name.
        </div>
      ) : null}

      <CustomPriceModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
      />
    </div>
  );
}
