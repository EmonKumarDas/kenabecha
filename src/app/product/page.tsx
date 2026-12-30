"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import {
  ShoppingCart,
  Zap,
  Plus,
  Minus,
  Check,
  ShieldCheck,
  Truck,
  BadgePercent,
  ChevronRight,
  Loader2,
  RotateCcw,
  CheckCircle2,
} from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import CartDrawer from "@/components/CartDrawer";
import ProductCard from "@/components/ProductCard";
import ProductDetailsModal from "@/components/ProductDetailsModal";
import TechImage from "@/components/TechImage";
import { Product } from "@/lib/types";
import { useCart } from "@/context/CartContext";
import { getProductBySlug } from "@/lib/catalogClient";
import {
  formatBDT,
  getCableMeterInfo,
  getSavingsInfo,
  parseGallery,
  parseKeyFeatures,
} from "@/lib/format";

function ProductViewContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const slug = searchParams.get("slug") || "";
  const { addToCart, setIsCartOpen } = useCart();

  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [loadedSlug, setLoadedSlug] = useState<string | null>(null);
  const [selectedImage, setSelectedImage] = useState<string>("");
  const [quantity, setQuantity] = useState(1);
  const [selectedMeters, setSelectedMeters] = useState<number | null>(null);
  const [added, setAdded] = useState(false);
  const [modalProduct, setModalProduct] = useState<Product | null>(null);

  const loading = Boolean(slug) && loadedSlug !== slug;

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    getProductBySlug(slug)
      .then(({ product: p, related: rel }) => {
        if (cancelled) return;
        setProduct(p);
        setRelated(rel);
        setSelectedImage(p?.image_url || "");
        setSelectedMeters(null);
      })
      .finally(() => {
        if (!cancelled) setLoadedSlug(slug);
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center py-28">
        <Loader2 className="w-9 h-9 text-[#9a4615] animate-spin mb-3" />
        <p className="text-xs font-bold text-stone-500">
          Loading product details...
        </p>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-4">
        <h1 className="text-2xl font-black text-stone-900">Product Not Found</h1>
        <p className="text-xs sm:text-sm text-stone-500">
          The requested product could not be found in our catalog.
        </p>
        <Link
          href="/shop"
          className="inline-block px-6 py-3 rounded-xl bg-[#114021] text-white font-bold text-xs"
        >
          Back to Full Catalog
        </Link>
      </div>
    );
  }

  const isOutOfStock = product.stock <= 0 || product.price <= 0;
  const { originalPrice, discountedPrice, savedAmount, percent } = getSavingsInfo(
    product.price,
    product.compare_price
  );
  const cableInfo = getCableMeterInfo(product);
  const activeMeters = cableInfo.isMeterCable
    ? Math.min(cableInfo.totalMeters, Math.max(1, selectedMeters ?? cableInfo.totalMeters))
    : 1;
  const unitPrice =
    cableInfo.isMeterCable && activeMeters < cableInfo.totalMeters
      ? Math.round(cableInfo.pricePerMeter * activeMeters)
      : discountedPrice;
  const cartItemId =
    cableInfo.isMeterCable && activeMeters < cableInfo.totalMeters
      ? `${product.id}__${activeMeters}m`
      : product.id;
  const cartItemName =
    cableInfo.isMeterCable && activeMeters < cableInfo.totalMeters
      ? `${product.name} (${activeMeters} Meter)`
      : product.name;

  const gallery = parseGallery(product.gallery_urls, product.image_url);
  const keyFeatures = parseKeyFeatures(product.key_features, product.description);

  const handleAddToCart = () => {
    if (isOutOfStock) return;
    addToCart(
      {
        id: cartItemId,
        name: cartItemName,
        slug: product.slug,
        price: unitPrice,
        compare_price:
          cableInfo.isMeterCable && activeMeters < cableInfo.totalMeters
            ? unitPrice
            : originalPrice,
        image_url: product.image_url,
        stock: product.stock,
        sku: product.sku || undefined,
      },
      quantity
    );
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  };

  const handleBuyNow = () => {
    if (isOutOfStock) return;
    addToCart(
      {
        id: cartItemId,
        name: cartItemName,
        slug: product.slug,
        price: unitPrice,
        compare_price:
          cableInfo.isMeterCable && activeMeters < cableInfo.totalMeters
            ? unitPrice
            : originalPrice,
        image_url: product.image_url,
        stock: product.stock,
        sku: product.sku || undefined,
      },
      quantity
    );
    setIsCartOpen(false);
    router.push("/checkout");
  };

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-6 sm:py-8 w-full space-y-8">
      <nav className="flex items-center flex-wrap gap-1.5 text-xs text-stone-500">
        <Link href="/" className="hover:text-[#2a7221] font-medium">
          Home
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
        <Link href="/shop" className="hover:text-[#2a7221] font-medium">
          Catalog
        </Link>
        {product.category_slug && (
          <>
            <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
            <Link
              href={`/shop?category=${product.category_slug}`}
              className="hover:text-[#2a7221] font-semibold text-stone-700"
            >
              {product.category_name}
            </Link>
          </>
        )}
        <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
        <span className="text-stone-900 font-bold truncate max-w-xs sm:max-w-md">
          {product.name}
        </span>
      </nav>

      <div className="bg-white rounded-3xl border border-stone-200/90 p-5 sm:p-8 shadow-xs grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-4">
          <div className="relative aspect-square w-full rounded-2xl border border-stone-100 bg-white p-4 sm:p-6 flex items-center justify-center">
            {savedAmount > 0 && percent > 0 && (
              <span className="absolute top-3 left-3 sm:top-4 sm:left-4 bg-[#9a4615] text-white text-xs font-black px-3 py-1 rounded-full shadow-xs">
                -{percent}% OFF
              </span>
            )}
            <div className="w-full h-full max-w-[380px] max-h-[380px] flex items-center justify-center">
              <TechImage
                src={selectedImage || product.image_url}
                alt={product.name}
                priority
              />
            </div>
          </div>

          {gallery.length > 1 && (
            <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
              {gallery.map((imgUrl, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedImage(imgUrl)}
                  className={`w-16 h-16 rounded-xl border-2 p-1.5 bg-white shrink-0 transition cursor-pointer ${
                    (selectedImage || product.image_url) === imgUrl
                      ? "border-[#9a4615] shadow-xs"
                      : "border-stone-200 hover:border-stone-400"
                  }`}
                >
                  <TechImage src={imgUrl} alt={`${product.name} view ${idx + 1}`} />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {product.brand && (
                <span className="px-3 py-1 rounded-full bg-stone-100 text-stone-800 font-bold">
                  Brand: <strong className="text-stone-950">{product.brand}</strong>
                </span>
              )}
              <span
                className={`px-3 py-1 rounded-full font-bold ${
                  isOutOfStock
                    ? "bg-rose-50 text-rose-700 border border-rose-200"
                    : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                }`}
              >
                Status: {isOutOfStock ? "Out of Stock" : "In Stock"}
              </span>
              {product.sku && (
                <span className="px-3 py-1 rounded-full bg-stone-100 text-stone-600 font-mono font-semibold">
                  Code: {product.sku}
                </span>
              )}
            </div>

            <h1 className="text-xl sm:text-3xl font-black text-stone-900 leading-snug tracking-tight">
              {product.name}
            </h1>

            <div className="rounded-2xl bg-gradient-to-r from-orange-50/90 via-white to-emerald-50/50 border border-orange-200/80 p-4 sm:p-5 price-num">
              <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <div>
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#9a4615] block">
                    Kenabecha Price
                  </span>
                  <span className="text-3xl sm:text-4xl font-black text-[#9a4615]">
                    {formatBDT(discountedPrice)}
                  </span>
                </div>

                {savedAmount > 0 && (
                  <>
                    <div className="border-l border-stone-200 pl-4">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-stone-400 block">
                        Official Retail Price
                      </span>
                      <span className="text-lg font-bold text-stone-400 line-through">
                        {formatBDT(originalPrice)}
                      </span>
                    </div>

                    <div className="ml-auto">
                      <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-black shadow-xs">
                        <BadgePercent className="w-4 h-4" />
                        You Save {formatBDT(savedAmount)} (-{percent}%)
                      </span>
                    </div>
                  </>
                )}
              </div>
            </div>

            {keyFeatures.length > 0 && (
              <div className="space-y-2 pt-1">
                <h3 className="text-xs font-black uppercase tracking-wider text-stone-500">
                  Key Features & Specifications
                </h3>
                <ul className="space-y-1.5 text-xs sm:text-sm text-stone-700">
                  {keyFeatures.map((feat, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#9a4615] shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="pt-5 border-t border-stone-200 space-y-4">
            {cableInfo.isMeterCable && (
              <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-black text-[#114021]">
                      Select Cable Length (Meters)
                    </p>
                    <p className="text-[11px] text-stone-600">
                      {formatBDT(cableInfo.pricePerMeter)} / meter • Full box {cableInfo.totalMeters}m ({formatBDT(discountedPrice)})
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={1}
                      max={cableInfo.totalMeters}
                      value={activeMeters}
                      onChange={(e) => {
                        const val = Math.max(
                          1,
                          Math.min(cableInfo.totalMeters, Number(e.target.value) || 1)
                        );
                        setSelectedMeters(val);
                      }}
                      className="w-20 px-2.5 py-1.5 rounded-lg border border-emerald-300 bg-white text-xs font-black text-[#114021] text-center"
                    />
                    <span className="text-xs font-bold text-stone-600">m</span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {cableInfo.presets.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setSelectedMeters(m)}
                      className={`px-3 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                        activeMeters === m
                          ? "bg-[#114021] text-white"
                          : "bg-white text-stone-700 border border-stone-200 hover:border-[#114021]"
                      }`}
                    >
                      {m === cableInfo.totalMeters ? `Full Box (${m}m)` : `${m}m`}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center border border-stone-300 rounded-xl bg-stone-50 p-1">
                <button
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1 || isOutOfStock}
                  className="p-2 text-stone-600 hover:text-stone-950 disabled:opacity-30 cursor-pointer"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-10 text-center font-black text-sm text-stone-900">
                  {quantity}
                </span>
                <button
                  onClick={() =>
                    setQuantity((q) => Math.min(product.stock || 99, q + 1))
                  }
                  disabled={quantity >= (product.stock || 99) || isOutOfStock}
                  className="p-2 text-stone-600 hover:text-stone-950 disabled:opacity-30 cursor-pointer"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleBuyNow}
                disabled={isOutOfStock}
                className="flex-1 min-w-[170px] py-3.5 px-6 rounded-xl bg-[#9a4615] hover:bg-[#7f3810] disabled:bg-stone-200 disabled:text-stone-400 text-white font-black text-sm shadow-lg flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <Zap className="w-4 h-4 fill-white" />
                <span>Buy Now ({formatBDT(unitPrice * quantity)})</span>
              </button>

              <button
                type="button"
                onClick={handleAddToCart}
                disabled={isOutOfStock}
                className={`py-3.5 px-6 rounded-xl font-black text-sm flex items-center justify-center gap-2 transition cursor-pointer ${
                  added
                    ? "bg-emerald-600 text-white"
                    : "bg-[#114021] hover:bg-[#2a7221] text-white"
                }`}
              >
                {added ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Added!</span>
                  </>
                ) : (
                  <>
                    <ShoppingCart className="w-4 h-4" />
                    <span>Add to Cart</span>
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1 text-xs">
              <div className="flex items-center gap-2 p-2.5 rounded-xl bg-stone-50 border border-stone-200/70 text-stone-700 font-semibold">
                <Truck className="w-4 h-4 text-[#2a7221] shrink-0" />
                <span>64-District Express COD</span>
              </div>
              <div className="flex items-center gap-2 p-2.5 rounded-xl bg-stone-50 border border-stone-200/70 text-stone-700 font-semibold">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Authentic Brand Warranty</span>
              </div>
              <div className="flex items-center gap-2 p-2.5 rounded-xl bg-stone-50 border border-stone-200/70 text-stone-700 font-semibold">
                <RotateCcw className="w-4 h-4 text-[#9a4615] shrink-0" />
                <span>Easy Replacement Support</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg sm:text-2xl font-black text-stone-900">
              Related Products
            </h2>
            {product.category_slug && (
              <Link
                href={`/shop?category=${product.category_slug}`}
                className="text-xs font-bold text-[#9a4615] hover:underline"
              >
                View More →
              </Link>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4">
            {related.slice(0, 4).map((rel) => (
              <ProductCard
                key={rel.id}
                product={rel}
                onOpenDetails={(p) => setModalProduct(p)}
              />
            ))}
          </div>
        </section>
      )}

      <ProductDetailsModal
        product={modalProduct}
        onClose={() => setModalProduct(null)}
      />
    </div>
  );
}

export default function ProductPage() {
  return (
    <div className="min-h-screen bg-[#faf8f4] flex flex-col">
      <Header />
      <CartDrawer />
      <main className="flex-1">
        <Suspense
          fallback={
            <div className="py-24 text-center text-xs text-stone-500">
              Loading product...
            </div>
          }
        >
          <ProductViewContent />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
