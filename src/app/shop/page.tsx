"use client";

import React, { useState, useEffect, Suspense, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Search,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  X,
  BadgePercent,
  Loader2,
  Filter,
  Check,
} from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import CartDrawer from "@/components/CartDrawer";
import ProductCard from "@/components/ProductCard";
import ProductDetailsModal from "@/components/ProductDetailsModal";
import CategoryIcon from "@/components/CategoryIcon";
import { Product, Category } from "@/lib/types";
import { parseSubcategories } from "@/lib/format";
import { loadCategories, queryCatalog } from "@/lib/catalogClient";

const PAGE_LIMIT = 32;

function ShopContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const urlCategory = searchParams.get("category") || "all";
  const urlSubcategory = searchParams.get("subcategory") || "all";
  const urlBrand = searchParams.get("brand") || "all";
  const urlSearch = searchParams.get("search") || "";
  const urlSort = searchParams.get("sort") || "featured";
  const urlPage = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);

  const [categories, setCategories] = useState<Category[]>([]);
  const [totalStoreCount, setTotalStoreCount] = useState<number>(11029);

  const [products, setProducts] = useState<Product[]>([]);
  const [brands, setBrands] = useState<Array<{ name: string; count: number }>>([]);
  const [pagination, setPagination] = useState({
    page: urlPage,
    limit: PAGE_LIMIT,
    total: 0,
    totalPages: 1,
  });

  const [prevUrlSearch, setPrevUrlSearch] = useState(urlSearch);
  const [searchInput, setSearchInput] = useState(urlSearch);
  const [minPriceInput, setMinPriceInput] = useState(searchParams.get("minPrice") || "");
  const [maxPriceInput, setMaxPriceInput] = useState(searchParams.get("maxPrice") || "");
  const [inStockOnly, setInStockOnly] = useState(searchParams.get("inStock") === "1");

  const [loading, setLoading] = useState(true);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [activeModalProduct, setActiveModalProduct] = useState<Product | null>(null);

  if (urlSearch !== prevUrlSearch) {
    setPrevUrlSearch(urlSearch);
    setSearchInput(urlSearch);
  }

  useEffect(() => {
    loadCategories().then((data) => {
      if (data.categories.length > 0) setCategories(data.categories);
      if (data.totalProducts) setTotalStoreCount(data.totalProducts);
    });
  }, []);

  const updateParams = useCallback(
    (updates: Record<string, string | null>) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [k, v] of Object.entries(updates)) {
        if (!v || v === "all" || v === "") {
          next.delete(k);
        } else {
          next.set(k, v);
        }
      }
      if (!("page" in updates)) {
        next.delete("page");
      }
      const qs = next.toString();
      router.push(qs ? `/shop?${qs}` : "/shop", { scroll: true });
    },
    [router, searchParams]
  );

  // Query static catalog + Smart Search
  useEffect(() => {
    let cancelled = false;
    const minP = searchParams.get("minPrice");
    const maxP = searchParams.get("maxPrice");

    Promise.resolve().then(() => {
      if (!cancelled) setLoading(true);
    });

    queryCatalog({
      category: urlCategory,
      subcategory: urlSubcategory,
      brand: urlBrand,
      search: urlSearch,
      sort: urlSort,
      minPrice: minP ? Number(minP) : null,
      maxPrice: maxP ? Number(maxP) : null,
      inStock: searchParams.get("inStock") === "1",
      page: urlPage,
      limit: PAGE_LIMIT,
    })
      .then((res) => {
        if (cancelled) return;
        setProducts(res.products);
        setBrands(res.brands);
        setPagination(res.pagination);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [urlCategory, urlSubcategory, urlBrand, urlSearch, urlSort, urlPage, searchParams]);

  const activeCategoryObj = categories.find(
    (c) => c.slug.toLowerCase() === urlCategory.toLowerCase()
  );
  const subcategories = activeCategoryObj
    ? parseSubcategories(activeCategoryObj.subcategories_json)
    : [];

  const handleSearchForm = (e: React.FormEvent) => {
    e.preventDefault();
    updateParams({ search: searchInput.trim() || null });
  };

  const handlePriceApply = (e: React.FormEvent) => {
    e.preventDefault();
    updateParams({
      minPrice: minPriceInput.trim() || null,
      maxPrice: maxPriceInput.trim() || null,
    });
  };

  const clearAllFilters = () => {
    setSearchInput("");
    setMinPriceInput("");
    setMaxPriceInput("");
    setInStockOnly(false);
    router.push("/shop");
  };

  const hasActiveFilters =
    urlCategory !== "all" ||
    urlSubcategory !== "all" ||
    urlBrand !== "all" ||
    urlSearch.trim() !== "" ||
    Boolean(searchParams.get("minPrice")) ||
    Boolean(searchParams.get("maxPrice")) ||
    searchParams.get("inStock") === "1";

  const getPageNumbers = () => {
    const total = pagination.totalPages;
    const curr = pagination.page;
    const pages: (number | "...")[] = [];
    if (total <= 7) {
      for (let i = 1; i <= total; i++) pages.push(i);
      return pages;
    }
    pages.push(1);
    if (curr > 3) pages.push("...");
    for (let i = Math.max(2, curr - 1); i <= Math.min(total - 1, curr + 1); i++) {
      pages.push(i);
    }
    if (curr < total - 2) pages.push("...");
    pages.push(total);
    return pages;
  };

  const FilterSidebarContent = (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-stone-200/90 p-4 shadow-2xs">
        <h3 className="text-xs font-black uppercase tracking-wider text-stone-900 mb-3 flex items-center justify-between">
          <span>Categories (18)</span>
          {urlCategory !== "all" && (
            <button
              onClick={() => updateParams({ category: null, subcategory: null, brand: null })}
              className="text-[11px] text-[#9a4615] font-bold hover:underline cursor-pointer"
            >
              Reset
            </button>
          )}
        </h3>

        <div className="space-y-0.5 max-h-80 overflow-y-auto pr-1">
          <button
            onClick={() => {
              updateParams({ category: null, subcategory: null, brand: null });
              setMobileFiltersOpen(false);
            }}
            className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              urlCategory === "all"
                ? "bg-[#114021] text-white"
                : "text-stone-700 hover:bg-stone-100"
            }`}
          >
            <span>All Categories</span>
            <span className="text-[10px] opacity-75">
              {totalStoreCount.toLocaleString("en-IN")}
            </span>
          </button>

          {categories.map((cat) => {
            const selected = cat.slug.toLowerCase() === urlCategory.toLowerCase();
            return (
              <button
                key={cat.id}
                onClick={() => {
                  updateParams({
                    category: cat.slug,
                    subcategory: null,
                    brand: null,
                  });
                  setMobileFiltersOpen(false);
                }}
                className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  selected
                    ? "bg-[#9a4615] text-white font-bold"
                    : "text-stone-700 hover:bg-stone-100"
                }`}
              >
                <span className="flex items-center gap-2 truncate">
                  <CategoryIcon
                    name={cat.icon_name}
                    slug={cat.slug}
                    className={`w-3.5 h-3.5 shrink-0 ${
                      selected ? "text-white" : "text-stone-400"
                    }`}
                  />
                  <span className="truncate">{cat.name}</span>
                </span>
                <span className="text-[10px] opacity-75 shrink-0 ml-1">
                  {(cat.product_count || 0).toLocaleString("en-IN")}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {subcategories.length > 0 && (
        <div className="bg-white rounded-2xl border border-stone-200/90 p-4 shadow-2xs">
          <h3 className="text-xs font-black uppercase tracking-wider text-stone-900 mb-3">
            {activeCategoryObj?.name} Subcategories
          </h3>
          <div className="flex flex-wrap gap-1.5 max-h-56 overflow-y-auto pr-1">
            <button
              onClick={() => updateParams({ subcategory: null })}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                urlSubcategory === "all"
                  ? "bg-[#114021] text-white"
                  : "bg-stone-100 text-stone-700 hover:bg-stone-200"
              }`}
            >
              All
            </button>
            {subcategories.map((sub) => (
              <button
                key={sub.slug}
                onClick={() => {
                  updateParams({ subcategory: sub.slug });
                  setMobileFiltersOpen(false);
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                  urlSubcategory.toLowerCase() === sub.slug.toLowerCase()
                    ? "bg-[#9a4615] text-white font-bold"
                    : "bg-stone-100 text-stone-700 hover:bg-stone-200"
                }`}
              >
                {sub.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-stone-200/90 p-4 shadow-2xs">
        <h3 className="text-xs font-black uppercase tracking-wider text-stone-900 mb-3">
          Price Range (৳ BDT)
        </h3>
        <form onSubmit={handlePriceApply} className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              min="0"
              placeholder="Min ৳"
              value={minPriceInput}
              onChange={(e) => setMinPriceInput(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-300 focus:outline-none focus:border-[#114021]"
            />
            <input
              type="number"
              min="0"
              placeholder="Max ৳"
              value={maxPriceInput}
              onChange={(e) => setMaxPriceInput(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-300 focus:outline-none focus:border-[#114021]"
            />
          </div>
          <button
            type="submit"
            className="w-full py-1.5 rounded-lg bg-stone-900 hover:bg-[#114021] text-white text-xs font-bold transition cursor-pointer"
          >
            Apply Price Filter
          </button>
        </form>
      </div>

      <div className="bg-white rounded-2xl border border-stone-200/90 p-4 shadow-2xs">
        <label className="flex items-center justify-between cursor-pointer">
          <span className="text-xs font-bold text-stone-800">In Stock Only</span>
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => {
              const checked = e.target.checked;
              setInStockOnly(checked);
              updateParams({ inStock: checked ? "1" : null });
            }}
            className="rounded text-[#9a4615] focus:ring-[#9a4615] w-4 h-4"
          />
        </label>
      </div>

      {brands.length > 0 && (
        <div className="bg-white rounded-2xl border border-stone-200/90 p-4 shadow-2xs">
          <h3 className="text-xs font-black uppercase tracking-wider text-stone-900 mb-3">
            Brands
          </h3>
          <div className="space-y-1 max-h-60 overflow-y-auto pr-1">
            {brands.map((b) => {
              const isSelected = urlBrand.toLowerCase() === b.name.toLowerCase();
              return (
                <button
                  key={b.name}
                  onClick={() => {
                    updateParams({ brand: isSelected ? null : b.name });
                    setMobileFiltersOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition cursor-pointer ${
                    isSelected
                      ? "bg-[#2a7221] text-white font-bold"
                      : "text-stone-700 hover:bg-stone-100 font-medium"
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    <span
                      className={`w-3.5 h-3.5 rounded border flex items-center justify-center ${
                        isSelected
                          ? "border-white bg-white/20"
                          : "border-stone-300"
                      }`}
                    >
                      {isSelected && <Check className="w-2.5 h-2.5" />}
                    </span>
                    <span className="truncate">{b.name}</span>
                  </span>
                  <span className="text-[10px] opacity-70">{b.count}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <div className="bg-white rounded-2xl border border-stone-200/90 p-4 sm:p-5 mb-6 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center flex-wrap gap-1.5 text-xs text-stone-400 mb-1">
            <Link href="/" className="hover:text-[#2a7221] font-medium">
              Home
            </Link>
            <span>/</span>
            <Link href="/shop" className="hover:text-[#2a7221] font-medium">
              Catalog
            </Link>
            {activeCategoryObj && (
              <>
                <span>/</span>
                <span className="text-stone-800 font-bold">
                  {activeCategoryObj.name}
                </span>
              </>
            )}
            {urlSubcategory !== "all" && (
              <>
                <span>/</span>
                <span className="text-[#9a4615] font-bold capitalize">
                  {urlSubcategory.replace(/-/g, " ")}
                </span>
              </>
            )}
          </div>

          <h1 className="text-xl sm:text-2xl font-black text-stone-900 tracking-tight">
            {activeCategoryObj
              ? `${activeCategoryObj.name} Price in Bangladesh`
              : urlSearch
              ? `Smart Search Results for "${urlSearch}"`
              : "Complete Star Tech Product Catalog"}
          </h1>
          {activeCategoryObj?.description && (
            <p className="text-xs text-stone-500 mt-0.5">
              {activeCategoryObj.description}
            </p>
          )}
        </div>

        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-orange-50 border border-orange-200/80 text-[#9a4615] text-xs font-extrabold shrink-0">
          <BadgePercent className="w-4 h-4 text-[#9a4615]" />
          <span>All Prices Show Flat 13% Instant Discount</span>
        </div>
      </div>

      {subcategories.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-3 mb-4">
          <button
            onClick={() => updateParams({ subcategory: null })}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition cursor-pointer ${
              urlSubcategory === "all"
                ? "bg-[#114021] text-white shadow-2xs"
                : "bg-white text-stone-700 border border-stone-200 hover:border-[#9a4615]"
            }`}
          >
            All {activeCategoryObj?.name}
          </button>
          {subcategories.map((sub) => (
            <button
              key={sub.slug}
              onClick={() => updateParams({ subcategory: sub.slug })}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                urlSubcategory.toLowerCase() === sub.slug.toLowerCase()
                  ? "bg-[#9a4615] text-white font-bold shadow-2xs"
                  : "bg-white text-stone-700 border border-stone-200 hover:border-[#9a4615]"
              }`}
            >
              {sub.name}
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="hidden lg:block lg:col-span-3 sticky top-28">
          {FilterSidebarContent}
        </aside>

        {mobileFiltersOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-stone-950/60 backdrop-blur-xs"
              onClick={() => setMobileFiltersOpen(false)}
            />
            <div className="relative w-80 max-w-[85vw] bg-[#faf8f4] h-full overflow-y-auto p-4 z-10 shadow-2xl">
              <div className="flex items-center justify-between mb-4 pb-2 border-b border-stone-200">
                <span className="font-black text-sm text-stone-900 flex items-center gap-1.5">
                  <Filter className="w-4 h-4 text-[#9a4615]" />
                  Filters & Categories
                </span>
                <button
                  onClick={() => setMobileFiltersOpen(false)}
                  className="p-1.5 rounded-lg bg-white text-stone-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {FilterSidebarContent}
            </div>
          </div>
        )}

        <div className="lg:col-span-9 space-y-4">
          <div className="bg-white rounded-2xl border border-stone-200/90 p-3.5 shadow-2xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-1">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="lg:hidden px-3 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold text-xs flex items-center gap-1.5 shrink-0"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Filters</span>
              </button>

              <form onSubmit={handleSearchForm} className="relative flex-1 max-w-md">
                <input
                  type="text"
                  placeholder="Smart filter by model, spec, brand, SKU..."
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  className="w-full pl-9 pr-8 py-2 text-xs rounded-xl bg-stone-50 border border-stone-200 focus:bg-white focus:border-[#114021] focus:outline-none"
                />
                <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-2.5" />
                {searchInput && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchInput("");
                      updateParams({ search: null });
                    }}
                    className="absolute right-2.5 top-2 text-stone-400 hover:text-stone-700"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </form>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-3 text-xs">
              <span className="text-stone-500 font-medium whitespace-nowrap">
                <strong className="text-stone-900">
                  {pagination.total.toLocaleString("en-IN")}
                </strong>{" "}
                items
              </span>

              <div className="flex items-center gap-1.5">
                <span className="text-stone-400 font-medium hidden sm:inline">
                  Sort:
                </span>
                <select
                  value={urlSort}
                  onChange={(e) => updateParams({ sort: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 text-xs font-bold text-stone-800 focus:outline-none focus:border-[#114021] cursor-pointer"
                >
                  <option value="featured">Smart Relevance</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="savings-desc">Biggest 13% Savings</option>
                  <option value="name-asc">Name: A to Z</option>
                </select>
              </div>
            </div>
          </div>

          {hasActiveFilters && (
            <div className="flex items-center flex-wrap gap-2 text-xs">
              {activeCategoryObj && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-[#114021] border border-emerald-200 font-bold">
                  Category: {activeCategoryObj.name}
                  <button
                    onClick={() => updateParams({ category: null, subcategory: null })}
                    className="hover:text-rose-600 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              {urlSubcategory !== "all" && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-50 text-[#9a4615] border border-orange-200 font-bold">
                  Sub: {urlSubcategory}
                  <button
                    onClick={() => updateParams({ subcategory: null })}
                    className="hover:text-rose-600 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              {urlBrand !== "all" && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-stone-200 text-stone-800 font-bold">
                  Brand: {urlBrand}
                  <button
                    onClick={() => updateParams({ brand: null })}
                    className="hover:text-rose-600 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              {urlSearch && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-stone-200 text-stone-800 font-bold">
                  Query: &ldquo;{urlSearch}&rdquo;
                  <button
                    onClick={() => {
                      setSearchInput("");
                      updateParams({ search: null });
                    }}
                    className="hover:text-rose-600 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              <button
                onClick={clearAllFilters}
                className="text-xs font-bold text-rose-600 hover:underline px-2 cursor-pointer"
              >
                Clear All
              </button>
            </div>
          )}

          {loading ? (
            <div className="bg-white rounded-3xl border border-stone-200/80 py-24 text-center space-y-3">
              <Loader2 className="w-8 h-8 text-[#9a4615] animate-spin mx-auto" />
              <p className="text-stone-500 text-xs font-semibold">
                Loading discounted tech catalog...
              </p>
            </div>
          ) : products.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-stone-200 space-y-3">
              <div className="w-14 h-14 bg-stone-100 text-stone-400 rounded-2xl flex items-center justify-center mx-auto">
                <Search className="w-6 h-6" />
              </div>
              <h3 className="text-base font-black text-stone-900">
                No matching products found
              </h3>
              <p className="text-stone-500 text-xs max-w-sm mx-auto">
                Try clearing one of your active filters or searching with a broader model keyword.
              </p>
              <button
                onClick={clearAllFilters}
                className="px-5 py-2.5 bg-[#114021] hover:bg-[#9a4615] text-white rounded-xl text-xs font-bold transition cursor-pointer"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3.5 sm:gap-4">
                {products.map((prod) => (
                  <ProductCard
                    key={prod.id}
                    product={prod}
                    onOpenDetails={(p) => setActiveModalProduct(p)}
                  />
                ))}
              </div>

              {pagination.totalPages > 1 && (
                <div className="bg-white rounded-2xl border border-stone-200/90 p-4 flex flex-col sm:flex-row items-center justify-between gap-4 mt-6">
                  <p className="text-xs text-stone-500 font-medium">
                    Showing page{" "}
                    <strong className="text-stone-900">{pagination.page}</strong> of{" "}
                    <strong className="text-stone-900">
                      {pagination.totalPages}
                    </strong>{" "}
                    ({pagination.total.toLocaleString("en-IN")} total products)
                  </p>

                  <div className="flex items-center gap-1.5 flex-wrap justify-center">
                    <button
                      disabled={pagination.page <= 1}
                      onClick={() =>
                        updateParams({ page: String(pagination.page - 1) })
                      }
                      className="px-3 py-1.5 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 text-xs font-bold text-stone-700 disabled:opacity-40 flex items-center gap-1 cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      <span>Prev</span>
                    </button>

                    {getPageNumbers().map((pg, idx) =>
                      pg === "..." ? (
                        <span
                          key={`dots-${idx}`}
                          className="px-2 text-xs text-stone-400 font-bold"
                        >
                          ...
                        </span>
                      ) : (
                        <button
                          key={pg}
                          onClick={() => updateParams({ page: String(pg) })}
                          className={`min-w-[34px] h-8 px-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                            pg === pagination.page
                              ? "bg-[#9a4615] text-white shadow-xs"
                              : "bg-white border border-stone-200 text-stone-700 hover:bg-stone-100"
                          }`}
                        >
                          {pg}
                        </button>
                      )
                    )}

                    <button
                      disabled={pagination.page >= pagination.totalPages}
                      onClick={() =>
                        updateParams({ page: String(pagination.page + 1) })
                      }
                      className="px-3 py-1.5 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 text-xs font-bold text-stone-700 disabled:opacity-40 flex items-center gap-1 cursor-pointer"
                    >
                      <span>Next</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <ProductDetailsModal
        product={activeModalProduct}
        onClose={() => setActiveModalProduct(null)}
      />
    </div>
  );
}

export default function ShopPage() {
  return (
    <div className="min-h-screen bg-[#faf8f4] flex flex-col">
      <Header />
      <CartDrawer />
      <main className="flex-1">
        <Suspense
          fallback={
            <div className="p-16 text-center text-xs text-stone-500">
              Loading product catalog...
            </div>
          }
        >
          <ShopContent />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
