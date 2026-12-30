"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  X,
  ShoppingCart,
  Plus,
  Minus,
  Check,
  ShieldCheck,
  Truck,
  ExternalLink,
  BadgePercent,
  Zap,
} from "lucide-react";
import { Product } from "@/lib/types";
import { useCart } from "@/context/CartContext";
import { formatBDT, getCableMeterInfo, getSavingsInfo, parseKeyFeatures } from "@/lib/format";
import TechImage from "./TechImage";

interface ProductDetailsModalProps {
  product: Product | null;
  onClose: () => void;
}

export default function ProductDetailsModal({
  product,
  onClose,
}: ProductDetailsModalProps) {
  const { addToCart, setIsCartOpen } = useCart();
  const router = useRouter();
  const [quantity, setQuantity] = useState(1);
  const [selectedMeters, setSelectedMeters] = useState<number | null>(null);
  const [added, setAdded] = useState(false);

  if (!product) return null;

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
  const features = parseKeyFeatures(product.key_features, product.description);

  const handleAdd = () => {
    if (isOutOfStock) return;
    addToCart(
      {
        id:
          cableInfo.isMeterCable && activeMeters < cableInfo.totalMeters
            ? `${product.id}__${activeMeters}m`
            : product.id,
        name:
          cableInfo.isMeterCable && activeMeters < cableInfo.totalMeters
            ? `${product.name} (${activeMeters} Meter)`
            : product.name,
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
    setTimeout(() => {
      setAdded(false);
      onClose();
    }, 900);
  };

  const handleBuyNow = () => {
    if (isOutOfStock) return;
    addToCart(
      {
        id:
          cableInfo.isMeterCable && activeMeters < cableInfo.totalMeters
            ? `${product.id}__${activeMeters}m`
            : product.id,
        name:
          cableInfo.isMeterCable && activeMeters < cableInfo.totalMeters
            ? `${product.name} (${activeMeters} Meter)`
            : product.name,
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
    onClose();
    router.push("/checkout");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      <div className="relative bg-white rounded-3xl max-w-3xl w-full overflow-hidden shadow-2xl border border-stone-200 z-10 animate-scale-in">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-20 p-2 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-full transition cursor-pointer"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-12">
          <div className="md:col-span-5 bg-white border-b md:border-b-0 md:border-r border-stone-100 p-6 flex flex-col items-center justify-center relative">
            <span className="absolute top-4 left-4 bg-gradient-to-r from-[#9a4615] to-[#d95d16] text-white text-xs font-black px-3 py-1 rounded-full shadow-xs">
              -{percent}% OFF
            </span>
            <div className="w-full aspect-square max-w-[260px] flex items-center justify-center">
              <TechImage src={product.image_url} alt={product.name} />
            </div>
          </div>

          <div className="md:col-span-7 p-6 sm:p-7 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2 text-xs">
                <span className="font-bold px-2.5 py-0.5 rounded-md bg-emerald-50 text-[#114021] border border-emerald-200">
                  {product.category_name || "Tech Hardware"}
                </span>
                {product.brand && (
                  <span className="font-bold px-2.5 py-0.5 rounded-md bg-[#faf8f4] text-stone-700 border border-stone-200">
                    Brand: {product.brand}
                  </span>
                )}
                {product.sku && (
                  <span className="text-stone-400 font-mono">{product.sku}</span>
                )}
              </div>

              <h2 className="text-lg sm:text-xl font-black text-stone-900 leading-snug mb-3">
                {product.name}
              </h2>

              <div className="p-3.5 rounded-2xl bg-[#faf8f4] border border-stone-200/90 mb-4 price-num">
                <div className="flex items-baseline flex-wrap gap-3">
                  <span className="text-2xl font-black text-[#9a4615]">
                    {formatBDT(discountedPrice)}
                  </span>
                  {savedAmount > 0 && (
                    <>
                      <span className="text-sm text-stone-400 line-through font-semibold">
                        Official: {formatBDT(originalPrice)}
                      </span>
                      <span className="text-xs bg-emerald-100 text-[#114021] px-2.5 py-0.5 rounded-full font-extrabold">
                        Save {formatBDT(savedAmount)} (-{percent}%)
                      </span>
                    </>
                  )}
                </div>
              </div>

              {features.length > 0 && (
                <div className="mb-4">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-stone-400 mb-2">
                    Key Features
                  </h4>
                  <ul className="space-y-1.5 text-xs text-stone-700">
                    {features.map((f, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#2a7221] mt-1.5 shrink-0" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="space-y-3 pt-4 border-t border-stone-100">
              {cableInfo.isMeterCable && (
                <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-black text-[#114021]">
                      Cable Length ({formatBDT(cableInfo.pricePerMeter)}/m)
                    </span>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        min={1}
                        max={cableInfo.totalMeters}
                        value={activeMeters}
                        onChange={(e) =>
                          setSelectedMeters(
                            Math.max(
                              1,
                              Math.min(cableInfo.totalMeters, Number(e.target.value) || 1)
                            )
                          )
                        }
                        className="w-16 px-2 py-1 rounded border border-emerald-300 bg-white text-xs font-black text-center"
                      />
                      <span className="font-bold text-stone-600">m</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {cableInfo.presets.map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setSelectedMeters(m)}
                        className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                          activeMeters === m
                            ? "bg-[#114021] text-white"
                            : "bg-white text-stone-700 border border-stone-200"
                        }`}
                      >
                        {m === cableInfo.totalMeters ? `Full (${m}m)` : `${m}m`}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center gap-3">
                <div className="flex items-center border border-stone-300 rounded-xl bg-[#faf8f4] p-1">
                  <button
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    disabled={quantity <= 1 || isOutOfStock}
                    className="p-1.5 text-stone-600 hover:text-[#114021] disabled:opacity-30 cursor-pointer"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-8 text-center font-bold text-sm text-stone-900">
                    {quantity}
                  </span>
                  <button
                    onClick={() =>
                      setQuantity((q) => Math.min(product.stock || 99, q + 1))
                    }
                    disabled={quantity >= (product.stock || 99) || isOutOfStock}
                    className="p-1.5 text-stone-600 hover:text-[#114021] disabled:opacity-30 cursor-pointer"
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleBuyNow}
                  disabled={isOutOfStock}
                  className="flex-1 py-3 px-4 rounded-xl font-black text-xs sm:text-sm transition flex items-center justify-center gap-1.5 shadow-md cursor-pointer bg-gradient-to-r from-[#9a4615] to-[#d95d16] hover:from-[#7f3810] hover:to-[#b84c0f] disabled:bg-stone-200 disabled:text-stone-400 text-white"
                >
                  <Zap className="w-4 h-4 fill-white" />
                  <span>Buy Now</span>
                </button>

                <button
                  type="button"
                  onClick={handleAdd}
                  disabled={isOutOfStock}
                  className={`flex-1 py-3 px-4 rounded-xl font-black text-xs sm:text-sm transition flex items-center justify-center gap-1.5 shadow-md cursor-pointer ${
                    isOutOfStock
                      ? "bg-stone-200 text-stone-400 cursor-not-allowed"
                      : added
                      ? "bg-[#2a7221] text-white"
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

              <div className="flex items-center justify-between pt-1 text-xs">
                <div className="flex items-center gap-4 text-stone-500 font-medium">
                  <span className="flex items-center gap-1">
                    <BadgePercent className="w-3.5 h-3.5 text-[#9a4615]" />
                    Authentic Stock
                  </span>
                  <span className="flex items-center gap-1">
                    <Truck className="w-3.5 h-3.5 text-[#2a7221]" />
                    64-District COD
                  </span>
                  <span className="hidden sm:flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#114021]" />
                    Official Warranty
                  </span>
                </div>

                <Link
                  href={`/product?slug=${encodeURIComponent(product.slug)}`}
                  onClick={onClose}
                  className="text-[#114021] hover:text-[#9a4615] font-bold inline-flex items-center gap-1"
                >
                  <span>Full Specifications</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
