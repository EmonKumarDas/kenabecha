"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Truck,
  CheckCircle2,
  Lock,
  Banknote,
  AlertCircle,
  Copy,
  Check,
  BadgePercent,
  ChevronRight,
} from "lucide-react";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { formatBDT, getCableMeterInfo, getSavingsInfo } from "@/lib/format";
import { invalidateCatalogCache, loadCatalog } from "@/lib/catalogClient";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import CartDrawer from "@/components/CartDrawer";
import TechImage from "@/components/TechImage";
import OrderInvoice, { InvoiceItem } from "@/components/OrderInvoice";

const BANGLADESH_DISTRICTS = [
  "Dhaka (Inside City - ৳60 Delivery)",
  "Dhaka Suburbs (Gazipur / Narayanganj / Savar - ৳120)",
  "Chattogram - ৳120",
  "Sylhet - ৳120",
  "Rajshahi - ৳120",
  "Khulna - ৳120",
  "Barishal - ৳120",
  "Rangpur - ৳120",
  "Mymensingh - ৳120",
  "Cumilla - ৳120",
  "Bogura - ৳120",
  "Noakhali - ৳120",
  "Feni - ৳120",
  "Jessore - ৳120",
  "Kushtia - ৳120",
  "Dinajpur - ৳120",
  "Other District (All Bangladesh - ৳120)",
];

export default function CheckoutPage() {
  const { user, profile, loading: authLoading, signInWithGoogle, saveUserProfile } = useAuth();
  const { cart, subtotal, clearCart } = useCart();

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [district, setDistrict] = useState(BANGLADESH_DISTRICTS[0]);
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"cod" | "bkash" | "nagad">("cod");
  const [transactionId, setTransactionId] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedNumber, setCopiedNumber] = useState(false);
  const [prefilledUid, setPrefilledUid] = useState<string | null>(null);

  const [confirmedOrder, setConfirmedOrder] = useState<{
    orderReference: string;
    totalAmount: number;
    subtotal: number;
    shippingFee: number;
    discountAmount: number;
    createdAt: string;
    customerName: string;
    customerPhone: string;
    customerAddress: string;
    district: string;
    paymentMethod: string;
    items: InvoiceItem[];
  } | null>(null);

  // Auto-fill checkout fields from logged-in user's Firestore profile
  useEffect(() => {
    if (profile && prefilledUid !== profile.uid) {
      setPrefilledUid(profile.uid);
      if (profile.displayName) setFullName(profile.displayName);
      if (profile.email) setEmail(profile.email);
      if (profile.phone) setPhone(profile.phone);
      if (profile.district) setDistrict(profile.district);
      if (profile.address) setAddress(profile.address);
      if (profile.notes) setNotes(profile.notes);
    }
  }, [profile, prefilledUid]);

  const isInsideDhaka = district.includes("Inside City");
  const shippingFee = subtotal >= 1500 ? 0 : isInsideDhaka ? 60 : 120;
  let couponDiscount = 0;
  const codeUp = couponCode.trim().toUpperCase();
  if (codeUp === "TECH500" && subtotal >= 10000) couponDiscount = 500;
  else if (codeUp === "FREESHIP" && subtotal >= 3000) couponDiscount = shippingFee;

  const estimatedTotal = Math.max(0, subtotal + shippingFee - couponDiscount);

  const totalCatalogSavings = cart.reduce((acc, item) => {
    const { savedAmount } = getSavingsInfo(item.price, item.compare_price);
    return acc + savedAmount * item.quantity;
  }, 0);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedNumber(true);
    setTimeout(() => setCopiedNumber(false), 2000);
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!user) {
      setError("Please sign in with your Gmail account first to place an order.");
      return;
    }

    if (cart.length === 0) {
      setError("Your cart is empty. Please add products before checking out.");
      return;
    }

    if (!fullName.trim() || !phone.trim() || !address.trim()) {
      setError("Please fill in your Full Name, Phone Number, and Delivery Address.");
      return;
    }

    const cleanPhone = phone.trim().replace(/\D/g, "");
    if (
      cleanPhone.length < 11 ||
      (!cleanPhone.startsWith("01") && !cleanPhone.startsWith("8801"))
    ) {
      setError("Please enter a valid 11-digit Bangladeshi mobile number (e.g. 01712345678).");
      return;
    }

    if ((paymentMethod === "bkash" || paymentMethod === "nagad") && !transactionId.trim()) {
      setError(
        `Please enter the ${paymentMethod.toUpperCase()} Transaction ID (TrxID) after making payment.`
      );
      return;
    }

    setLoading(true);

    try {
      const randomSuffix = Math.random().toString(36).substring(2, 7).toUpperCase();
      const now = new Date();
      const ym = `${String(now.getFullYear()).slice(2)}${String(now.getMonth() + 1).padStart(2, "0")}`;
      const orderReference = `KB-${ym}-${randomSuffix}`;
      const createdIso = now.toISOString();

      // Re-verify live catalog prices (prevents client-side localStorage tampering)
      invalidateCatalogCache();
      const liveCatalog = await loadCatalog();
      const catalogMap = new Map(liveCatalog.map((p) => [p.id, p]));

      const orderItems = cart.map((item) => {
        const meterMatch = item.id.match(/^(.+)__(\d+)m$/);
        const baseId = meterMatch ? meterMatch[1] : item.id;
        const meters = meterMatch ? Number(meterMatch[2]) : null;
        const liveProd = catalogMap.get(baseId);
        let verifiedPrice = Math.max(1, Math.round(Number(item.price) || 0));

        if (liveProd) {
          if (meters && meters > 0) {
            const cable = getCableMeterInfo(liveProd);
            if (cable.isMeterCable && meters < cable.totalMeters) {
              verifiedPrice = Math.max(1, Math.round(cable.pricePerMeter * meters));
            } else {
              verifiedPrice = Math.max(1, Math.round(liveProd.price));
            }
          } else {
            verifiedPrice = Math.max(1, Math.round(liveProd.price));
          }
        }

        return {
          id: item.id,
          name: item.name,
          slug: item.slug,
          price: verifiedPrice,
          quantity: Math.max(1, Math.round(Number(item.quantity) || 1)),
          image_url: item.image_url,
          sku: item.sku || "",
        };
      });

      const verifiedSubtotal = orderItems.reduce(
        (sum, it) => sum + it.price * it.quantity,
        0
      );
      const verifiedShippingFee =
        verifiedSubtotal >= 1500 ? 0 : isInsideDhaka ? 60 : 120;
      let verifiedCouponDiscount = 0;
      if (codeUp === "TECH500" && verifiedSubtotal >= 10000) {
        verifiedCouponDiscount = 500;
      } else if (codeUp === "FREESHIP" && verifiedSubtotal >= 3000) {
        verifiedCouponDiscount = verifiedShippingFee;
      }
      const verifiedTotal = Math.max(
        1,
        verifiedSubtotal + verifiedShippingFee - verifiedCouponDiscount
      );

      const shippingInfo = {
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        district,
        address: address.trim(),
        notes: notes.trim(),
        transactionId: transactionId.trim(),
      };

      // Save to Firestore top-level `orders` collection
      await setDoc(doc(db, "orders", orderReference), {
        userId: user.uid,
        orderReference,
        items: orderItems,
        subtotal: verifiedSubtotal,
        shippingFee: verifiedShippingFee,
        discountAmount: verifiedCouponDiscount,
        totalAmount: verifiedTotal,
        couponCode: codeUp || "",
        paymentMethod,
        paymentStatus: paymentMethod === "cod" ? "unpaid" : "pending_verification",
        orderStatus: "pending",
        shippingInfo,
        createdAt: createdIso,
        updatedAt: serverTimestamp(),
      });

      await setDoc(doc(db, "users", user.uid, "orders", orderReference), {
        orderReference,
        items: orderItems,
        subtotal: verifiedSubtotal,
        shippingFee: verifiedShippingFee,
        discountAmount: verifiedCouponDiscount,
        totalAmount: verifiedTotal,
        paymentMethod,
        orderStatus: "pending",
        shippingInfo,
        createdAt: createdIso,
      });

      await saveUserProfile({
        displayName: fullName.trim(),
        phone: phone.trim(),
        district,
        address: address.trim(),
        notes: notes.trim(),
      });

      setConfirmedOrder({
        orderReference,
        totalAmount: verifiedTotal,
        subtotal: verifiedSubtotal,
        shippingFee: verifiedShippingFee,
        discountAmount: verifiedCouponDiscount,
        createdAt: createdIso,
        customerName: fullName.trim(),
        customerPhone: phone.trim(),
        customerAddress: address.trim(),
        district,
        paymentMethod,
        items: orderItems.map((item) => ({
          name: item.name,
          quantity: item.quantity,
          price: item.price,
          sku: item.sku,
          warranty: "Official",
        })),
      });

      clearCart();
    } catch (err: unknown) {
      const e = err as Error;
      setError(e.message || "Failed to place order. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (confirmedOrder) {
    return (
      <div className="min-h-screen bg-[#faf8f4] flex flex-col">
        <Header />
        <CartDrawer />

        <main className="flex-1 max-w-4xl mx-auto px-4 py-10 w-full space-y-8">
          <div className="bg-white rounded-3xl p-8 sm:p-10 border border-stone-200 shadow-xl text-center space-y-6 print:hidden">
            <div className="w-18 h-18 bg-emerald-100 text-emerald-700 rounded-2xl flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <div className="space-y-2">
              <span className="text-xs uppercase font-black tracking-wider text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
                Order Confirmed in Firebase
              </span>
              <h1 className="text-2xl sm:text-3xl font-black text-stone-900">
                Thank You for Your Order!
              </h1>
              <p className="text-stone-600 text-xs sm:text-sm max-w-md mx-auto">
                Your order has been saved securely. Our support team will call shortly to confirm dispatch.
              </p>
            </div>

            <div className="bg-stone-50 border-2 border-dashed border-[#2a7221]/50 rounded-2xl p-5 text-left space-y-2.5 price-num">
              <div className="flex items-center justify-between">
                <span className="text-xs text-stone-500 font-semibold">Order Reference:</span>
                <span className="font-mono text-base font-black text-white bg-[#114021] px-3 py-0.5 rounded-lg">
                  {confirmedOrder.orderReference}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-stone-600">
                <span>Total Payable:</span>
                <span className="font-black text-[#9a4615] text-base">
                  {formatBDT(confirmedOrder.totalAmount)}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-stone-500">
                <span>Payment Mode:</span>
                <span className="uppercase font-bold text-stone-800">
                  {paymentMethod === "cod" ? "Cash on Delivery" : paymentMethod.toUpperCase()}
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              {user ? (
                <Link
                  href="/account"
                  className="flex-1 py-3 px-6 bg-[#9a4615] hover:bg-[#7f3810] text-white rounded-xl font-black text-sm shadow-md transition text-center"
                >
                  View in My Orders
                </Link>
              ) : (
                <Link
                  href="/track-order"
                  className="flex-1 py-3 px-6 bg-[#9a4615] hover:bg-[#7f3810] text-white rounded-xl font-black text-sm shadow-md transition text-center"
                >
                  Track Order
                </Link>
              )}
              <Link
                href="/shop"
                className="flex-1 py-3 px-6 bg-[#114021] hover:bg-stone-800 text-white rounded-xl font-bold text-sm transition text-center"
              >
                Continue Shopping
              </Link>
            </div>
          </div>

          <OrderInvoice
            orderReference={confirmedOrder.orderReference}
            createdAt={confirmedOrder.createdAt}
            customerName={confirmedOrder.customerName}
            customerPhone={confirmedOrder.customerPhone}
            customerAddress={confirmedOrder.customerAddress}
            district={confirmedOrder.district}
            paymentMethod={confirmedOrder.paymentMethod}
            paymentStatus="Pending"
            subtotal={confirmedOrder.subtotal}
            shippingFee={confirmedOrder.shippingFee}
            discountAmount={confirmedOrder.discountAmount}
            totalAmount={confirmedOrder.totalAmount}
            items={confirmedOrder.items}
          />
        </main>

        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#faf8f4] flex flex-col">
      <Header />
      <CartDrawer />

      <main className="flex-1 max-w-[1400px] mx-auto px-4 sm:px-6 py-8 sm:py-10 w-full">
        <div className="flex items-center gap-1.5 text-xs text-stone-500 mb-5">
          <Link href="/" className="hover:text-[#2a7221]">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
          <Link href="/shop" className="hover:text-[#2a7221]">
            Catalog
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
          <span className="text-stone-900 font-bold">Checkout</span>
        </div>

        {!authLoading && !user ? (
          <div className="max-w-lg mx-auto my-8 bg-white rounded-3xl p-8 sm:p-10 border border-stone-200 shadow-xl text-center space-y-5">
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-[#114021] flex items-center justify-center mx-auto">
              <Lock className="w-7 h-7" />
            </div>
            <div className="space-y-2">
              <h1 className="text-2xl font-black text-stone-900">
                Sign in with Gmail to Order
              </h1>
              <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
                Your {cart.length} cart item{cart.length === 1 ? "" : "s"} ({formatBDT(subtotal)}) are safely saved. Please log in with your Google / Gmail account to confirm your order and receive your invoice.
              </p>
            </div>
            <button
              type="button"
              onClick={() => signInWithGoogle().catch(() => {})}
              className="w-full py-3.5 px-6 rounded-xl bg-[#114021] hover:bg-[#9a4615] text-white font-black text-sm shadow-lg transition cursor-pointer"
            >
              Sign in with Gmail to Continue
            </button>
            <Link
              href="/shop"
              className="inline-block text-xs font-bold text-stone-500 hover:text-[#114021]"
            >
              ← Continue Browsing Products
            </Link>
          </div>
        ) : (
        <>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 pb-4 border-b border-stone-200">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-stone-900 tracking-tight">
              Checkout
            </h1>
            <p className="text-stone-500 text-xs sm:text-sm mt-0.5">
              {user
                ? `Signed in as ${user.email} — your saved delivery details & purchase history sync automatically.`
                : "Sign in with Gmail to save your delivery details and purchase history, or checkout as a guest."}
            </p>
          </div>
          <div className="inline-flex items-center gap-2 text-xs text-[#114021] bg-emerald-50 px-3.5 py-1.5 rounded-full border border-emerald-200 font-bold self-start sm:self-auto">
            <Lock className="w-3.5 h-3.5 text-[#2a7221]" />
            <span>Firebase Secured Checkout</span>
          </div>
        </div>

        {/* One-Click Gmail Auto-Fill Banner when signed out */}
        {!user && (
          <div className="mb-6 p-4 bg-white border border-stone-200 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-2xs">
            <div>
              <p className="text-sm font-black text-stone-900">
                Sign in with Gmail for 1-Click Auto-Fill & Order History
              </p>
              <p className="text-xs text-stone-500">
                Save your phone, district, address, cart items, and all past purchases in your account.
              </p>
            </div>
            <button
              type="button"
              onClick={() => signInWithGoogle().catch(() => {})}
              className="px-4 py-2.5 rounded-xl bg-[#114021] hover:bg-[#9a4615] text-white text-xs font-black transition cursor-pointer shrink-0"
            >
              Sign in with Google
            </button>
          </div>
        )}

        {error && (
          <div className="mb-6 p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-start gap-3 text-rose-800 text-sm">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Unable to process order</p>
              <p className="text-xs text-rose-700 mt-0.5">{error}</p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmitOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-7">
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200 shadow-2xs space-y-5">
              <h2 className="text-base sm:text-lg font-black text-stone-900 flex items-center gap-2 pb-3 border-b border-stone-100">
                <Truck className="w-5 h-5 text-[#9a4615]" />
                Customer & Delivery Information
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Full Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Asif Mahmud"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:border-[#114021] text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Mobile Phone Number <span className="text-rose-500">*</span>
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

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Email Address <span className="text-stone-400 font-normal">(Optional)</span>
                  </label>
                  <input
                    type="email"
                    placeholder="name@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:border-[#114021] text-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    District / Courier Zone <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:border-[#114021] text-sm bg-white"
                  >
                    {BANGLADESH_DISTRICTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Complete Street Address <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    required
                    rows={2}
                    placeholder="House / Flat No, Road, Block / Sector, Thana..."
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:border-[#114021] text-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Special Notes / Promo Code{" "}
                    <span className="text-stone-400 font-normal">(Optional)</span>
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      placeholder="Delivery notes (e.g. Call before arrival)"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:border-[#114021] text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Coupon code (e.g. TECH500)"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                      className="w-full px-4 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:border-[#114021] text-xs font-mono uppercase"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200 shadow-2xs space-y-4">
              <h2 className="text-base sm:text-lg font-black text-stone-900 flex items-center gap-2 pb-3 border-b border-stone-100">
                <Banknote className="w-5 h-5 text-[#2a7221]" />
                Payment Method
              </h2>

              <div className="space-y-3">
                <label
                  className={`flex items-start gap-4 p-4 rounded-2xl border cursor-pointer transition ${
                    paymentMethod === "cod"
                      ? "border-[#114021] bg-emerald-50/40"
                      : "border-stone-200 hover:border-stone-300"
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="cod"
                    checked={paymentMethod === "cod"}
                    onChange={() => setPaymentMethod("cod")}
                    className="mt-1"
                  />
                  <div>
                    <span className="text-sm font-black text-stone-900 block">
                      Cash on Delivery (COD)
                    </span>
                    <span className="text-xs text-stone-500">
                      Pay in cash upon receiving your sealed hardware package at your doorstep.
                    </span>
                  </div>
                </label>

                <label
                  className={`flex items-start gap-4 p-4 rounded-2xl border cursor-pointer transition ${
                    paymentMethod === "bkash"
                      ? "border-pink-600 bg-pink-50/40"
                      : "border-stone-200 hover:border-stone-300"
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="bkash"
                    checked={paymentMethod === "bkash"}
                    onChange={() => setPaymentMethod("bkash")}
                    className="mt-1"
                  />
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-black text-stone-900">bKash Payment</span>
                      <span className="text-[10px] font-black text-pink-700 bg-pink-100 px-2 py-0.5 rounded">
                        bKash
                      </span>
                    </div>
                    <span className="text-xs text-stone-500 block mt-0.5">
                      Send payment to our official bKash account and submit your TrxID.
                    </span>

                    {paymentMethod === "bkash" && (
                      <div className="mt-3 p-3 bg-white border border-pink-200 rounded-xl space-y-2 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="text-stone-600">bKash Number:</span>
                          <div className="flex items-center gap-1.5 font-mono font-bold text-pink-700">
                            <span>01712-345678</span>
                            <button
                              type="button"
                              onClick={() => handleCopy("01712345678")}
                              className="p-1 hover:bg-pink-50 rounded cursor-pointer"
                            >
                              {copiedNumber ? (
                                <Check className="w-3.5 h-3.5" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </div>
                        <input
                          type="text"
                          required
                          placeholder="Enter bKash TrxID (e.g. 9J8B2KL89)"
                          value={transactionId}
                          onChange={(e) => setTransactionId(e.target.value.toUpperCase())}
                          className="w-full px-3 py-2 rounded-lg border border-pink-300 uppercase font-mono text-xs"
                        />
                      </div>
                    )}
                  </div>
                </label>

                <label
                  className={`flex items-start gap-4 p-4 rounded-2xl border cursor-pointer transition ${
                    paymentMethod === "nagad"
                      ? "border-amber-600 bg-amber-50/40"
                      : "border-stone-200 hover:border-stone-300"
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="nagad"
                    checked={paymentMethod === "nagad"}
                    onChange={() => setPaymentMethod("nagad")}
                    className="mt-1"
                  />
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-black text-stone-900">Nagad Payment</span>
                      <span className="text-[10px] font-black text-amber-800 bg-amber-100 px-2 py-0.5 rounded">
                        Nagad
                      </span>
                    </div>
                    <span className="text-xs text-stone-500 block mt-0.5">
                      Pay via Nagad Merchant and enter your TrxID below.
                    </span>

                    {paymentMethod === "nagad" && (
                      <div className="mt-3 p-3 bg-white border border-amber-200 rounded-xl space-y-2 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="text-stone-600">Nagad Merchant:</span>
                          <span className="font-mono font-bold text-amber-700">01912-345678</span>
                        </div>
                        <input
                          type="text"
                          required
                          placeholder="Enter Nagad TrxID"
                          value={transactionId}
                          onChange={(e) => setTransactionId(e.target.value.toUpperCase())}
                          className="w-full px-3 py-2 rounded-lg border border-amber-300 uppercase font-mono text-xs"
                        />
                      </div>
                    )}
                  </div>
                </label>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200 shadow-2xs space-y-5 sticky top-28">
              <div className="flex items-center justify-between pb-3 border-b border-stone-100">
                <h2 className="text-base sm:text-lg font-black text-stone-900">Order Summary</h2>
                <span className="text-xs font-bold text-stone-500">
                  {cart.length} {cart.length === 1 ? "item" : "items"}
                </span>
              </div>

              {totalCatalogSavings > 0 && (
                <div className="p-3 rounded-2xl bg-orange-50 border border-orange-200/80 flex items-center justify-between text-xs font-extrabold text-[#9a4615] price-num">
                  <span className="flex items-center gap-1.5">
                    <BadgePercent className="w-4 h-4 text-[#9a4615]" />
                    Total Catalog Savings
                  </span>
                  <span>-{formatBDT(totalCatalogSavings)}</span>
                </div>
              )}

              <div className="max-h-64 overflow-y-auto space-y-3 pr-1">
                {cart.length === 0 ? (
                  <p className="text-xs text-stone-400 py-6 text-center">Your cart is empty.</p>
                ) : (
                  cart.map((item) => (
                    <div key={item.id} className="flex items-center gap-3 text-xs">
                      <div className="w-12 h-12 rounded-xl bg-white p-1 shrink-0 border border-stone-200 flex items-center justify-center">
                        <TechImage src={item.image_url} alt={item.name} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-stone-900 truncate">{item.name}</p>
                        <p className="text-stone-500 price-num">
                          {item.quantity} × {formatBDT(item.price)}
                        </p>
                      </div>
                      <span className="font-black text-stone-900 price-num">
                        {formatBDT(item.price * item.quantity)}
                      </span>
                    </div>
                  ))
                )}
              </div>

              <div className="pt-4 border-t border-stone-100 space-y-2 text-sm text-stone-600 price-num">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-bold text-stone-900">{formatBDT(subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Delivery Charge</span>
                  <span className="font-bold text-stone-900">
                    {shippingFee === 0 ? (
                      <span className="text-emerald-600 font-black">FREE</span>
                    ) : (
                      formatBDT(shippingFee)
                    )}
                  </span>
                </div>
                {couponDiscount > 0 && (
                  <div className="flex justify-between text-[#2a7221] font-bold">
                    <span>Promo Coupon</span>
                    <span>-{formatBDT(couponDiscount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-base font-black text-stone-900 border-t border-stone-200 pt-3">
                  <span>Total Payable</span>
                  <span className="text-[#9a4615] text-xl">{formatBDT(estimatedTotal)}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || cart.length === 0}
                className="w-full py-3.5 px-6 bg-[#9a4615] hover:bg-[#7f3810] text-white font-black rounded-xl shadow-lg transition flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                {loading ? "Saving Order..." : `Confirm Order (${formatBDT(estimatedTotal)})`}
              </button>

              <p className="text-[11px] text-center text-stone-500 flex items-center justify-center gap-1.5 font-medium">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                Saved in Firebase Firestore • Authentic Warranty Guaranteed
              </p>
            </div>
          </div>
        </form>
        </>
        )}
      </main>

      <Footer />
    </div>
  );
}
