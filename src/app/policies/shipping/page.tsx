import React from "react";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import CartDrawer from "@/components/CartDrawer";

export default function ShippingPolicyPage() {
  return (
    <div className="min-h-screen bg-[#faf8f4] flex flex-col">
      <Header />
      <CartDrawer />

      <main className="flex-1 py-12 sm:py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="space-y-2">
            <span className="text-xs font-black uppercase tracking-wider text-[#114021] bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
              Courier & Fulfillment
            </span>
            <h1 className="text-3xl font-black text-stone-900">Shipping & Delivery Policy</h1>
            <p className="text-stone-500 text-xs">Kenabecha Tech Nationwide Logistics</p>
          </div>

          <div className="bg-white rounded-3xl p-6 sm:p-10 border border-stone-200 shadow-2xs space-y-6 text-stone-700 text-sm leading-relaxed">
            <section className="space-y-2">
              <h2 className="text-lg font-black text-stone-900">1. Delivery Zones & Charges</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="p-4 bg-stone-50 rounded-2xl border border-stone-200">
                  <h3 className="font-black text-stone-900 mb-1">Inside Dhaka Metro</h3>
                  <p className="text-xs text-stone-600">Standard Charge: <strong>৳60</strong> (Free over ৳1,500)</p>
                  <p className="text-xs text-stone-500 mt-1">Express 24–48 hour doorstep delivery with protective packaging.</p>
                </div>
                <div className="p-4 bg-stone-50 rounded-2xl border border-stone-200">
                  <h3 className="font-black text-stone-900 mb-1">Outside Dhaka (All 64 Districts)</h3>
                  <p className="text-xs text-stone-600">Standard Charge: <strong>৳120</strong> (Free over ৳1,500)</p>
                  <p className="text-xs text-stone-500 mt-1">2–4 business days via insured courier partners (Steadfast / Pathao / RedX).</p>
                </div>
              </div>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-black text-stone-900">2. Protective Hardware Packaging</h2>
              <p>
                Fragile electronics including laptops, monitors, graphics cards, and smart TVs are multi-layer bubble-wrapped and boxed with tamper-evident security seals prior to dispatch.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-black text-stone-900">3. Order Tracking</h2>
              <p>
                Track your shipment live anytime on our{" "}
                <Link href="/track-order" className="text-[#9a4615] font-bold underline">
                  Track Order
                </Link>{" "}
                page using your Order Reference and phone number.
              </p>
            </section>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
