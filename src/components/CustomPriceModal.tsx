"use client";

import React, { useState, useEffect } from "react";
import { X, CheckCircle2, Loader2, Tag, Store, ShieldCheck } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { AiMarketProduct, submitCustomPriceOrder } from "@/lib/aiSearch";
import { formatBDT } from "@/lib/format";
import TechImage from "./TechImage";

interface CustomPriceModalProps {
  product: AiMarketProduct | null;
  onClose: () => void;
}

export default function CustomPriceModal({
  product,
  onClose,
}: CustomPriceModalProps) {
  const { user, profile } = useAuth();
  const [offerPrice, setOfferPrice] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [orderId, setOrderId] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      if (profile.displayName) setCustomerName((v) => v || profile.displayName);
      if (profile.phone) setCustomerPhone((v) => v || profile.phone);
      if (profile.address) {
        const fullAddr = [profile.district, profile.address]
          .filter(Boolean)
          .join(", ");
        setDeliveryAddress((v) => v || fullAddr);
      }
    }
  }, [profile]);

  if (!product) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const numOffer = Number(offerPrice);
    if (!Number.isFinite(numOffer) || numOffer <= 0) {
      setError("Please enter a valid Offer Price in BDT (৳).");
      return;
    }
    if (!customerName.trim() || !customerPhone.trim() || !deliveryAddress.trim()) {
      setError("Please fill in your Name, Phone Number, and Delivery Address.");
      return;
    }

    setSubmitting(true);
    try {
      const id = await submitCustomPriceOrder({
        product_name: product.product_name,
        company_name: product.company_name,
        listed_price: product.price || "Price Not Listed",
        offer_price: numOffer,
        image_url: product.image_url || "",
        source_url: product.source_url || "",
        short_description: product.short_description || "",
        customer_name: customerName,
        customer_phone: customerPhone,
        delivery_address: deliveryAddress,
        notes,
        userId: user?.uid || null,
      });
      setOrderId(id);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to submit custom price order."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-stone-200 relative my-6 animate-scale-in">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-600 cursor-pointer"
          aria-label="Close modal"
        >
          <X className="w-4 h-4" />
        </button>

        {orderId ? (
          <div className="text-center space-y-4 py-4">
            <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-[#114021] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <h3 className="text-xl font-black text-stone-900">
              Custom Price Offer Submitted!
            </h3>
            <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
              Your offer of{" "}
              <strong className="text-[#9a4615]">
                {formatBDT(Number(offerPrice))}
              </strong>{" "}
              for <strong>{product.product_name}</strong> has been saved. Our
              sourcing team will review it and call you shortly.
            </p>
            <div className="bg-[#faf8f4] border border-stone-200 rounded-xl p-3 text-xs font-mono text-stone-700">
              Order ID: <strong>{orderId}</strong>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full py-3 rounded-xl bg-[#114021] hover:bg-[#9a4615] text-white font-black text-sm transition cursor-pointer"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="pr-8">
              <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-[#9a4615] bg-orange-50 px-2.5 py-0.5 rounded-full border border-orange-200">
                <Tag className="w-3 h-3" />
                Reverse-Bidding Custom Order
              </span>
              <h2 className="text-lg font-black text-stone-900 mt-1.5">
                Set Your Price &amp; Order
              </h2>
            </div>

            <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#faf8f4] border border-stone-200">
              <div className="w-14 h-14 rounded-xl bg-white border border-stone-200 p-1 shrink-0 flex items-center justify-center overflow-hidden">
                <TechImage
                  src={product.image_url || "/images/brand-icon.png"}
                  alt={product.product_name}
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-black text-stone-900 line-clamp-2">
                  {product.product_name}
                </p>
                <div className="flex items-center gap-2 mt-1 text-[11px]">
                  <span className="inline-flex items-center gap-1 font-bold text-[#114021]">
                    <Store className="w-3 h-3" />
                    {product.company_name}
                  </span>
                  <span className="text-stone-400">•</span>
                  <span className="font-bold text-stone-600">
                    Listed: {product.price || "Price Not Listed"}
                  </span>
                </div>
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
                {error}
              </div>
            )}

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-stone-700 block mb-1">
                  Your Offer Price (BDT ৳) *
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  value={offerPrice}
                  onChange={(e) => setOfferPrice(e.target.value)}
                  placeholder="Enter your target price in BDT (e.g. 2500)"
                  className="w-full px-3.5 py-2.5 rounded-xl border-2 border-orange-200 bg-orange-50/40 font-black text-[#9a4615] focus:bg-white focus:border-[#9a4615] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-stone-700 block mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Your name"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-[#faf8f4] focus:bg-white focus:border-[#114021] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-bold text-stone-700 block mb-1">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-[#faf8f4] focus:bg-white focus:border-[#114021] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-stone-700 block mb-1">
                  Delivery Address *
                </label>
                <textarea
                  rows={2}
                  required
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder="House, Road, Area, District"
                  className="w-full px-3.5 py-2 rounded-xl border border-stone-200 bg-[#faf8f4] focus:bg-white focus:border-[#114021] focus:outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-stone-700 block mb-1">
                  Extra Note (Optional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Preferred color, variant, or urgency..."
                  className="w-full px-3.5 py-2 rounded-xl border border-stone-200 bg-[#faf8f4] focus:bg-white focus:border-[#114021] focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-[#9a4615] to-[#d95d16] hover:from-[#114021] hover:to-[#2a7221] text-white font-black text-sm shadow-lg flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Submitting Offer...</span>
                </>
              ) : (
                <span>Submit Custom Price Order</span>
              )}
            </button>

            <p className="text-[11px] text-center text-stone-500 flex items-center justify-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#2a7221]" />
              Zero upfront payment • Saved securely in Firebase Firestore
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
