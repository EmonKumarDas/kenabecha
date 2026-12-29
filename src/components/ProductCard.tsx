"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ShoppingCart, Check, Eye } from "lucide-react";
import { Product } from "@/lib/types";
import { useCart } from "@/context/CartContext";
import { formatBDT, getSavingsInfo, parseKeyFeatures } from "@/lib/format";
import TechImage from "./TechImage";

interface ProductCardProps {
  product: Product;
  onOpenDetails?: (product: Product) => void;
  index?: number;
  compact?: boolean;
}

export default function ProductCard({
  product,
  onOpenDetails,
  compact = false,
}: ProductCardProps) {
  const { addToCart } = useCart();
  const [added, setAdded] = useState(false);

  const isOutOfStock = product.stock <= 0 || product.price <= 0;
  const { originalPrice, discountedPrice, savedAmount, percent } = getSavingsInfo(
    product.price,
    product.compare_price
  );
  const features = parseKeyFeatures(product.key_features, product.description).slice(0, 3);

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isOutOfStock) return;

    addToCart({
      id: product.id,
      name: product.name,
      slug: product.slug,
      price: discountedPrice,
      compare_price: originalPrice,
      image_url: product.image_url,
      stock: product.stock,
      sku: product.sku || undefined,
    });

    setAdded(true);
    setTimeout(() => setAdded(false), 1300);
  };

  const handleQuickView = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (onOpenDetails) onOpenDetails(product);
  };

  return (
    <div className="group bg-white rounded-2xl border border-stone-200/90 hover:border-[#2a7221]/60 tech-card-hover flex flex-col justify-between overflow-hidden relative">
      {/* Top Discount Ribbon & Quick View */}
      <div className="px-3 pt-3 flex items-center justify-between gap-1 z-10">
        {savedAmount > 0 ? (
          <span className="inline-flex items-center gap-1 bg-gradient-to-r from-[#9a4615] to-[#d95d16] text-white text-[10px] font-extrabold px-2.5 py-0.5 rounded-full shadow-2xs price-num">
            Save {formatBDT(savedAmount)} (-{percent}%)
          </span>
        ) : (
          <span className="inline-flex items-center bg-[#9a4615] text-white text-[10px] font-extrabold px-2.5 py-0.5 rounded-full">
            -13% OFF
          </span>
        )}

        {onOpenDetails && (
          <button
            type="button"
            onClick={handleQuickView}
            title="Quick View Specs"
            className="p-1.5 rounded-lg bg-[#faf8f4] hover:bg-[#114021] text-stone-600 hover:text-white transition opacity-85 group-hover:opacity-100 cursor-pointer border border-stone-200/60"
            aria-label="Quick view"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Product Image */}
      <Link
        href={`/product?slug=${encodeURIComponent(product.slug)}`}
        className="block relative aspect-square w-full p-4 sm:p-5 bg-white flex items-center justify-center overflow-hidden"
      >
        <div className="w-full h-full flex items-center justify-center group-hover:scale-105 transition-transform duration-300">
          <TechImage src={product.image_url} alt={product.name} />
        </div>

        {isOutOfStock && (
          <div className="absolute inset-0 bg-stone-900/45 backdrop-blur-[1px] flex items-center justify-center">
            <span className="bg-stone-900 text-white text-[11px] font-bold px-3 py-1 rounded-full">
              {product.status_text || "Out of Stock"}
            </span>
          </div>
        )}
      </Link>

      {/* Content & Specs */}
      <div className="px-3.5 sm:px-4 pb-3.5 sm:pb-4 flex-1 flex flex-col justify-between border-t border-stone-100 pt-3">
        <div>
          <div className="flex items-center justify-between gap-1 text-[10px] font-bold uppercase tracking-wider text-stone-400 mb-1">
            <span className="text-[#2a7221] truncate">
              {product.brand || product.category_name || "Official"}
            </span>
            {product.category_name && (
              <span className="truncate text-stone-400">{product.category_name}</span>
            )}
          </div>

          <Link href={`/product?slug=${encodeURIComponent(product.slug)}`}>
            <h3
              className="text-xs sm:text-[13px] font-bold text-stone-900 line-clamp-2 leading-snug group-hover:text-[#114021] transition-colors min-h-[2.25rem]"
              title={product.name}
            >
              {product.name}
            </h3>
          </Link>

          {!compact && features.length > 0 && (
            <ul className="mt-2 space-y-0.5 text-[11px] text-stone-500 border-t border-stone-100 pt-2">
              {features.slice(0, 2).map((feat, idx) => (
                <li key={idx} className="truncate flex items-center gap-1.5">
                  <span className="w-1 h-1 rounded-full bg-[#2a7221]/60 shrink-0" />
                  <span className="truncate">{feat}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* 13% Discount Price Block + Buy CTA */}
        <div className="mt-3 pt-2.5 border-t border-stone-100">
          <div className="flex items-baseline flex-wrap gap-x-2 gap-y-0.5 price-num mb-2.5">
            <span className="text-base sm:text-lg font-black text-[#9a4615] tracking-tight">
              {formatBDT(discountedPrice)}
            </span>
            {originalPrice > discountedPrice && (
              <span className="text-xs text-stone-400 line-through font-medium">
                {formatBDT(originalPrice)}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleAddToCart}
            disabled={isOutOfStock}
            className={`w-full py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98] ${
              isOutOfStock
                ? "bg-stone-100 text-stone-400 cursor-not-allowed"
                : added
                ? "bg-[#2a7221] text-white"
                : "bg-[#114021] hover:bg-gradient-to-r hover:from-[#9a4615] hover:to-[#d95d16] text-white shadow-2xs"
            }`}
          >
            {added ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Added to Cart</span>
              </>
            ) : (
              <>
                <ShoppingCart className="w-3.5 h-3.5" />
                <span>Buy Now (-13%)</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
