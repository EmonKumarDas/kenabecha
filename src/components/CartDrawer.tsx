"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  X,
  Trash2,
  Plus,
  Minus,
  ShoppingCart,
  ArrowRight,
  Tag,
  CheckCircle2,
  Truck,
  BadgePercent,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { formatBDT, getSavingsInfo } from "@/lib/format";
import TechImage from "./TechImage";

export default function CartDrawer() {
  const {
    cart,
    removeFromCart,
    updateQuantity,
    isCartOpen,
    setIsCartOpen,
    subtotal,
    clearCart,
  } = useCart();
  const { user, signInWithGoogle } = useAuth();
  const router = useRouter();

  const [couponCode, setCouponCode] = useState("");
  const [couponDiscount, setCouponDiscount] = useState<number>(0);
  const [couponMessage, setCouponMessage] = useState<{
    text: string;
    error?: boolean;
  } | null>(null);
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  if (!isCartOpen) return null;

  const FREE_SHIPPING_THRESHOLD = 1500;
  const freeShippingProgress = Math.min(
    100,
    Math.round((subtotal / FREE_SHIPPING_THRESHOLD) * 100)
  );
  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);

  const totalCatalogSavings = cart.reduce((acc, item) => {
    const { savedAmount } = getSavingsInfo(item.price, item.compare_price);
    return acc + savedAmount * item.quantity;
  }, 0);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponCode.trim()) return;

    setApplyingCoupon(true);
    setCouponMessage(null);

    try {
      const res = await fetch("/api/coupon/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: couponCode.trim(), subtotal }),
      });
      const data = await res.json();

      if (data.success) {
        setCouponDiscount(data.coupon.discountAmount);
        setCouponMessage({
          text: `Coupon applied: Extra ${formatBDT(data.coupon.discountAmount)} saved!`,
          error: false,
        });
      } else {
        setCouponDiscount(0);
        setCouponMessage({
          text: data.error || "Invalid coupon code",
          error: true,
        });
      }
    } catch {
      setCouponMessage({ text: "Could not verify coupon", error: true });
    } finally {
      setApplyingCoupon(false);
    }
  };

  const handleProceedToCheckout = () => {
    setIsCartOpen(false);
    router.push("/checkout");
  };

  const finalTotal = Math.max(0, subtotal - couponDiscount);

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      <div
        className="fixed inset-0 bg-black/55 backdrop-blur-xs transition-opacity"
        onClick={() => setIsCartOpen(false)}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white shadow-2xl flex flex-col border-l border-stone-200">
          {/* Forest Green Header */}
          <div className="px-6 py-4 bg-gradient-to-r from-[#092914] to-[#114021] text-white flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <ShoppingCart className="w-5 h-5 text-[#f5820d]" />
              <h2 className="text-base font-black tracking-tight">Shopping Cart</h2>
              <span className="bg-[#d95d16] text-white text-xs px-2 py-0.5 rounded-full font-extrabold">
                {cart.length}
              </span>
            </div>
            <button
              onClick={() => setIsCartOpen(false)}
              className="p-1.5 rounded-lg text-emerald-200 hover:text-white hover:bg-white/10 transition cursor-pointer"
              aria-label="Close cart"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {cart.length > 0 && (
            <div className="bg-[#faf8f4] px-6 py-3 border-b border-stone-200 space-y-2">
              {totalCatalogSavings > 0 && (
                <div className="flex items-center justify-between text-xs bg-orange-50 text-[#9a4615] border border-orange-200/80 px-3 py-1.5 rounded-xl font-bold">
                  <span className="flex items-center gap-1.5">
                    <BadgePercent className="w-4 h-4 text-[#d95d16]" />
                    Catalog Savings Applied
                  </span>
                  <span className="price-num font-black">
                    -{formatBDT(totalCatalogSavings)}
                  </span>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between text-[11px] mb-1 font-semibold text-stone-600">
                  <span className="flex items-center gap-1.5">
                    <Truck className="w-3.5 h-3.5 text-[#2a7221]" />
                    {remainingForFreeShipping === 0 ? (
                      <span className="text-[#114021] font-bold">
                        Unlocked FREE Nationwide Delivery!
                      </span>
                    ) : (
                      <span>
                        Add <strong>{formatBDT(remainingForFreeShipping)}</strong> more for Free Delivery
                      </span>
                    )}
                  </span>
                  <span className="font-mono">{freeShippingProgress}%</span>
                </div>
                <div className="w-full h-1.5 bg-stone-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#2a7221] to-[#f5820d] rounded-full transition-all duration-500"
                    style={{ width: `${freeShippingProgress}%` }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Cart Items */}
          <div className="flex-1 overflow-y-auto p-5 space-y-3">
            {cart.length === 0 ? (
              <div className="text-center py-20 flex flex-col items-center">
                <div className="w-18 h-18 bg-emerald-50 rounded-2xl flex items-center justify-center text-[#2a7221] mb-4">
                  <ShoppingCart className="w-9 h-9" />
                </div>
                <h3 className="text-base font-black text-stone-900 mb-1">
                  Your cart is empty
                </h3>
                <p className="text-stone-500 text-xs max-w-xs mb-6">
                  Explore laptops, PC components, monitors, smartphones, and gadgets from our official catalog.
                </p>
                <button
                  onClick={() => {
                    setIsCartOpen(false);
                    router.push("/shop");
                  }}
                  className="px-6 py-2.5 bg-[#114021] hover:bg-[#9a4615] text-white rounded-xl font-bold text-xs transition cursor-pointer"
                >
                  Browse Tech Catalog
                </button>
              </div>
            ) : (
              <>
                {cart.map((item) => {
                  const { originalPrice, discountedPrice } = getSavingsInfo(
                    item.price,
                    item.compare_price
                  );
                  return (
                    <div
                      key={item.id}
                      className="flex gap-3.5 p-3 bg-white border border-stone-200 rounded-2xl relative hover:border-[#2a7221]/50 transition shadow-2xs"
                    >
                      <div className="w-16 h-16 rounded-xl bg-white p-1.5 shrink-0 border border-stone-100 flex items-center justify-center">
                        <TechImage src={item.image_url} alt={item.name} />
                      </div>

                      <div className="flex-1 min-w-0 pr-6">
                        <h4
                          className="text-xs font-bold text-stone-900 line-clamp-2 leading-snug mb-1"
                          title={item.name}
                        >
                          {item.name}
                        </h4>
                        <div className="flex items-baseline gap-2 price-num">
                          <span className="text-sm font-black text-[#9a4615]">
                            {formatBDT(discountedPrice)}
                          </span>
                          <span className="text-[11px] text-stone-400 line-through">
                            {formatBDT(originalPrice)}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2 mt-2">
                          <div className="flex items-center border border-stone-200 rounded-lg bg-[#faf8f4]">
                            <button
                              onClick={() => updateQuantity(item.id, item.quantity - 1)}
                              className="p-1 text-stone-600 hover:text-[#114021] transition cursor-pointer"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-7 text-center text-xs font-bold text-stone-900">
                              {item.quantity}
                            </span>
                            <button
                              onClick={() => updateQuantity(item.id, item.quantity + 1)}
                              disabled={item.quantity >= item.stock}
                              className="p-1 text-stone-600 hover:text-[#114021] transition disabled:opacity-40 cursor-pointer"
                              aria-label="Increase quantity"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <span className="text-xs text-stone-600 font-semibold price-num">
                            {formatBDT(item.price * item.quantity)}
                          </span>
                        </div>
                      </div>

                      <button
                        onClick={() => removeFromCart(item.id)}
                        className="absolute top-2.5 right-2.5 text-stone-400 hover:text-rose-600 transition p-1 cursor-pointer"
                        aria-label="Remove item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}

                <button
                  onClick={clearCart}
                  className="text-xs text-stone-400 hover:text-rose-600 font-semibold underline block ml-auto pt-1 cursor-pointer"
                >
                  Clear Cart
                </button>
              </>
            )}
          </div>

          {cart.length > 0 && (
            <div className="border-t border-stone-200 p-5 bg-[#faf8f4] space-y-3.5">
              <form onSubmit={handleApplyCoupon} className="flex gap-2">
                <div className="relative flex-1">
                  <input
                    type="text"
                    placeholder="Promo code (e.g. TECH500)"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    className="w-full pl-8 pr-3 py-2 text-xs rounded-xl bg-white border border-stone-300 focus:outline-none focus:border-[#114021] uppercase font-mono"
                  />
                  <Tag className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-2.5" />
                </div>
                <button
                  type="submit"
                  disabled={applyingCoupon || !couponCode.trim()}
                  className="px-4 py-2 bg-[#114021] hover:bg-[#2a7221] text-white rounded-xl text-xs font-bold disabled:opacity-50 transition cursor-pointer"
                >
                  {applyingCoupon ? "..." : "Apply"}
                </button>
              </form>

              {couponMessage && (
                <p
                  className={`text-xs flex items-center gap-1.5 ${
                    couponMessage.error
                      ? "text-rose-600 font-semibold"
                      : "text-[#2a7221] font-bold"
                  }`}
                >
                  {!couponMessage.error && <CheckCircle2 className="w-3.5 h-3.5" />}
                  {couponMessage.text}
                </p>
              )}

              <div className="space-y-1.5 text-xs text-stone-600 price-num">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-bold text-stone-900">{formatBDT(subtotal)}</span>
                </div>
                {totalCatalogSavings > 0 && (
                  <div className="flex justify-between text-[#2a7221] font-semibold">
                    <span>Catalog Savings</span>
                    <span>-{formatBDT(totalCatalogSavings)}</span>
                  </div>
                )}
                {couponDiscount > 0 && (
                  <div className="flex justify-between text-[#9a4615] font-bold">
                    <span>Promo Coupon</span>
                    <span>-{formatBDT(couponDiscount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-stone-500">
                  <span>Shipping</span>
                  <span>{subtotal >= 1500 ? "FREE" : "৳60 / ৳120"}</span>
                </div>
                <div className="flex justify-between text-sm font-black text-stone-900 border-t border-stone-200 pt-2">
                  <span>Payable Total</span>
                  <span className="text-[#9a4615] text-base font-black">
                    {formatBDT(finalTotal)}
                  </span>
                </div>
              </div>

              {user ? (
                <button
                  onClick={handleProceedToCheckout}
                  className="w-full py-3.5 px-4 bg-gradient-to-r from-[#9a4615] to-[#d95d16] hover:from-[#7f3810] hover:to-[#b84c0f] text-white font-black rounded-xl shadow-lg flex items-center justify-center gap-2 transition cursor-pointer active:scale-[0.99] text-sm"
                >
                  <span>Proceed to Checkout</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => signInWithGoogle().catch(() => {})}
                    className="w-full py-3.5 px-4 bg-[#114021] hover:bg-[#9a4615] text-white font-black rounded-xl shadow-lg flex items-center justify-center gap-2 transition cursor-pointer text-sm"
                  >
                    <span>Sign in with Gmail to Order</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <p className="text-[11px] text-center text-stone-500">
                    You can add items as a guest, but must log in to place an order.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
