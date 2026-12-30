"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  User,
  Save,
  CheckCircle2,
  ShoppingBag,
  ShoppingCart,
  LogOut,
  Loader2,
  Package,
} from "lucide-react";
import { collection, getDocs, orderBy, query } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { formatBDT } from "@/lib/format";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import CartDrawer from "@/components/CartDrawer";
import TechImage from "@/components/TechImage";
import OrderInvoice from "@/components/OrderInvoice";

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
  "Other District (All Bangladesh - ৳120)",
];

interface UserOrderRecord {
  id: string;
  orderReference: string;
  totalAmount: number;
  subtotal?: number;
  shippingFee?: number;
  paymentMethod?: string;
  paymentStatus?: string;
  orderStatus?: string;
  customerName?: string;
  customerPhone?: string;
  customerAddress?: string;
  district?: string;
  shippingInfo?: {
    fullName?: string;
    phone?: string;
    address?: string;
    district?: string;
  };
  createdAt?: string;
  items: Array<{
    id: string;
    name: string;
    price: number;
    quantity: number;
    image_url: string;
  }>;
}

export default function AccountPage() {
  const { user, profile, loading, signInWithGoogle, logout, saveUserProfile } = useAuth();
  const { cart, setIsCartOpen } = useCart();

  const [displayName, setDisplayName] = useState("");
  const [phone, setPhone] = useState("");
  const [district, setDistrict] = useState(BANGLADESH_DISTRICTS[0]);
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState(false);

  const [orders, setOrders] = useState<UserOrderRecord[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [invoiceOrderId, setInvoiceOrderId] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName || "");
      setPhone(profile.phone || "");
      setDistrict(profile.district || BANGLADESH_DISTRICTS[0]);
      setAddress(profile.address || "");
      setNotes(profile.notes || "");
    }
  }, [profile]);

  useEffect(() => {
    if (!user) return;
    setLoadingOrders(true);
    const q = query(
      collection(db, "users", user.uid, "orders"),
      orderBy("createdAt", "desc")
    );
    getDocs(q)
      .then((snap) => {
        const list: UserOrderRecord[] = [];
        snap.forEach((d) => {
          list.push({ id: d.id, ...(d.data() as Omit<UserOrderRecord, "id">) });
        });
        setOrders(list);
      })
      .catch(() => {})
      .finally(() => setLoadingOrders(false));
  }, [user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(false);
    await saveUserProfile({
      displayName: displayName.trim(),
      phone: phone.trim(),
      district,
      address: address.trim(),
      notes: notes.trim(),
    });
    setSaving(false);
    setSavedMsg(true);
    setTimeout(() => setSavedMsg(false), 2500);
  };

  return (
    <div className="min-h-screen bg-[#faf8f4] flex flex-col">
      <Header />
      <CartDrawer />

      <main className="flex-1 max-w-[1400px] mx-auto px-4 sm:px-6 py-10 w-full">
        {loading ? (
          <div className="py-24 text-center">
            <Loader2 className="w-8 h-8 text-[#114021] animate-spin mx-auto mb-3" />
            <p className="text-xs font-bold text-stone-500">Loading your account...</p>
          </div>
        ) : !user ? (
          <div className="max-w-md mx-auto bg-white rounded-3xl p-8 border border-stone-200 shadow-sm text-center space-y-5">
            <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-[#114021] flex items-center justify-center mx-auto">
              <User className="w-8 h-8" />
            </div>
            <h1 className="text-2xl font-black text-stone-900">Sign in with Gmail</h1>
            <p className="text-xs sm:text-sm text-stone-500">
              Sign in directly with your Google account to save your delivery details, sync checkout cart items, and view your full purchase history.
            </p>
            <button
              type="button"
              onClick={() => signInWithGoogle().catch(() => {})}
              className="w-full py-3.5 px-5 rounded-xl bg-[#114021] hover:bg-[#9a4615] text-white font-black text-sm flex items-center justify-center gap-2.5 transition cursor-pointer shadow-md"
            >
              <span>Continue with Google (Gmail)</span>
            </button>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Top User Banner */}
            <div className="bg-white rounded-3xl p-6 border border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
              <div className="flex items-center gap-4">
                {user.photoURL ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={user.photoURL}
                    alt={user.displayName || "User"}
                    className="w-14 h-14 rounded-2xl object-cover border-2 border-[#2a7221]/30"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-2xl bg-[#114021] text-white flex items-center justify-center font-black text-xl">
                    {(user.displayName || "U")[0]}
                  </div>
                )}
                <div>
                  <h1 className="text-xl font-black text-stone-900">
                    {profile?.displayName || user.displayName}
                  </h1>
                  <p className="text-xs text-stone-500 font-medium">{user.email}</p>
                  <span className="inline-block mt-1 text-[10px] font-extrabold bg-emerald-50 text-[#114021] border border-emerald-200 px-2 py-0.5 rounded-full">
                    Synced with Firebase Firestore
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => logout()}
                className="px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-7">
              {/* Left: Saved Delivery Profile */}
              <div className="lg:col-span-5 space-y-6">
                <div className="bg-white rounded-3xl p-6 border border-stone-200 shadow-2xs space-y-4">
                  <h2 className="text-base font-black text-stone-900 pb-3 border-b border-stone-100">
                    Saved Delivery Details (Auto-Used at Checkout)
                  </h2>

                  <form onSubmit={handleSaveProfile} className="space-y-3.5 text-xs">
                    <div>
                      <label className="block font-bold text-stone-700 mb-1">Full Name</label>
                      <input
                        type="text"
                        required
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:border-[#114021]"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-stone-700 mb-1">Mobile Phone</label>
                      <input
                        type="tel"
                        placeholder="01XXXXXXXXX"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:border-[#114021] font-mono"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-stone-700 mb-1">District</label>
                      <select
                        value={district}
                        onChange={(e) => setDistrict(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 bg-white focus:outline-none focus:border-[#114021]"
                      >
                        {BANGLADESH_DISTRICTS.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold text-stone-700 mb-1">Delivery Address</label>
                      <textarea
                        rows={2}
                        placeholder="House, Road, Area..."
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:border-[#114021]"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-stone-700 mb-1">Default Delivery Notes</label>
                      <input
                        type="text"
                        placeholder="e.g. Call before delivery"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:border-[#114021]"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={saving}
                      className="w-full py-3 rounded-xl bg-[#114021] hover:bg-[#9a4615] text-white font-black text-xs flex items-center justify-center gap-2 transition cursor-pointer"
                    >
                      <Save className="w-4 h-4" />
                      <span>{saving ? "Saving..." : "Save Profile to Firebase"}</span>
                    </button>

                    {savedMsg && (
                      <p className="text-emerald-700 font-bold flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" />
                        Profile saved! Checkout will auto-fill these details.
                      </p>
                    )}
                  </form>
                </div>

                {/* Saved Checkout / Cart Items */}
                <div className="bg-white rounded-3xl p-6 border border-stone-200 shadow-2xs space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-stone-100">
                    <h2 className="text-base font-black text-stone-900 flex items-center gap-2">
                      <ShoppingCart className="w-4 h-4 text-[#9a4615]" />
                      Saved Cart Items ({cart.length})
                    </h2>
                    {cart.length > 0 && (
                      <Link
                        href="/checkout"
                        className="text-xs font-bold text-[#9a4615] hover:underline"
                      >
                        Checkout →
                      </Link>
                    )}
                  </div>

                  {cart.length === 0 ? (
                    <p className="text-xs text-stone-500">No items currently in your cart.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {cart.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center gap-3 text-xs p-2 bg-[#faf8f4] rounded-xl"
                        >
                          <div className="w-10 h-10 rounded-lg bg-white p-1 border border-stone-200 shrink-0">
                            <TechImage src={item.image_url} alt={item.name} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-bold text-stone-900 truncate">{item.name}</p>
                            <p className="text-stone-500 price-num">
                              {item.quantity} × {formatBDT(item.price)}
                            </p>
                          </div>
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() => setIsCartOpen(true)}
                        className="w-full py-2.5 rounded-xl bg-orange-50 text-[#9a4615] font-bold text-xs border border-orange-200 cursor-pointer"
                      >
                        Open Cart Drawer
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Right: Purchase History */}
              <div className="lg:col-span-7">
                <div className="bg-white rounded-3xl p-6 border border-stone-200 shadow-2xs space-y-5">
                  <div className="flex items-center justify-between pb-3 border-b border-stone-100">
                    <h2 className="text-base font-black text-stone-900 flex items-center gap-2">
                      <ShoppingBag className="w-5 h-5 text-[#2a7221]" />
                      Your Purchase History ({orders.length})
                    </h2>
                    <Link
                      href="/shop"
                      className="text-xs font-bold text-[#114021] hover:text-[#9a4615]"
                    >
                      Shop More →
                    </Link>
                  </div>

                  {loadingOrders ? (
                    <div className="py-12 text-center text-xs text-stone-500">
                      Loading orders from Firestore...
                    </div>
                  ) : orders.length === 0 ? (
                    <div className="py-12 text-center space-y-3">
                      <Package className="w-10 h-10 text-stone-300 mx-auto" />
                      <p className="text-xs text-stone-500">
                        You haven&apos;t placed any orders yet with this Gmail account.
                      </p>
                      <Link
                        href="/shop"
                        className="inline-block px-5 py-2.5 rounded-xl bg-[#114021] text-white text-xs font-bold"
                      >
                        Browse Tech Catalog
                      </Link>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {orders.map((ord) => (
                        <div
                          key={ord.id}
                          className="p-4 rounded-2xl border border-stone-200 bg-[#faf8f4] space-y-3"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-stone-200/80">
                            <div>
                              <span className="font-mono text-xs font-black bg-[#114021] text-white px-2.5 py-0.5 rounded">
                                {ord.orderReference}
                              </span>
                              <span className="ml-2 text-[11px] text-stone-500">
                                {ord.createdAt
                                  ? new Date(ord.createdAt).toLocaleString()
                                  : ""}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 price-num">
                              <span className="text-[11px] font-bold uppercase px-2 py-0.5 rounded bg-emerald-100 text-[#114021]">
                                {ord.orderStatus || "pending"}
                              </span>
                              <span className="text-sm font-black text-[#9a4615]">
                                {formatBDT(ord.totalAmount)}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setInvoiceOrderId(
                                    invoiceOrderId === ord.id ? null : ord.id
                                  )
                                }
                                className="px-2.5 py-1 rounded-lg bg-[#114021] hover:bg-[#9a4615] text-white text-[11px] font-bold transition cursor-pointer"
                              >
                                {invoiceOrderId === ord.id ? "Hide Invoice" : "Invoice"}
                              </button>
                            </div>
                          </div>

                          <div className="space-y-2">
                            {(ord.items || []).map((it, idx) => (
                              <div key={idx} className="flex items-center gap-3 text-xs">
                                <div className="w-10 h-10 rounded-lg bg-white p-1 border border-stone-200 shrink-0">
                                  <TechImage src={it.image_url} alt={it.name} />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="font-bold text-stone-900 truncate">{it.name}</p>
                                  <p className="text-stone-500 price-num">
                                    {it.quantity} × {formatBDT(it.price)}
                                  </p>
                                </div>
                                <span className="font-bold text-stone-900 price-num">
                                  {formatBDT(it.price * it.quantity)}
                                </span>
                              </div>
                            ))}
                          </div>

                          {invoiceOrderId === ord.id && (
                            <div className="pt-4 border-t border-stone-200">
                              <OrderInvoice
                                orderReference={ord.orderReference}
                                createdAt={ord.createdAt}
                                customerName={
                                  ord.customerName ||
                                  ord.shippingInfo?.fullName ||
                                  profile?.displayName ||
                                  user.displayName ||
                                  "Customer"
                                }
                                customerPhone={
                                  ord.customerPhone ||
                                  ord.shippingInfo?.phone ||
                                  profile?.phone ||
                                  ""
                                }
                                customerAddress={
                                  ord.customerAddress ||
                                  ord.shippingInfo?.address ||
                                  profile?.address ||
                                  ""
                                }
                                district={
                                  ord.district ||
                                  ord.shippingInfo?.district ||
                                  profile?.district ||
                                  ""
                                }
                                paymentMethod={ord.paymentMethod || "Cash on Delivery"}
                                paymentStatus={ord.paymentStatus || "Pending"}
                                subtotal={ord.subtotal}
                                shippingFee={ord.shippingFee || 0}
                                totalAmount={ord.totalAmount}
                                items={(ord.items || []).map((it) => ({
                                  name: it.name,
                                  quantity: it.quantity,
                                  price: it.price,
                                }))}
                              />
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
