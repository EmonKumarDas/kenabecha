"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  Search,
  Truck,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Phone,
} from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import CartDrawer from "@/components/CartDrawer";
import TechImage from "@/components/TechImage";
import OrderInvoice from "@/components/OrderInvoice";
import { formatBDT } from "@/lib/format";
import { db } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import { doc, getDoc } from "firebase/firestore";

interface TrackingTimelineStep {
  status: string;
  title: string;
  done: boolean;
}

interface OrderTrackingData {
  orderReference: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  totalAmount: number;
  shippingFee: number;
  createdAt: string;
  customerName?: string;
  customerPhone?: string;
  customerAddress?: string;
  district?: string;
  courierTracking: string | null;
  timeline: TrackingTimelineStep[];
  items: Array<{
    name: string;
    quantity: number;
    price: number;
    image_url: string;
  }>;
}

function OrderTrackerContent() {
  const searchParams = useSearchParams();
  const initialRef = searchParams.get("ref") || "";
  const initialPhone = searchParams.get("phone") || "";
  const { user } = useAuth();

  const [orderReference, setOrderReference] = useState(initialRef);
  const [phone, setPhone] = useState(initialPhone);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [trackingData, setTrackingData] = useState<OrderTrackingData | null>(null);
  const [showInvoice, setShowInvoice] = useState(false);

  const fetchTracking = async (ref: string, ph: string) => {
    const cleanRef = ref.trim();
    const cleanPhone = ph.trim();
    if (!cleanRef || !cleanPhone) {
      setError("Please enter both Order Reference and your checkout Phone Number.");
      return;
    }

    if (!user) {
      setError("Please sign in with Google first to view your Firestore order status, or check your Account page.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      let snap = await getDoc(doc(db, "users", user.uid, "orders", cleanRef));
      if (!snap.exists()) {
        snap = await getDoc(doc(db, "orders", cleanRef));
      }

      if (!snap.exists()) {
        throw new Error("Order not found. Please verify your Order Reference.");
      }

      const data = snap.data();
      const orderPhone = String(
        data.customerPhone || data.shippingInfo?.phone || ""
      ).replace(/\D/g, "");
      const inputPhone = cleanPhone.replace(/\D/g, "");
      if (orderPhone && inputPhone && !orderPhone.endsWith(inputPhone.slice(-8)) && !inputPhone.endsWith(orderPhone.slice(-8))) {
        throw new Error("Phone number does not match this order.");
      }

      const status = String(data.orderStatus || data.status || "Pending");
      const statusLower = status.toLowerCase();
      const isConfirmed = ["confirmed", "processing", "shipped", "delivered"].includes(statusLower);
      const isShipped = ["shipped", "delivered"].includes(statusLower);
      const isDelivered = statusLower === "delivered";

      setTrackingData({
        orderReference: data.orderReference || cleanRef,
        status,
        paymentStatus: data.paymentStatus || "Pending",
        paymentMethod: data.paymentMethod || "Cash on Delivery",
        totalAmount: Number(data.totalAmount || 0),
        shippingFee: Number(data.shippingFee || 0),
        createdAt: data.createdAt || new Date().toISOString(),
        customerName: data.customerName || data.shippingInfo?.fullName || "Customer",
        customerPhone: data.customerPhone || data.shippingInfo?.phone || cleanPhone,
        customerAddress: data.customerAddress || data.shippingInfo?.address || "",
        district: data.district || data.shippingInfo?.district || "",
        courierTracking: data.courierTracking || null,
        timeline: [
          { status: "Pending", title: "Order Placed", done: true },
          { status: "Confirmed", title: "Order Confirmed", done: isConfirmed },
          { status: "Shipped", title: "Handed Over to Courier", done: isShipped },
          { status: "Delivered", title: "Delivered", done: isDelivered },
        ],
        items: Array.isArray(data.items)
          ? data.items.map((item: { name?: string; quantity?: number; price?: number; image_url?: string }) => ({
              name: item.name || "Product",
              quantity: Number(item.quantity || 1),
              price: Number(item.price || 0),
              image_url: item.image_url || "",
            }))
          : [],
      });
    } catch (err: unknown) {
      const e = err as Error;
      setError(e.message || "Failed to find order.");
      setTrackingData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialRef && initialPhone) {
      Promise.resolve().then(() => {
        fetchTracking(initialRef, initialPhone);
      });
    }
  }, [initialRef, initialPhone]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchTracking(orderReference, phone);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
      <div className="text-center max-w-xl mx-auto mb-10 space-y-2">
        <span className="text-xs font-black uppercase tracking-wider text-[#114021] bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
          Real-Time Courier Status
        </span>
        <h1 className="text-2xl sm:text-3xl font-black text-stone-900 tracking-tight">
          Track Your Kenabecha Tech Order
        </h1>
        <p className="text-stone-500 text-xs sm:text-sm">
          Enter your unique order reference (e.g. KB-XXXX-XXXXX) and phone number used during checkout.
        </p>
      </div>

      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200 shadow-xs mb-10">
        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
          <div className="sm:col-span-5">
            <label className="block text-xs font-bold text-stone-700 mb-1.5">
              Order Reference <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. KB-2612-A9F32"
              value={orderReference}
              onChange={(e) => setOrderReference(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:border-[#114021] text-sm font-mono uppercase"
            />
          </div>

          <div className="sm:col-span-5">
            <label className="block text-xs font-bold text-stone-700 mb-1.5">
              Phone Number <span className="text-rose-500">*</span>
            </label>
            <input
              type="tel"
              required
              placeholder="01XXXXXXXXX"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:border-[#114021] text-sm font-mono"
            />
          </div>

          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 bg-[#9a4615] hover:bg-[#7f3810] text-white rounded-xl font-black text-sm shadow-xs transition flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              <Search className="w-4 h-4" />
              <span>Track</span>
            </button>
          </div>
        </form>

        {error && (
          <div className="mt-4 p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2.5 text-rose-800 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {trackingData && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200 shadow-lg space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-stone-100">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="font-mono text-xs font-black bg-[#114021] text-white px-2.5 py-0.5 rounded">
                  {trackingData.orderReference}
                </span>
                <span className="text-xs text-stone-500">
                  Ordered {new Date(trackingData.createdAt).toLocaleDateString()}
                </span>
              </div>
              <h2 className="text-xl font-black text-stone-900 capitalize flex items-center gap-2">
                <span>Status:</span>
                <span className="text-[#9a4615]">{trackingData.status}</span>
              </h2>
            </div>

            <div className="text-left sm:text-right price-num">
              <span className="text-xs text-stone-500 block">Payable Total</span>
              <span className="text-2xl font-black text-stone-900">
                {formatBDT(trackingData.totalAmount)}
              </span>
              <span className="text-[11px] text-stone-400 block uppercase font-semibold">
                {trackingData.paymentMethod} • {trackingData.paymentStatus}
              </span>
            </div>
          </div>

          {trackingData.courierTracking && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Truck className="w-5 h-5 text-[#114021]" />
                <div>
                  <h4 className="text-xs font-bold text-[#092914]">Courier Tracking ID:</h4>
                  <p className="font-mono text-sm font-black text-[#114021]">
                    {trackingData.courierTracking}
                  </p>
                </div>
              </div>
              <span className="text-xs text-[#114021] bg-white px-2.5 py-1 rounded-md border border-emerald-200 font-bold">
                Dispatched
              </span>
            </div>
          )}

          <div>
            <h3 className="text-xs font-black text-stone-500 uppercase tracking-wider mb-5">
              Fulfillment Timeline
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              {trackingData.timeline.map((step, idx) => (
                <div
                  key={idx}
                  className="flex md:flex-col items-center gap-3 text-left md:text-center"
                >
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                      step.done
                        ? "bg-emerald-600 text-white ring-4 ring-emerald-100"
                        : "bg-stone-100 text-stone-400"
                    }`}
                  >
                    {step.done ? <CheckCircle2 className="w-5 h-5" /> : idx + 1}
                  </div>
                  <p
                    className={`text-xs font-bold ${
                      step.done ? "text-stone-900" : "text-stone-400"
                    }`}
                  >
                    {step.title}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-6 border-t border-stone-100">
            <h3 className="text-xs font-black text-stone-500 uppercase tracking-wider mb-4">
              Ordered Hardware
            </h3>
            <div className="space-y-2.5">
              {trackingData.items.map((item, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between p-3 bg-stone-50 rounded-xl text-xs"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-lg bg-white p-1 shrink-0 border border-stone-200 flex items-center justify-center">
                      <TechImage src={item.image_url} alt={item.name} />
                    </div>
                    <div>
                      <p className="font-bold text-stone-900">{item.name}</p>
                      <p className="text-stone-500 price-num">
                        {item.quantity} × {formatBDT(item.price)}
                      </p>
                    </div>
                  </div>
                  <span className="font-black text-stone-900 price-num">
                    {formatBDT(item.quantity * item.price)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-stone-100 flex justify-end print:hidden">
            <button
              type="button"
              onClick={() => setShowInvoice((prev) => !prev)}
              className="px-4 py-2 rounded-xl bg-[#114021] hover:bg-[#9a4615] text-white text-xs font-bold transition cursor-pointer"
            >
              {showInvoice ? "Hide Invoice" : "View / Print Invoice"}
            </button>
          </div>

          {showInvoice && (
            <div className="pt-2">
              <OrderInvoice
                orderReference={trackingData.orderReference}
                createdAt={trackingData.createdAt}
                customerName={trackingData.customerName || "Customer"}
                customerPhone={trackingData.customerPhone || phone}
                customerAddress={trackingData.customerAddress}
                district={trackingData.district}
                paymentMethod={trackingData.paymentMethod}
                paymentStatus={trackingData.paymentStatus}
                shippingFee={trackingData.shippingFee}
                totalAmount={trackingData.totalAmount}
                items={trackingData.items.map((it) => ({
                  name: it.name,
                  quantity: it.quantity,
                  price: it.price,
                }))}
              />
            </div>
          )}
        </div>
      )}

      <div className="mt-10 p-5 bg-white border border-stone-200 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-stone-600">
        <div className="flex items-center gap-3">
          <HelpCircle className="w-6 h-6 text-[#9a4615] shrink-0" />
          <div>
            <p className="font-black text-stone-900">Need delivery assistance?</p>
            <p>Our customer support helpline is open daily from 10:00 AM to 9:00 PM.</p>
          </div>
        </div>
        <a
          href="tel:+8801577742782"
          className="px-4 py-2.5 bg-[#114021] hover:bg-[#9a4615] text-white rounded-xl font-bold flex items-center gap-1.5 transition shrink-0"
        >
          <Phone className="w-3.5 h-3.5" />
          <span>01577742782</span>
        </a>
      </div>
    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <div className="min-h-screen bg-[#faf8f4] flex flex-col">
      <Header />
      <CartDrawer />
      <main className="flex-1">
        <Suspense
          fallback={
            <div className="p-12 text-center text-sm text-stone-500">
              Loading order tracker...
            </div>
          }
        >
          <OrderTrackerContent />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
